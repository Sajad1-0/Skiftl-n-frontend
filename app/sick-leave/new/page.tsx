// app/sick-leave/new/page.tsx
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useActionState } from 'react';
import { AuthRequired, PageError } from '@/components/feedback/page-error';
import { PageLoading } from '@/components/feedback/page-loading';
import { FadeIn } from '@/components/motion/fade-in';
import { PremiumFeatureGate } from '@/components/premium/premium-feature-gate';
import { HealthConsentCard } from '@/components/sick-leave/health-consent-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthUser } from '@/hooks/use-auth-user';
import { useJobProfiles } from '@/hooks/use-job-profiles';
import { createSickLeave } from '@/lib/api';

interface FormState {
  error: string | null;
}

const initialState: FormState = { error: null };

export default function NewSickLeavePage() {
  const router = useRouter();
  const { user, userName, isLoading: authLoading, setUser } = useAuthUser();
  const hasHealthConsent = Boolean(user?.healthConsentAt);
  const {
    profiles,
    isLoading: profilesLoading,
    error: profilesError,
    primaryId,
  } = useJobProfiles({ enabled: !!user?.isPremium && hasHealthConsent });

  const [state, formAction, isPending] = useActionState(
    async (_prev: FormState, formData: FormData): Promise<FormState> => {
      const jobProfileId = String(formData.get('jobProfileId') ?? '');
      const startDate = String(formData.get('startDate') ?? '');
      const endDate = String(formData.get('endDate') ?? '');
      const notes = String(formData.get('notes') ?? '');

      if (!jobProfileId) return { error: 'Välj jobb profil' };
      if (!startDate || !endDate) return { error: 'Ange start- och slutdatum' };
      if (endDate < startDate)
        return { error: 'Slutdatum måste vara samma dag eller efter startdatum' };

      try {
        await createSickLeave({
          jobProfileId,
          startDate,
          endDate,
          notes: notes.length > 0 ? notes : undefined,
        });
        router.push('/sick-leave');
        return { error: null };
      } catch (err) {
        return { error: err instanceof Error ? err.message : 'Kunde inte skapa sjukanmälan' };
      }
    },
    initialState,
  );

  const isLoading = authLoading || (!!user?.isPremium && hasHealthConsent && profilesLoading);

  if (isLoading) return <PageLoading label="Laddar..." userName={userName} />;
  if (!user) return <AuthRequired />;

  return (
    <PremiumFeatureGate
      isPremium={user.isPremium}
      userName={userName}
      featureId="sick"
      backHref="/sick-leave"
      backLabel="Tillbaka"
    >
      {!hasHealthConsent ? (
        <FadeIn>
          <HealthConsentCard onConsented={(next) => setUser(next)} />
        </FadeIn>
      ) : (
        <FadeIn>
          <Card>
            <CardHeader>
              <CardTitle>Ny sjukperiod</CardTitle>
              <CardDescription>
                Första passdagen i perioden blir karensdag. Övriga dagar ger 80% av (timlön x
                timmar).
              </CardDescription>
            </CardHeader>
            <CardContent>
              {profilesError ? (
                <PageError message={profilesError} variant="inline" />
              ) : profiles.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Skapa en jobbprofil.{' '}
                  <Link href="/job-profiles/new" className="underline underline-offset-4">
                    Skapa profil
                  </Link>
                </p>
              ) : (
                <form action={formAction} className="flex flex-col gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="jobProfileId">Jobbprofil</Label>
                    <select
                      name="jobProfileId"
                      id="jobProfileId"
                      required
                      defaultValue={primaryId}
                      className="flex h-11 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      {profiles.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                          {p.isPrimary ? ' (primär)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="startDate">Från</Label>
                    <Input id="startDate" name="startDate" type="date" required className="h-11" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endDate">Till</Label>
                    <Input id="endDate" name="endDate" type="date" required className="h-11" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="notes">Anteckning (valfritt)</Label>
                    <textarea
                      id="notes"
                      name="notes"
                      maxLength={2000}
                      rows={3}
                      className="flex min-h-20 w-full rounded-md border border-input bg-transparent p-1.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    />
                    <p className="text-xs text-muted-foreground">
                      Skriv inte diagnos eller andra hälsodetaljer — bara praktiska anteckningar.
                    </p>
                  </div>

                  {state.error ? <PageError message={state.error} variant="inline" /> : null}

                  <div className="flex gap-2 pt-2">
                    <Button type="submit" disabled={isPending} className="flex-1">
                      {isPending ? 'Sparar…' : 'Spara period'}
                    </Button>
                    <Button type="button" variant="outline" className="flex-1" asChild>
                      <Link href="/sick-leave">Avbryt</Link>
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </FadeIn>
      )}
    </PremiumFeatureGate>
  );
}
