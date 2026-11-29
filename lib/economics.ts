// Caso base del informe de Evaluación 3: Tiendanube Básico y Flow.

export const PLAN = {
  price: 34990,
  vatRate: 0.19,
  flowRate: 0.0289,
  reserve: 3000,
  supplierCostCap: 16000,
  shippingReference: 4000,
  shippingCommission: 138,
  refundReserve: 40000,
  pilotBudgetMax: 150000,
  tiendanubeMonthly: 9519,
  shopifyMonthly: 25000,
  pilotTargetOrders: 5,
  pilotTargetVisits: 500,
  minContributionAlert: 5000,
} as const;

export interface OrderEconomics {
  net: number;
  flowFee: number;
  reserve: number;
  contributionBeforeCost: number;
  contribution: number;
}

// Flow cobra sobre el monto con IVA, incluido el despacho del caso base.
export function orderEconomics(supplierCost: number = PLAN.supplierCostCap): OrderEconomics {
  const net = Math.round(PLAN.price / (1 + PLAN.vatRate));
  const flowFee = Math.round((PLAN.price + PLAN.shippingReference) * PLAN.flowRate * (1 + PLAN.vatRate));
  const contributionBeforeCost = net - flowFee - PLAN.reserve;
  return {
    net,
    flowFee,
    reserve: PLAN.reserve,
    contributionBeforeCost,
    contribution: contributionBeforeCost - supplierCost,
  };
}

// Guardia de caja (§13 propuesta v5.1): cuántas unidades puede habilitar la tienda sin quebrar caja
// mientras Flow abona al 3° día hábil, descontando la reserva de devoluciones pendiente.
export function cashGuardUnits(
  availableCash: number,
  supplierNetCost: number = PLAN.supplierCostCap,
  shippingAdvance: number = PLAN.shippingReference,
  pendingRefunds: number = 0,
): number {
  const perOrderOutlay = Math.round(supplierNetCost * (1 + PLAN.vatRate)) + shippingAdvance;
  if (perOrderOutlay <= 0) return 0;
  const usable = Math.max(0, availableCash - pendingRefunds);
  return Math.floor(usable / perOrderOutlay);
}

export function breakEvenOrders(monthlyFixedCost: number, contributionPerOrder: number): number | null {
  if (contributionPerOrder <= 0) return null;
  return Math.ceil(monthlyFixedCost / contributionPerOrder);
}

export function orderContributionForSale(
  subtotalWithVat: number,
  shippingWithVat: number,
  supplierNetCost: number = PLAN.supplierCostCap,
): OrderEconomics {
  const net = Math.round(subtotalWithVat / (1 + PLAN.vatRate));
  const flowFee = Math.round((subtotalWithVat + shippingWithVat) * PLAN.flowRate * (1 + PLAN.vatRate));
  const contributionBeforeCost = net - flowFee - PLAN.reserve;
  return {
    net,
    flowFee,
    reserve: PLAN.reserve,
    contributionBeforeCost,
    contribution: contributionBeforeCost - supplierNetCost,
  };
}
