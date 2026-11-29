import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentEnvironment, PaymentStatus } from "./demo-orders";

// Cliente oficial Flow.cl API v1 (Sandbox y Producción) con firma HMAC-SHA256.
// Documentación oficial: POST /payment/create y GET /payment/getStatus.
// Sin credenciales ni FLOW_ENV, opera un simulador firmado que recorre el mismo ciclo
// create -> pasarela -> confirmation -> return.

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

export function flowEnvironment(): PaymentEnvironment {
  const key = process.env.FLOW_API_KEY?.trim();
  const secret = process.env.FLOW_SECRET_KEY?.trim();
  const environment = process.env.FLOW_ENV?.trim().toLowerCase();
  if (!key && !secret && !environment) return "demo";
  if (!key || !secret || (environment && environment !== "sandbox" && environment !== "production")) {
    throw new Error("La configuración de Flow está incompleta.");
  }
  return environment === "production" ? "production" : "sandbox";
}

export function getFlowBaseUrl(): string {
  return flowEnvironment() === "production" ? "https://www.flow.cl/api" : "https://sandbox.flow.cl/api";
}

export function flowPaymentStatus(status: FlowStatusCode): PaymentStatus {
  const statuses = { 1: "pending", 2: "paid", 3: "rejected", 4: "annulled" } as const;
  return statuses[status];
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
}

export interface CreateFlowPaymentResult {
  mode: "flow" | "demo";
  environment: PaymentEnvironment;
  token: string;
  flowOrder: string;
  redirectUrl: string;
}

export interface FlowPaymentStatus {
  mode: "flow" | "demo";
  environment: PaymentEnvironment;
  flowOrder: string;
  commerceOrder: string;
  status: FlowStatusCode;
  amount: number;
  currency: string;
  payer: string;
  subject: string;
}

function demoFlowSecret(): string {
  return process.env.AUTH_SECRET?.trim() || "nodo-flow-demo-secret";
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

  const environment = flowEnvironment();
  if (environment === "demo") {
    const flowOrder = `FLW-${Date.now().toString().slice(-7)}`;
    const token = encodeDemoFlowToken({
      commerceOrder: input.commerceOrder,
      flowOrder,
      amount,
      payer: input.email,
      subject: input.subject,
      method: input.paymentMethod ?? "card",
    });
    const redirectUrl = `/checkout/flow?token=${encodeURIComponent(token)}`;
    return { mode: "demo", environment, token, flowOrder, redirectUrl };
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
    timeout: 15 * 60,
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
    signal: AbortSignal.timeout(10_000),
  });

  const data = (await res.json().catch(() => null)) as
    | { url?: string; token?: string; flowOrder?: number | string; code?: number | string; message?: string }
    | null;

  if (!res.ok || !data?.url || !data?.token || !data.flowOrder) {
    const code = data?.code == null ? "" : `, code ${String(data.code).slice(0, 32)}`;
    const providerMessage = typeof data?.message === "string"
      ? data.message
          .replaceAll(apiKey, "[redacted]")
          .replaceAll(secretKey, "[redacted]")
          .replaceAll(input.email, "[email]")
          .replaceAll(input.commerceOrder, "[order]")
          .replace(/[\r\n\t]/g, " ")
          .slice(0, 160)
      : "";
    throw new Error(`Flow create rejected (HTTP ${res.status}${code})${providerMessage ? `: ${providerMessage}` : "."}`);
  }
  const checkoutUrl = new URL(data.url);
  if (checkoutUrl.protocol !== "https:" || !/(^|\.)flow\.cl$/.test(checkoutUrl.hostname)) {
    throw new Error("Flow devolvió una URL de pago inválida.");
  }
  checkoutUrl.searchParams.set("token", data.token);

  return {
    mode: "flow",
    environment,
    token: data.token,
    flowOrder: String(data.flowOrder ?? ""),
    redirectUrl: checkoutUrl.href,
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
      environment: "demo",
      flowOrder: decoded.flowOrder,
      commerceOrder: decoded.commerceOrder,
      status: demoOutcome ?? FLOW_STATUS.PAID,
      amount: decoded.amount,
      currency: "CLP",
      payer: decoded.payer,
      subject: decoded.subject,
    };
  }

  const environment = flowEnvironment();
  if (environment === "demo") return null;

  const apiKey = process.env.FLOW_API_KEY!.trim();
  const secretKey = process.env.FLOW_SECRET_KEY!.trim();
  const params = { apiKey, token };
  const s = signFlowParams(params, secretKey);

  const query = new URLSearchParams({ apiKey, token, s });
  const res = await fetch(`${getFlowBaseUrl()}/payment/getStatus?${query.toString()}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (res.status >= 500 || res.status === 429) throw new Error("Flow no está disponible para confirmar el pago.");
  if (!res.ok) return null;
  const data = (await res.json().catch(() => null)) as
    | {
        flowOrder?: number | string;
        commerceOrder?: string;
        status?: number;
        amount?: number | string;
        currency?: string;
        payer?: string;
        subject?: string;
      }
    | null;

  const amount = Number(data?.amount);
  if (!data?.commerceOrder || !data.flowOrder || ![1, 2, 3, 4].includes(Number(data.status))
      || data.currency !== "CLP" || !Number.isSafeInteger(amount) || amount <= 0) return null;

  const status = Number(data.status) as FlowStatusCode;
  return {
    mode: "flow",
    environment,
    flowOrder: String(data.flowOrder ?? ""),
    commerceOrder: data.commerceOrder,
    status,
    amount,
    currency: data.currency,
    payer: data.payer ?? "",
    subject: data.subject ?? "",
  };
}
