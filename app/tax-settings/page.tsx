'use client';

import Link from 'next/link';
import { useActionState, useEffect, useState } from 'react';
import { AuthRequired, PageError } from '@/components/feedback/page-error';
import { PageLoading } from '@/components/feedback/page-loading';
import { AppShell } from '@/components/layout/app-shell';
import { FadeIn } from '@/components/motion/fade-in';
import PremiumUpgradeDialog from '@/components/premium/premium-upgrade-dialog';
import { TaxSettingsFields } from '@/components/tax/tax-settings-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthUser } from '@/hooks/use-auth-user';
import { getTaxSettings, upsertTaxSettings } from '@/lib/api';
import { DEFAULT_TAX_COLUMN, DEFAULT_TAX_TABLE_NUMBER, parseTaxSettingsForm } from '@/lib/tax-table';
import { defaultTaxYear } from '@/lib/tax-year';
import type { PublicTaxSettings } from '@/lib/types';

interface FormState {
  error: string | null;
  success: string | null;
}

const initialState: FormState = { error: null, success: null };

export default function TaxSettingsPage() {
  const { user, userName, isLoading: authLoading } = useAuthUser();
  const [settings, setSettings] = useState<PublicTaxSettings | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const isPremium = user?.isPremium === true;

  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    void getTaxSettings()
      .then((data) => {
        if (!cancelled) {
          setSettings(data);
          setLoadError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Kunde inte ladda');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const [state, formAction, isPending] = useActionState(
    async (_prev: FormState, formData: FormData): Promise<FormState> => {
      if (!isPremium) {
        return {
          error: 'Skattetabell kräver Premium. Använd manuell % på jobbprofilen',
          success: null,
        };
      }

      const parsed = parseTaxSettingsForm(formData);
      if (!parsed.ok) {
        return { error: parsed.error, success: null };
      }

      try {
        const saved = await upsertTaxSettings(parsed.data);
        setSettings(saved);
        return { error: null, success: 'Skatteinställningar sparade' };
      } catch (err) {
        return {
          error: err instanceof Error ? err.message : 'Kunde inte spara',
          success: null,
        };
      }
    },
    initialState,
  );

  if (authLoading || (user && loading)) {
    return <PageLoading label="Laddar…" userName={userName} />;
  }

  if (!user) {
    return <AuthRequired />;
  }

  const defaultYear = settings?.taxYear ?? defaultTaxYear();
  const defaultTable = settings?.tableNumber ?? DEFAULT_TAX_TABLE_NUMBER;
  const defaultColumn = settings?.columnNumber ?? DEFAULT_TAX_COLUMN;
  const defaultDayType = settings?.dayType === '30%' ? '30%' : '30B';

  return (
    <AppShell userName={userName}>
      <FadeIn className="mx-auto w-full max-w-lg">
        <Card>
          <CardHeader>
            <CardTitle>Skatteinställningar</CardTitle>
            <CardDescription>
              {isPremium
                ? 'Välj Skatteverkets tabellnummer (finns på lönespecen). Kolumn 1 gäller vanlig lön.'
                : 'Gratisplan kan använda manuell skattesats (%) på jobbprofilen (valfritt). Skattetabell ingår i Premium.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadError ? <PageError message={loadError} variant="inline" className="mb-4" /> : null}

            {!isPremium ? (
              <div className="mb-6 space-y-3 rounded-lg border border-border bg-muted/40 p-4">
                <p className="text-sm text-muted-foreground">
                  {settings
                    ? 'Du har sparade tabellvärden, men de används inte förrän du uppgradera. Ändra manuell % under Jobbprofiler.'
                    : 'Du kan sätta skattesats på jobbprofilen för schablonnetto. Uppgradera för Skatteverkets tabell.'}
                </p>

                <PremiumUpgradeDialog
                  featureId="tax"
                  triggerLabel="Uppgradera till Premium"
                  triggerVariant="default"
                  triggerClassName="gap-1.5"
                />
              </div>
            ) : null}

            <form action={formAction}>
              <TaxSettingsFields
                key={settings?.updatedAt ?? 'new'}
                defaultYear={defaultYear}
                defaultTable={defaultTable}
                defaultColumn={defaultColumn}
                defaultDayType={defaultDayType}
                disabled={!isPremium || isPending}
                showTableHint
                highIncomeDayTypeLabel="30% — höga inkomster (sällan manuell)"
              />

              {state.error ? <PageError message={state.error} /> : null}

              {state.success ? (
                <p
                  className="mt-4 rounded-lg border border-primary/20 bg-emerald-500/10 px-3 py-2 text-sm text-foreground"
                  role="status"
                >
                  {state.success}
                </p>
              ) : null}

              {isPremium ? (
                <Button type="submit" disabled={isPending} size="lg" className="mt-4 h-11 w-full">
                  {isPending ? 'Sparar…' : 'Spara'}
                </Button>
              ) : null}
            </form>

            <p className="mt-6 text-sm text-muted-foreground">
              <Link href="/summary" className="underline-offset-4 hover:underline">
                Till månadssammanfattning
              </Link>
              {' · '}
              Utan sparad tabell (eller utan Premium) används schablon från jobbprofilen.
            </p>
          </CardContent>
        </Card>
      </FadeIn>
    </AppShell>
  );
}
