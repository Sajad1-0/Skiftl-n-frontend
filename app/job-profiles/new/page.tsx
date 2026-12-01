'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PageLoading } from '@/components/feedback/page-loading';
import { JobProfileForm } from '@/components/job-profiles/job-profile-form';
import { AppShell } from '@/components/layout/app-shell';
import { FadeIn } from '@/components/motion/fade-in';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthUser } from '@/hooks/use-auth-user';
import { useCollectiveAgreements } from '@/hooks/use-collective-agreements';
import { useJobProfiles } from '@/hooks/use-job-profiles';
import { createJobProfile } from '@/lib/api';
import {
  FREE_ACTIVE_PROFILE_CAP,
  PREMIUM_ACTIVE_PROFILE_CAP,
  activeProfileCap,
} from '@/lib/profile-caps';

export default function NewJobProfilePage() {
  const router = useRouter();
  const { user, userName, isLoading: authLoading } = useAuthUser();
  const { profiles } = useJobProfiles({ enabled: !!user, softFail: true });
  const { agreements } = useCollectiveAgreements({ enabled: !!user });

  const activeCount = profiles.filter((p) => p.archivedAt == null).length;
  const isPremium = user?.isPremium === true;
  const cap = activeProfileCap(isPremium);
  const blockedReason =
    user && activeCount >= cap
      ? isPremium
        ? `Du har redan ${PREMIUM_ACTIVE_PROFILE_CAP} aktiva profiler. Arkivera en först.`
        : `Gratisplan tillåter ${FREE_ACTIVE_PROFILE_CAP} profil. Uppgradera till Premium för fler.`
      : null;

  if (authLoading) {
    return <PageLoading label="Laddar…" userName={userName} />;
  }

  return (
    <AppShell userName={userName}>
      <FadeIn className="mx-auto w-full max-w-lg">
        <Card>
          <CardHeader>
            <CardTitle>Skapa jobbprofil</CardTitle>
            <CardDescription>Ange timlön i kronor. Vi sparar den som öre.</CardDescription>
          </CardHeader>
          <CardContent>
            {blockedReason ? (
              <div className="mb-4 space-y-3 rounded-lg border border-border bg-muted/40 p-4">
                <p className="text-sm text-muted-foreground">{blockedReason}</p>
                <Button asChild variant="outline">
                  <Link href={user?.isPremium ? '/job-profiles' : '/premium'}>
                    {user?.isPremium ? 'Tillbaka till profiler' : 'Uppgradera till Premium'}
                  </Link>
                </Button>
              </div>
            ) : null}

            <JobProfileForm
              agreements={agreements}
              submitLabel="Skapa profil"
              disabled={!!blockedReason}
              showAgreementHint
              onSubmit={async (data) => {
                await createJobProfile({
                  name: data.name,
                  hourlyWage: data.hourlyWage,
                  taxRate: data.taxRate,
                  employerName: data.employerName ?? undefined,
                  isPrimary: data.isPrimary,
                  collectiveAgreementId: data.collectiveAgreementId,
                });
                router.push('/job-profiles');
              }}
            />

            <p className="mt-6 text-sm text-muted-foreground">
              <Link href="/job-profiles" className="underline-offset-4 hover:underline">
                Tillbaka till listan
              </Link>
            </p>
          </CardContent>
        </Card>
      </FadeIn>
    </AppShell>
  );
}
