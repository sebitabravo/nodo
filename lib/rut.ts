// RUT chileno: acepta con o sin puntos, con o sin guion, y "k" minúscula. Valida con módulo 11.

export function cleanRut(input: string): string {
  return input.replace(/[.\-\s]/g, "").toUpperCase();
}

export function rutCheckDigit(body: string): string {
  let sum = 0;
  let factor = 2;
  for (let i = body.length - 1; i >= 0; i--) {
    sum += Number(body[i]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const rest = 11 - (sum % 11);
  if (rest === 11) return "0";
  if (rest === 10) return "K";
  return String(rest);
}

export function isValidRut(input: string): boolean {
  const clean = cleanRut(input);
  if (!/^\d{7,8}[\dK]$/.test(clean)) return false;
  return rutCheckDigit(clean.slice(0, -1)) === clean.slice(-1);
}

// Formato de lectura: 12.345.678-5. Si no es un RUT válido, devuelve el texto tal cual.
export function formatRut(input: string): string {
  if (!isValidRut(input)) return input.trim();
  const clean = cleanRut(input);
  const body = clean.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${body}-${clean.slice(-1)}`;
}
