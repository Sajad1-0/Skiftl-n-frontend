import { TAX_COLUMNS, TAX_TABLE_NUMBERS } from '@/lib/tax-table';
import { cn } from '@/lib/utils';

const FORM_SELECT_CLASS =
  'flex h-11 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';
const COMPACT_SELECT_CLASS =
  'flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm';

interface TaxTableSelectProps {
  id?: string;
  name?: string;
  value?: number;
  defaultValue?: number;
  disabled?: boolean;
  variant?: 'form' | 'compact';
  showTablePrefix?: boolean;
  onChange?: (tableNumber: number) => void;
}

interface TaxColumnSelectProps {
  id?: string;
  name?: string;
  value?: number;
  defaultValue?: number;
  disabled?: boolean;
  variant?: 'form' | 'compact';
  onChange?: (columnNumber: number) => void;
}

export function TaxTableSelect({
  id = 'tableNumber',
  name,
  value,
  defaultValue,
  disabled = false,
  variant = 'form',
  showTablePrefix = true,
  onChange,
}: TaxTableSelectProps) {
  return (
    <select
      id={id}
      name={name}
      disabled={disabled}
      className={cn(variant === 'compact' ? COMPACT_SELECT_CLASS : FORM_SELECT_CLASS)}
      {...(value != null ? { value } : { defaultValue })}
      onChange={(e) => onChange?.(Number(e.target.value))}
    >
      {TAX_TABLE_NUMBERS.map((n) => (
        <option key={n} value={n}>
          {showTablePrefix ? `Tabell ${n}` : n}
        </option>
      ))}
    </select>
  );
}

export function TaxColumnSelect({
  id = 'columnNumber',
  name,
  value,
  defaultValue,
  disabled = false,
  variant = 'form',
  onChange,
}: TaxColumnSelectProps) {
  return (
    <select
      id={id}
      name={name}
      disabled={disabled}
      className={cn(variant === 'compact' ? COMPACT_SELECT_CLASS : FORM_SELECT_CLASS)}
      {...(value != null ? { value } : { defaultValue })}
      onChange={(e) => onChange?.(Number(e.target.value))}
    >
      {TAX_COLUMNS.map((n) => (
        <option key={n} value={n}>
          Kolumn {n}
          {n === 1 ? ' (lön — vanligt)' : ''}
        </option>
      ))}
    </select>
  );
}
