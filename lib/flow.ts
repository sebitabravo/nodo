import { createHmac, timingSafeEqual } from "node:crypto";

// Cliente oficial Flow.cl API v1 (Sandbox y Producción) con firma HMAC-SHA256.
// Documentación oficial: POST /payment/create y GET /payment/getStatus.
// Si FLOW_API_KEY / FLOW_SECRET_KEY no están configuradas, opera un simulador firmado
// que recorre el mismo ciclo create -> pasarela -> confirmation -> return.

export const FLOW_STATUS = {
  PENDING: 1,
  PAID: 2,
  REJECTED: 3,
  ANNULLED: 4,
} as const;

export type FlowStatusCode = (typeof FLOW_STATUS)[keyof typeof FLOW_STATUS];

export function flowStatusLabel(code: FlowStatusCode): string {
  switch (code) {
    case FLOW_STATUS.PAID:
      return "Pagada";
    case FLOW_STATUS.REJECTED:
      return "Rechazada";
    case FLOW_STATUS.ANNULLED:
      return "Anulada";
    default:
      return "Pendiente";
  }
}

export function isFlowConfigured(): boolean {
  return Boolean(process.env.FLOW_API_KEY?.trim() && process.env.FLOW_SECRET_KEY?.trim());
}

export function getFlowBaseUrl(): string {
  return process.env.FLOW_ENV?.trim().toLowerCase() === "production"
    ? "https://www.flow.cl/api"
    : "https://sandbox.flow.cl/api";
}

// Regla oficial Flow.cl: ordenar llaves alfabéticamente, concatenar key+value y firmar HMAC-SHA256 hex.
export function signFlowParams(params: Record<string, string | number>, secretKey: string): string {
  const keys = Object.keys(params)
    .filter((key) => key !== "s" && params[key] !== undefined && params[key] !== "")
    .sort();
  let toSign = "";
  for (const key of keys) {
    toSign += `${key}${String(params[key])}`;
  }
  return createHmac("sha256", secretKey).update(toSign, "utf8").digest("hex");
}

export interface CreateFlowPaymentInput {
  commerceOrder: string;
  subject: string;
  amount: number;
  email: string;
  urlConfirmation: string;
  urlReturn: string;
  paymentMethod?: "card" | "transfer";
  origin: string;
}

export interface CreateFlowPaymentResult {
  mode: "flow" | "demo";
  token: string;
  flowOrder: string;
  redirectUrl: string;
}

export interface FlowPaymentStatus {
  mode: "flow" | "demo";
  flowOrder: string;
  commerceOrder: string;
  status: FlowStatusCode;
  amount: number;
  payer: string;
  subject: string;
}

function demoFlowSecret(): string {
  return process.env.FLOW_SECRET_KEY?.trim() || process.env.AUTH_SECRET?.trim() || "nodo-flow-demo-secret";
}

interface DemoTokenData {
  commerceOrder: string;
  flowOrder: string;
  amount: number;
  payer: string;
  subject: string;
  method: "card" | "transfer";
}

export function encodeDemoFlowToken(data: DemoTokenData): string {
  const payload = Buffer.from(JSON.stringify(data), "utf8").toString("base64url");
  const sig = createHmac("sha256", demoFlowSecret()).update(payload).digest("base64url");
  return `demo_${payload}.${sig}`;
}

export function decodeDemoFlowToken(token: string): DemoTokenData | null {
  if (!token.startsWith("demo_")) return null;
  const raw = token.slice(5);
  const parts = raw.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = createHmac("sha256", demoFlowSecret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as DemoTokenData;
  } catch {
    return null;
  }
}

export async function createFlowPayment(input: CreateFlowPaymentInput): Promise<CreateFlowPaymentResult> {
  const amount = Math.round(input.amount);

  if (!isFlowConfigured()) {
    const flowOrder = `FLW-${Date.now().toString().slice(-7)}`;
    const token = encodeDemoFlowToken({
      commerceOrder: input.commerceOrder,
      flowOrder,
      amount,
      payer: input.email,
      subject: input.subject,
      method: input.paymentMethod ?? "card",
    });
    const redirectUrl = `${input.origin}/checkout/flow?token=${encodeURIComponent(token)}`;
    return { mode: "demo", token, flowOrder, redirectUrl };
  }

  const apiKey = process.env.FLOW_API_KEY!.trim();
  const secretKey = process.env.FLOW_SECRET_KEY!.trim();

  // En Flow.cl: 1 = Webpay, 2 = Servipag, 3 = Multicaja, 9 = Todos los medios.
  const params: Record<string, string | number> = {
    apiKey,
    commerceOrder: input.commerceOrder,
    subject: input.subject.slice(0, 100),
    currency: "CLP",
    amount,
    email: input.email,
    paymentMethod: input.paymentMethod === "card" ? 1 : 9,
    urlConfirmation: input.urlConfirmation,
    urlReturn: input.urlReturn,
  };
  const signature = signFlowParams(params, secretKey);

  const form = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    form.set(k, String(v));
  }
  form.set("s", signature);

  const res = await fetch(`${getFlowBaseUrl()}/payment/create`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });

  const data = (await res.json().catch(() => null)) as
    | { url?: string; token?: string; flowOrder?: number | string; message?: string }
    | null;

  if (!res.ok || !data?.url || !data?.token) {
    throw new Error(data?.message || `Flow respondió HTTP ${res.status} al crear la orden de pago.`);
  }

  return {
    mode: "flow",
    token: data.token,
    flowOrder: String(data.flowOrder ?? ""),
    redirectUrl: `${data.url}?token=${encodeURIComponent(data.token)}`,
  };
}

export async function getFlowPaymentStatus(
  token: string,
  demoOutcome?: FlowStatusCode,
): Promise<FlowPaymentStatus | null> {
  if (token.startsWith("demo_")) {
    const decoded = decodeDemoFlowToken(token);
    if (!decoded) return null;
    return {
      mode: "demo",
      flowOrder: decoded.flowOrder,
      commerceOrder: decoded.commerceOrder,
      status: demoOutcome ?? FLOW_STATUS.PAID,
      amount: decoded.amount,
      payer: decoded.payer,
      subject: decoded.subject,
    };
  }

  if (!isFlowConfigured()) return null;

  const apiKey = process.env.FLOW_API_KEY!.trim();
  const secretKey = process.env.FLOW_SECRET_KEY!.trim();
  const params = { apiKey, token };
  const s = signFlowParams(params, secretKey);

  const query = new URLSearchParams({ apiKey, token, s });
  const res = await fetch(`${getFlowBaseUrl()}/payment/getStatus?${query.toString()}`, {
    cache: "no-store",
  });

  if (!res.ok) return null;
  const data = (await res.json().catch(() => null)) as
    | {
        flowOrder?: number | string;
        commerceOrder?: string;
        status?: number;
        amount?: number;
        payer?: string;
        subject?: string;
      }
    | null;

  if (!data?.commerceOrder || typeof data.status !== "number") return null;

  const status = ([1, 2, 3, 4].includes(data.status) ? data.status : 1) as FlowStatusCode;
  return {
    mode: "flow",
    flowOrder: String(data.flowOrder ?? ""),
    commerceOrder: data.commerceOrder,
    status,
    amount: Number(data.amount ?? 0),
    payer: data.payer ?? "",
    subject: data.subject ?? "",
  };
}
