export type VerdictEntry = "none" | "reveal" | "fadeIn";

// El primer veredicto se imprime con el reveal; cambiar de Mac solo hace fade in del dato nuevo.
export function verdictEntry(previousId: string | null, nextId: string | null): VerdictEntry {
  if (!nextId || nextId === previousId) return "none";
  return previousId ? "fadeIn" : "reveal";
}
