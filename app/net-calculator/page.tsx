'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { Calculator } from 'lucide-react';
import { PageError } from '@/components/feedback/page-error';
import { PageLoading } from '@/components/feedback/page-loading';
import { AppShell } from '@/components/layout/app-shell';
import { FadeIn } from '@/components/motion/fade-in';
import { MunicipalityCombobox } from '@/components/net-calculator/municipality-combobox';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthUser } from '@/hooks/use-auth-user';
import { estimateMonthlyNet, listMunicipalities } from '@/lib/api';
import { kronorToOre, formatKronor } from '@/lib/money';
import { parseSwedishKronor } from '@/lib/parse-swedish-kronor';
import { defaultTaxYear } from '@/lib/tax-year';
import type { EstimateMonthlyResult, PublicMunicipality } from '@/lib/types';

const TABLE_OPTIONS = [29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42] as const;
const DEFAULT_TABLE_NUMBER = 33;

export default function NetCalculatorPage() {
  const { userName, isLoading: authLoading } = useAuthUser();
  const taxYear = defaultTaxYear();

  const [municipalities, setMunicipalities] = useState<PublicMunicipality[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadingList, setLoadingList] = useState(true);

  const [municipality, setMunicipality] = useState<PublicMunicipality | null>(null);
  const municipalityRef = useRef<PublicMunicipality | null>(null);
  const pendingMunicipalityQueryRef = useRef(false);
  const [tableNumber, setTableNumber] = useState<number>(DEFAULT_TABLE_NUMBER);
  const [columnNumber, setColumnNumber] = useState<number>(1);
  const [grossKronor, setGrossKronor] = useState('32000');

  const [result, setResult] = useState<EstimateMonthlyResult | null>(null);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    void listMunicipalities(taxYear)
      .then((data) => {
        if (!cancelled) {
          setMunicipalities(data.municipalities);
          setLoadError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Kunde inte ladda kommuner');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingList(false);
      });
    return () => {
      cancelled = true;
    };
  }, [taxYear]);

  function invalidateResult(): void {
    setResult(null);
    setCalcError(null);
  }

  function onSelectMunicipality(next: PublicMunicipality | null) {
    municipalityRef.current = next;
    setMunicipality(next);
    if (next) setTableNumber(next.tableNumber);
    else setTableNumber(DEFAULT_TABLE_NUMBER);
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

  if (authLoading || loadingList) {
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
                <select
                  id="tableNumber"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={tableNumber}
                  disabled={isPending}
                  onChange={(e) => {
                    setTableNumber(Number(e.target.value));
                    invalidateResult();
                  }}
                >
                  {TABLE_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="columnNumber">Kolumn</Label>
                <select
                  id="columnNumber"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={columnNumber}
                  disabled={isPending}
                  onChange={(e) => {
                    setColumnNumber(Number(e.target.value));
                    invalidateResult();
                  }}
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      Kolumn {n}
                      {n === 1 ? ' (lön — vanligt)' : ''}
                    </option>
                  ))}
                </select>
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
