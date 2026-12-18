'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useActionState, useEffect, useRef, useState } from 'react';
import { Crown } from 'lucide-react';
import { AuthRequired, PageError } from '@/components/feedback/page-error';
import { JobProfileForm } from '@/components/job-profiles/job-profile-form';
import { FadeIn } from '@/components/motion/fade-in';
import { OnboardingHeader } from '@/components/onboarding/onboarding-header';
import { PremiumFeatureList } from '@/components/premium/premium-feature-list';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthUser } from '@/hooks/use-auth-user';
import { useBillingActions } from '@/hooks/use-billing-actions';
import { useCollectiveAgreements } from '@/hooks/use-collective-agreements';
import { useJobProfiles } from '@/hooks/use-job-profiles';
import { createJobProfile, upsertTaxSettings } from '@/lib/api';
import { defaultTaxYear } from '@/lib/tax-year';

type OnboardingStep = 'profile' | 'premium' | 'tax';

const TABLE_OPTIONS = [29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42] as const;

interface TaxFormState {
  error: string | null;
}

const taxInitialState: TaxFormState = { error: null };

function stepFromQuery(raw: string | null): OnboardingStep | null {
  if (raw === 'tax') return 'tax';
  if (raw === 'premium') return 'premium';
  if (raw === 'profile') return 'profile';
  return null;
}

function OnboardingStatus({ label }: { label: string }) {
  return <p className="text-center text-sm text-muted-foreground">{label}</p>;
}

function OnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading: authLoading, refreshUser } = useAuthUser();
  const {
    profiles,
    setProfiles,
    isLoading: profilesLoading,
    hasLoadedSuccessfully: profilesLoaded,
    hasSettled: profilesSettled,
    error: profilesError,
    reload,
  } = useJobProfiles({
    enabled: !!user,
  });
  const { agreements } = useCollectiveAgreements({ enabled: !!user });
  const { isPending: checkoutPending, error: checkoutError, startCheckout } = useBillingActions();

  const [step, setStep] = useState<OnboardingStep>('profile');
  const [ready, setReady] = useState(false);
  const [premiumCheckPending, setPremiumCheckPending] = useState(false);
  const [premiumCheckHint, setPremiumCheckHint] = useState<string | null>(null);
  /** true först när poll är klar utan Premium — då får ny checkout visas */
  const [allowNewCheckout, setAllowNewCheckout] = useState(false);
  /** Hindrar redirect till dashboard mitt i flödet (innan ?step= hunnit landa). */
  const stayInFlowRef = useRef(false);

  const isPremium = user?.isPremium === true;
  const hasProfile = profiles.some((p) => p.archivedAt == null);
  const includeTaxStep = step === 'tax' || isPremium;

  useEffect(() => {
    if (authLoading || !user || !profilesSettled) return;

    const fromQuery = stepFromQuery(searchParams.get('step'));

    // Har vi redan en lokal profil (t.ex. create lyckades men list-fetch failade) — fortsätt flödet
    if (profilesError && !profilesLoaded && !hasProfile) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setReady(true);
      return;
    }

    if (!hasProfile) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStep('profile');
      setReady(true);
      return;
    }

    // Har redan profil: tillåt återkomst till tax/premium efter Stripe eller steg-byte
    if (fromQuery === 'tax' || fromQuery === 'premium') {
      stayInFlowRef.current = true;
      setStep(fromQuery);
      setReady(true);
      return;
    }

    if (stayInFlowRef.current) {
      setReady(true);
      return;
    }

    router.replace('/dashboard');
  }, [
    authLoading,
    profilesSettled,
    profilesLoaded,
    profilesError,
    user,
    hasProfile,
    searchParams,
    router,
  ]);

  // Efter Stripe success: polla /me tills Premium syns (webhook-latency); dölj ny checkout under tiden.
  // Kör bara vid ?checkout=success — inte vid cancel eller manuell ?step=tax.
  useEffect(() => {
    if (step !== 'tax' || isPremium || authLoading) return;

    const fromCheckoutSuccess = searchParams.get('checkout') === 'success';
    if (!fromCheckoutSuccess) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAllowNewCheckout(true);
      setPremiumCheckPending(false);
      setPremiumCheckHint(null);
      return;
    }

    let cancelled = false;
    let attempts = 0;
    const maxAttempts = 15;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAllowNewCheckout(false);

    async function pollPremium() {
      setPremiumCheckPending(true);
      setPremiumCheckHint('Kontrollerar om Premium är aktiverat…');
      while (!cancelled && attempts < maxAttempts) {
        attempts += 1;
        try {
          const me = await refreshUser();
          if (cancelled) return;
          if (me?.isPremium) {
            setPremiumCheckHint(null);
            setPremiumCheckPending(false);
            setAllowNewCheckout(false);
            return;
          }
        } catch {
          // fortsätt polla
        }
        await new Promise((r) => setTimeout(r, 2000));
      }
      if (!cancelled) {
        setPremiumCheckPending(false);
        setAllowNewCheckout(true);
        setPremiumCheckHint(
          'Premium syns inte ännu. Kontrollera igen innan du startar en ny betalning.',
        );
      }
    }

    void pollPremium();
    return () => {
      cancelled = true;
    };
  }, [step, isPremium, authLoading, refreshUser, searchParams]);

  const [taxState, taxAction, taxPending] = useActionState(
    async (_prev: TaxFormState, formData: FormData): Promise<TaxFormState> => {
      if (!isPremium) {
        return {
          error: 'Skattetabell kräver Premium. Uppgradera först eller fortsätt till dashboard.',
        };
      }

      const taxYear = Number(formData.get('taxYear'));
      const tableNumber = Number(formData.get('tableNumber'));
      const columnNumber = Number(formData.get('columnNumber'));
      const dayTypeRaw = String(formData.get('dayType') ?? '30B');

      if (!Number.isInteger(taxYear) || taxYear < 2000 || taxYear > 2100) {
        return { error: 'Ange ett giltigt skatteår (2000–2100)' };
      }
      if (!Number.isInteger(tableNumber) || tableNumber < 29 || tableNumber > 42) {
        return { error: 'Tabellnummer måste vara 29–42' };
      }
      if (!Number.isInteger(columnNumber) || columnNumber < 1 || columnNumber > 6) {
        return { error: 'Kolumn måste vara 1–6' };
      }
      if (dayTypeRaw !== '30B' && dayTypeRaw !== '30%') {
        return { error: 'Ogiltig dagtyp' };
      }

      try {
        await upsertTaxSettings({
          taxYear,
          tableNumber,
          columnNumber,
          dayType: dayTypeRaw,
        });
        router.replace('/dashboard');
        return { error: null };
      } catch (err) {
        return {
          error: err instanceof Error ? err.message : 'Kunde inte spara skattetabell',
        };
      }
    },
    taxInitialState,
  );

  if (authLoading || profilesLoading || !profilesSettled || (user && !ready)) {
    return <OnboardingStatus label="Förbereder…" />;
  }

  if (!user) {
    return <AuthRequired />;
  }

  if (profilesError && !profilesLoaded && !hasProfile) {
    return (
      <FadeIn className="w-full space-y-4">
        <OnboardingHeader step="profile" includeTaxStep={false} />
        <PageError message={profilesError} />
        <Button
          type="button"
          className="w-full"
          onClick={() => {
            void reload().catch(() => undefined);
          }}
        >
          Försök igen
        </Button>
      </FadeIn>
    );
  }

  return (
    <FadeIn className="w-full">
      <OnboardingHeader step={step} includeTaxStep={includeTaxStep} />

      {step === 'profile' ? (
        <Card className="border-border/60 shadow-lg shadow-primary/5">
          <CardHeader>
            <CardTitle>Skapa din jobbprofil</CardTitle>
            <CardDescription>
              Timlön och valfri manuell skattesats. Du behöver minst en profil för att logga pass.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <JobProfileForm
              agreements={agreements}
              submitLabel="Spara och fortsätt"
              pendingLabel="Sparar…"
              cancelHref={null}
              showAgreementHint
              onSubmit={async (data) => {
                const created = await createJobProfile({
                  name: data.name,
                  hourlyWage: data.hourlyWage,
                  taxRate: data.taxRate,
                  employerName: data.employerName ?? undefined,
                  isPrimary: true,
                  collectiveAgreementId: data.collectiveAgreementId,
                });
                stayInFlowRef.current = true;
                // Applicera create-svar lokalt så list-fetch-fel inte nollställer flödet
                setProfiles((current) => {
                  const others = current.filter((p) => p.id !== created.id);
                  return [...others, created];
                });
                try {
                  await reload();
                } catch {
                  // reload() rensar listan vid hard fail — återställ create-svaret
                  setProfiles([created]);
                }
                setStep('premium');
                router.replace('/onboarding?step=premium');
              }}
            />
          </CardContent>
        </Card>
      ) : null}

      {step === 'premium' ? (
        <Card className="border-border/60 shadow-lg shadow-primary/5">
          <CardHeader className="space-y-2">
            <CardTitle className="flex items-center gap-2">
              <Crown className="size-5 text-primary" />
              Vill du skaffa Premium?
            </CardTitle>
            <CardDescription>
              Premium ger Skatteverkets tabell, historik, flera profiler och mer. Gratisplanen
              fungerar med manuell skattesats på jobbprofilen.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <PremiumFeatureList highlightsIds={['tax', 'history', 'profiles', 'bulk']} compact />

            {checkoutError ? <PageError message={checkoutError} variant="inline" /> : null}

            <div className="flex flex-col gap-2">
              {isPremium ? (
                <Button
                  type="button"
                  size="lg"
                  className="h-11 w-full"
                  onClick={() => {
                    setStep('tax');
                    router.replace('/onboarding?step=tax');
                  }}
                >
                  Ja — välj skattetabell
                </Button>
              ) : (
                <Button
                  type="button"
                  size="lg"
                  className="h-11 w-full"
                  disabled={checkoutPending}
                  onClick={() => {
                    void startCheckout({
                      successPath: '/onboarding?step=tax&checkout=success',
                      cancelPath: '/onboarding?step=premium',
                    });
                  }}
                >
                  {checkoutPending ? 'Öppnar checkout…' : 'Ja — uppgradera och välj tabell'}
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="h-11 w-full"
                onClick={() => router.replace('/dashboard')}
              >
                Nej tack — till dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {step === 'tax' ? (
        <Card className="border-border/60 shadow-lg shadow-primary/5">
          <CardHeader>
            <CardTitle>Välj skattetabell</CardTitle>
            <CardDescription>
              {isPremium
                ? 'Tabellnummer finns oftast på lönespecen. Kolumn 1 är vanligast för lön.'
                : 'Premium krävs för att spara tabellen. Uppgradera eller fortsätt till dashboard.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isPremium ? (
              <div className="space-y-3 rounded-lg border border-border bg-muted/40 p-4">
                <p className="text-sm text-muted-foreground">
                  Om du just betalade kan det ta några sekunder innan Premium syns. Kontrollera
                  status innan du startar en ny checkout.
                </p>
                {premiumCheckHint ? (
                  <p className="text-sm text-muted-foreground" role="status">
                    {premiumCheckHint}
                  </p>
                ) : null}
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={premiumCheckPending}
                    onClick={() => {
                      setPremiumCheckPending(true);
                      setPremiumCheckHint('Kontrollerar…');
                      void refreshUser()
                        .then((me) => {
                          if (me?.isPremium) {
                            setPremiumCheckHint(null);
                          } else {
                            setPremiumCheckHint(
                              'Premium syns inte ännu. Vänta lite innan du betalar igen.',
                            );
                          }
                        })
                        .catch(() => {
                          setPremiumCheckHint('Kunde inte kontrollera status. Försök igen.');
                        })
                        .finally(() => setPremiumCheckPending(false));
                    }}
                  >
                    {premiumCheckPending ? 'Kontrollerar…' : 'Kontrollera Premium-status'}
                  </Button>
                  {allowNewCheckout ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={checkoutPending || premiumCheckPending}
                      onClick={() => {
                        void startCheckout({
                          successPath: '/onboarding?step=tax&checkout=success',
                          cancelPath: '/onboarding?step=premium',
                        });
                      }}
                    >
                      {checkoutPending ? 'Öppnar checkout…' : 'Starta ny checkout'}
                    </Button>
                  ) : null}
                </div>
                {checkoutError ? <PageError message={checkoutError} variant="inline" /> : null}
              </div>
            ) : null}

            <form action={taxAction} className="space-y-4">
              <fieldset
                disabled={!isPremium || taxPending}
                className="space-y-4 disabled:opacity-60"
              >
                <div className="space-y-2">
                  <Label htmlFor="taxYear">Skatteår</Label>
                  <Input
                    id="taxYear"
                    name="taxYear"
                    type="number"
                    required
                    min={2000}
                    max={2100}
                      defaultValue={defaultTaxYear()}
                      className="h-11"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tableNumber">Tabellnummer</Label>
                  <select
                    name="tableNumber"
                    id="tableNumber"
                    defaultValue={33}
                    className="flex h-11 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {TABLE_OPTIONS.map((n) => (
                      <option key={n} value={n}>
                        Tabell {n}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="columnNumber">Kolumn</Label>
                  <select
                    id="columnNumber"
                    name="columnNumber"
                    defaultValue={1}
                    className="flex h-11 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        Kolumn {n}
                        {n === 1 ? ' (lön — vanligt)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dayType">Tabelltyp</Label>
                  <select
                    id="dayType"
                    name="dayType"
                    defaultValue="30B"
                    className="flex h-11 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <option value="30B">30B — månadslön (rekommenderas)</option>
                    <option value="30%">30% — höga inkomster</option>
                  </select>
                </div>
              </fieldset>

              {taxState.error ? <PageError message={taxState.error} variant="inline" /> : null}

              {isPremium ? (
                <Button type="submit" disabled={taxPending} size="lg" className="h-11 w-full">
                  {taxPending ? 'Sparar…' : 'Spara och gå till dashboard'}
                </Button>
              ) : null}

              <Button
                type="button"
                variant="outline"
                size="lg"
                className="h-11 w-full"
                onClick={() => router.replace('/dashboard')}
              >
                {isPremium ? 'Hoppa över till dashboard' : 'Fortsätt till dashboard'}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </FadeIn>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<OnboardingStatus label="Laddar…" />}>
      <OnboardingContent />
    </Suspense>
  );
}
