/** Tolka svensk/engelsk inmatning av kronor (t.ex. 32 000, 32.000,50, 32000.5). */
export function parseSwedishKronor(raw: string): number | null {
  const trimmed = raw.trim().replace(/\s/g, '').replace(/\u00a0/g, '');
  if (!trimmed) return null;

  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(trimmed)) {
    const n = Number(trimmed.replace(/\./g, '').replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  }

  if (/^\d+(,\d+)?$/.test(trimmed)) {
    const n = Number(trimmed.replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  }

  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }

  return null;
}
