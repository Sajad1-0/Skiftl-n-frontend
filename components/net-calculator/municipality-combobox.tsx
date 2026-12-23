'use client';

import { useEffect, useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { PublicMunicipality } from '@/lib/types';
import { cn } from '@/lib/utils';

interface MunicipalityComboboxProps {
  municipalities: PublicMunicipality[];
  value: PublicMunicipality | null;
  onChange: (next: PublicMunicipality | null) => void;
  onPendingQueryChange?: (pending: boolean) => void;
  disabled?: boolean;
}

function foldSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('sv');
}

function matchMunicipalities(
  municipalities: PublicMunicipality[],
  query: string,
): PublicMunicipality[] {
  const q = foldSearch(query.trim());
  if (!q) return municipalities;
  return municipalities.filter((m) => foldSearch(m.name).includes(q) || m.code.includes(q));
}

function isPendingQuery(query: string, value: PublicMunicipality | null): boolean {
  return query.trim().length > 0 && value === null;
}

export function MunicipalityCombobox({
  municipalities,
  value,
  onChange,
  onPendingQueryChange,
  disabled = false,
}: MunicipalityComboboxProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const pending = isPendingQuery(query, value);

  useEffect(() => {
    onPendingQueryChange?.(pending);
  }, [pending, onPendingQueryChange]);

  const filtered = useMemo(
    () => matchMunicipalities(municipalities, query),
    [municipalities, query],
  );

  function notifyPending(nextQuery: string, nextValue: PublicMunicipality | null): void {
    onPendingQueryChange?.(isPendingQuery(nextQuery, nextValue));
  }

  function selectMunicipality(next: PublicMunicipality): void {
    onChange(next);
    setQuery('');
    setOpen(false);
    notifyPending('', next);
  }

  function commitQuery(): void {
    const trimmed = query.trim();
    if (!trimmed) {
      setOpen(false);
      notifyPending('', value);
      return;
    }

    const matches = matchMunicipalities(municipalities, query);
    const onlyMatch = matches.length === 1 ? matches[0] : undefined;
    if (onlyMatch) {
      selectMunicipality(onlyMatch);
      return;
    }

    // Osäker sökning: behåll texten så Beräkna inte körs på fel/default-tabell
    setOpen(false);
    notifyPending(query, null);
  }

  return (
    <div className="relative space-y-2">
      <Label htmlFor="municipality-search">Kommun</Label>
      <Input
        id="municipality-search"
        disabled={disabled}
        placeholder={value ? `${value.name} (${value.code})` : 'Sök kommun...'}
        value={open ? query : value ? `${value.name} (${value.code})` : query}
        onChange={(e) => {
          const nextQuery = e.target.value;
          setQuery(nextQuery);
          setOpen(true);
          if (value) onChange(null);
          notifyPending(nextQuery, null);
        }}
        onFocus={() => {
          setOpen(true);
          if (value) {
            setQuery('');
            notifyPending('', value);
          }
        }}
        onBlur={() => {
          commitQuery();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commitQuery();
          }
          if (e.key === 'Escape') {
            setQuery('');
            setOpen(false);
            notifyPending('', value);
          }
        }}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls="municipality-list"
        aria-autocomplete="list"
      />
      {open && !disabled ? (
        <ul
          id="municipality-list"
          className={cn(
            'absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-md border',
            'bg-background py-1 text-sm shadow-md',
          )}
          role="listbox"
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-muted-foreground">Ingen träff</li>
          ) : (
            filtered.map((m) => (
              <li key={m.code}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-muted"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => selectMunicipality(m)}
                >
                  <span>{m.name}</span>
                  <span className="text-muted-foreground">tabell {m.tableNumber}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
      {pending && !open ? (
        <p className="text-xs text-muted-foreground" role="status">
          Välj kommunen i listan, eller skriv hela namnet.
        </p>
      ) : null}
    </div>
  );
}
