'use client';

import { useRef, useState, useTransition } from 'react';
import { Calculator } from 'lucide-react';
import { AuthRequired, PageError } from '@/components/feedback/page-error';
import { PageLoading } from '@/components/feedback/page-loading';
import { AppShell } from '@/components/layout/app-shell';
import { FadeIn } from '@/components/motion/fade-in';
import { MunicipalityCombobox } from '@/components/net-calculator/municipality-combobox';
import { TaxColumnSelect, TaxTableSelect } from '@/components/tax/tax-selects';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthUser } from '@/hooks/use-auth-user';
import { useKeyedFetch } from '@/hooks/use-keyed-fetch';
import { estimateMonthlyNet, listMunicipalities } from '@/lib/api';
import { kronorToOre, formatKronor } from '@/lib/money';
import { parseSwedishKronor } from '@/lib/parse-swedish-kronor';
import { DEFAULT_TAX_COLUMN, DEFAULT_TAX_TABLE_NUMBER } from '@/lib/tax-table';
import { defaultTaxYear } from '@/lib/tax-year';
import type { EstimateMonthlyResult, PublicMunicipality } from '@/lib/types';

const EMPTY_MUNICIPALITIES: PublicMunicipality[] = [];

export default function NetCalculatorPage() {
  const { user, userName, isLoading: authLoading } = useAuthUser();
  const taxYear = defaultTaxYear();

  const {
    data: municipalities,
    isLoading: loadingList,
    error: loadError,
  } = useKeyedFetch({
    key: user ? String(taxYear) : null,
    fetcher: async (key) => {
      const data = await listMunicipalities(Number(key));
      return data.municipalities;
    },
    emptyValue: EMPTY_MUNICIPALITIES,
    errorFallback: 'Kunde inte ladda kommuner',
  });

  const [municipality, setMunicipality] = useState<PublicMunicipality | null>(null);
  const municipalityRef = useRef<PublicMunicipality | null>(null);
  const pendingMunicipalityQueryRef = useRef(false);
  const [tableNumber, setTableNumber] = useState<number>(DEFAULT_TAX_TABLE_NUMBER);
  const [columnNumber, setColumnNumber] = useState<number>(DEFAULT_TAX_COLUMN);
  const [grossKronor, setGrossKronor] = useState('32000');

  const [result, setResult] = useState<EstimateMonthlyResult | null>(null);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function invalidateResult(): void {
    setResult(null);
    setCalcError(null);
  }

  function onSelectMunicipality(next: PublicMunicipality | null) {
    municipalityRef.current = next;
    setMunicipality(next);
    if (next) setTableNumber(next.tableNumber);
    else setTableNumber(DEFAULT_TAX_TABLE_NUMBER);
    invalidateResult();
  }

  function onPendingMunicipalityQueryChange(pending: boolean): void {
    pendingMunicipalityQueryRef.current = pending;
  }

  function onCalculate() {
    setCalcError(null);

    if (pendingMunicipalityQueryRef.current && municipalityRef.current == null) {
      setCalcError('Välj kommunen i listan innan du beräknar');
      return;
    }

    const kronor = parseSwedishKronor(grossKronor);
    if (kronor == null || kronor < 0) {
      setCalcError('Ange en giltig månadslön i kronor');
      return;
    }

    startTransition(async () => {
      try {
        const data = await estimateMonthlyNet({
          grossOre: kronorToOre(kronor),
          taxYear,
          tableNumber,
          columnNumber,
        });
        setResult(data);
      } catch (error) {
        setResult(null);
        setCalcError(error instanceof Error ? error.message : 'Beräkningen misslyckades');
      }
    });
  }

  if (authLoading) {
    return <PageLoading label="Laddar kalkylator…" userName={userName} />;
  }
  if (!user) {
    return <AuthRequired />;
  }
  if (loadingList) {
    return <PageLoading label="Laddar kalkylator…" userName={userName} />;
  }
  if (loadError) {
    return (
      <PageError variant="page" userName={userName} message={`Kunde inte ladda: ${loadError}`} />
    );
  }

  return (
    <AppShell userName={userName}>
      <FadeIn className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Räkna netto</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Uppskatta skatt och netto för en månadslön med Skatteverkets tabell {taxYear} (exkl.
            kyrkoavgift). Sparad tabell i appen kräver Premium.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Calculator className="h-5 w-5 text-blue-600" aria-hidden />
              Månadslön
            </CardTitle>
            <CardDescription>
              Välj kommun för förslag på tabellnummer — du kan justera manuellt
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="gross">Brutto (SEK / månad)</Label>
              <Input
                id="gross"
                inputMode="decimal"
                value={grossKronor}
                disabled={isPending}
                onChange={(e) => {
                  setGrossKronor(e.target.value);
                  invalidateResult();
                }}
              />
            </div>

            <MunicipalityCombobox
              municipalities={municipalities}
              value={municipality}
              onChange={onSelectMunicipality}
              onPendingQueryChange={onPendingMunicipalityQueryChange}
              disabled={isPending}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="tableNumber">Tabellnummer</Label>
                <TaxTableSelect
                  variant="compact"
                  showTablePrefix={false}
                  value={tableNumber}
                  disabled={isPending}
                  onChange={(next) => {
                    setTableNumber(next);
                    invalidateResult();
                  }}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="columnNumber">Kolumn</Label>
                <TaxColumnSelect
                  variant="compact"
                  value={columnNumber}
                  disabled={isPending}
                  onChange={(next) => {
                    setColumnNumber(next);
                    invalidateResult();
                  }}
                />
              </div>
            </div>

            {municipality ? (
              <p className="text-xs text-muted-foreground">
                {municipality.name}: {municipality.rateExclChurch.toFixed(3)} % exkl. kyrka →
                föreslagen tabell {municipality.tableNumber}
                {tableNumber !== municipality.tableNumber
                  ? ` (du använder tabell ${tableNumber})`
                  : ''}
              </p>
            ) : null}

            {calcError ? (
              <p className="text-sm text-destructive" role="alert">
                {calcError}
              </p>
            ) : null}

            <Button type="button" onClick={onCalculate} disabled={isPending}>
              {isPending ? 'Beräknar...' : 'Beräkna'}
            </Button>
          </CardContent>
        </Card>

        {result ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Resultat</CardTitle>
              <CardDescription>
                Tabell {result.tableNumber}, kolumn {result.columnNumber}, {result.dayType}
                {result.taxIsPercent ? ' (procentband)' : ''}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3">
              <div>
                <p className="text-xs text-muted-foreground">Brutto</p>
                <p className="text-lg font-medium">{formatKronor(result.grossOre)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Skatt</p>
                <p className="text-lg font-medium">{formatKronor(result.taxOre)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Netto</p>
                <p className="text-lg font-medium text-blue-700">{formatKronor(result.netOre)}</p>
              </div>
              <div>
                <p className="sm:col-span-3 text-xs text-muted-foreground">
                  Uppskattning enligt Skatteverkets allmänna månadstabell. Inte rådgivning —
                  kontrollera mot din lönespecifikation.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : null}
      </FadeIn>
    </AppShell>
  );
}
