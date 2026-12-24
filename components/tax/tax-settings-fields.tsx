import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TaxColumnSelect, TaxTableSelect } from '@/components/tax/tax-selects';
import type { TaxDayType } from '@/lib/tax-table';

const FORM_SELECT_CLASS =
  'flex h-11 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

interface TaxSettingsFieldsProps {
  defaultYear: number;
  defaultTable: number;
  defaultColumn: number;
  defaultDayType: TaxDayType;
  disabled?: boolean;
  showTableHint?: boolean;
  highIncomeDayTypeLabel?: string;
}

export function TaxSettingsFields({
  defaultYear,
  defaultTable,
  defaultColumn,
  defaultDayType,
  disabled = false,
  showTableHint = false,
  highIncomeDayTypeLabel = '30% — höga inkomster',
}: TaxSettingsFieldsProps) {
  return (
    <fieldset disabled={disabled} className="space-y-4 disabled:opacity-60">
      <div className="space-y-2">
        <Label htmlFor="taxYear">Skatteår</Label>
        <Input
          id="taxYear"
          name="taxYear"
          type="number"
          required
          min={2000}
          max={2100}
          defaultValue={defaultYear}
          className="h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="tableNumber">Tabellnummer</Label>
        <TaxTableSelect name="tableNumber" defaultValue={defaultTable} disabled={disabled} />
        {showTableHint ? (
          <p className="text-xs text-muted-foreground">
            Högre nummer ≈ högre kommunalskatt. Hitta ditt på Skatteverket / lönespec.
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="columnNumber">Kolumn</Label>
        <TaxColumnSelect name="columnNumber" defaultValue={defaultColumn} disabled={disabled} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="dayType">Tabelltyp</Label>
        <select
          id="dayType"
          name="dayType"
          defaultValue={defaultDayType}
          disabled={disabled}
          className={FORM_SELECT_CLASS}
        >
          <option value="30B">30B — månadslön (rekommenderas)</option>
          <option value="30%">{highIncomeDayTypeLabel}</option>
        </select>
      </div>
    </fieldset>
  );
}
