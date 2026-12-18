/** Senaste året backend har seedade SKV-tabeller för. Håll i synk med backend. */
export const LATEST_PUBLISHED_TAX_TABLE_YEAR = 2027;

/**
 * Standardår för nya skatteinställningar.
 * Speglar backend `defaultTaxYear` — alltid senaste publicerade tabellåret.
 */
export function defaultTaxYear(_now: Date = new Date()): number {
  return LATEST_PUBLISHED_TAX_TABLE_YEAR;
}
