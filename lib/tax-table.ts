import type { UpsertTaxSettingsBody } from '@/lib/types';

export const TAX_TABLE_NUMBERS = [29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42] as const;
export const TAX_COLUMNS = [1, 2, 3, 4, 5, 6] as const;

export const DEFAULT_TAX_TABLE_NUMBER = 33;
export const DEFAULT_TAX_COLUMN = 1;

export type TaxDayType = '30B' | '30%';

export type ParsedTaxSettingsForm =
  | { ok: true; data: Required<UpsertTaxSettingsBody> }
  | { ok: false; error: string };

function isTaxDayType(value: string): value is TaxDayType {
  return value === '30B' || value === '30%';
}

/** Klientvalidering för samma fält som backend `upsertTaxSettingsSchema`. */
export function parseTaxSettingsForm(formData: FormData): ParsedTaxSettingsForm {
  const taxYear = Number(formData.get('taxYear'));
  const tableNumber = Number(formData.get('tableNumber'));
  const columnNumber = Number(formData.get('columnNumber'));
  const dayTypeRaw = String(formData.get('dayType') ?? '30B');

  if (!Number.isInteger(taxYear) || taxYear < 2000 || taxYear > 2100) {
    return { ok: false, error: 'Ange ett giltigt skatteår (2000–2100)' };
  }
  if (!Number.isInteger(tableNumber) || tableNumber < 29 || tableNumber > 42) {
    return { ok: false, error: 'Tabellnummer måste vara 29–42' };
  }
  if (!Number.isInteger(columnNumber) || columnNumber < 1 || columnNumber > 6) {
    return { ok: false, error: 'Kolumn måste vara 1–6' };
  }
  if (!isTaxDayType(dayTypeRaw)) {
    return { ok: false, error: 'Ogiltig dagtyp' };
  }

  return {
    ok: true,
    data: {
      taxYear,
      tableNumber,
      columnNumber,
      dayType: dayTypeRaw,
    },
  };
}
