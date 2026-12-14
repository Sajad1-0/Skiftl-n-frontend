'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Clock, Plus } from 'lucide-react';
import { AuthRequired, PageError } from '@/components/feedback/page-error';
import { PageLoading } from '@/components/feedback/page-loading';
import { AppShell } from '@/components/layout/app-shell';
import { FadeIn } from '@/components/motion/fade-in';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SalaryGoalCard } from '@/components/salary-goal/salary-goal-card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useJobProfiles } from '@/hooks/use-job-profiles';
import { useMonthShiftStats } from '@/hooks/use-month-shift-stats';
import { useMonthlySummary } from '@/hooks/use-monthly-summary';
import { formatKronor } from '@/lib/money';
import { MONTHLY_HOUR_TARGET } from '@/lib/shift-stats';
import PremiumUpgradeDialog from '@/components/premium/premium-upgrade-dialog';

export default function DashboardPage() {
  const router = useRouter();
  const { user, userName, shifts, stats, isLoading, error } = useMonthShiftStats();
  const { summary, isLoading: summaryLoading, error: summaryError } = useMonthlySummary();
  const {
    profiles,
    isLoading: profilesLoading,
    hasLoadedSuccessfully: profilesLoaded,
    hasSettled: profilesSettled,
    error: profilesError,
  } = useJobProfiles({
    enabled: !!user,
  });

  const hasActiveProfile = profiles.some((p) => p.archivedAt == null);

  useEffect(() => {
    // Endast efter lyckad fetch med tom lista — inte vid API-fel
    if (!user || !profilesLoaded) return;
    if (!hasActiveProfile) {
      router.replace('/onboarding');
    }
  }, [user, profilesLoaded, hasActiveProfile, router]);

  if (isLoading || summaryLoading || (user && profilesLoading)) {
    return <PageLoading label="Laddar dashboard…" />;
  }

  if (!user) {
    return <AuthRequired error={error} />;
  }

  if (profilesSettled && profilesError) {
    return (
      <AppShell userName={userName}>
        <PageError message={profilesError} />
      </AppShell>
    );
  }

  if (!profilesLoaded || !hasActiveProfile) {
    return <PageLoading label="Skickar dig till kom igång…" />;
  }

  const displayName = user.firstName;
  const hoursProgress = Math.min(100, Math.round((stats.hours / MONTHLY_HOUR_TARGET) * 100));

  const recentShifts = [...shifts]
    .sort((a, b) => new Date(b.startAt).getTime() - new Date(a.startAt).getTime())
    .slice(0, 5);

  return (
    <AppShell userName={userName}>
      <FadeIn className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
              Välkommen tillbaka, {displayName}!
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Översikt över din arbetstid och lön den här månaden.
            </p>
          </div>
          <div className="flex flex-col gap-2 self-start sm:flex-row sm:self-auto">
            <Button asChild size="lg" className="h-10 gap-1.5">
              <Link href="/shifts/new">
                <Plus className="size-4" />
                Logga pass
              </Link>
            </Button>
            {user.isPremium ? (
              <Button asChild size="lg" variant="outline" className="h-10">
                <Link href="/shifts/bulk">Bulk-logg</Link>
              </Button>
            ) : (
              <PremiumUpgradeDialog
                featureId="bulk"
                triggerLabel="Bulk-logg (Premium)"
                triggerVariant="outline"
                triggerSize="lg"
                triggerClassName="h-10"
              />
            )}
          </div>
        </div>

        {summaryError ? (
          <PageError
            variant="inline"
            message={
              <>
                {summaryError}{' '}
                <Link href="/summary" className="underline underline-offset-4">
                  Öppna sammanfattning
                </Link>
              </>
            }
          />
        ) : null}

        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
              <div>
                <CardTitle>Månadsöversikt</CardTitle>
                <CardDescription>Timmar och beräknad bruttolön denna månad</CardDescription>
              </div>
              <Badge variant="secondary">
                {user.premiumSource === 'beta'
                  ? 'Premium-beta'
                  : user.isPremium
                    ? 'Premium'
                    : 'Gratis'}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {stats.hours.toFixed(1)} av {MONTHLY_HOUR_TARGET} timmar
                  </span>
                  <span className="font-medium tabular-nums">{hoursProgress}%</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${hoursProgress}%` }}
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Beräknad lön (brutto)</p>
                  <p className="text-2xl font-semibold tabular-nums">
                    {summary ? formatKronor(summary.grossOre) : '—'}
                  </p>
                </div>
                <Button asChild variant="outline">
                  <Link href="/summary">
                    <Clock className="size-4" />
                    Visa sammanfattning
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
          {!summaryError ? (
            <SalaryGoalCard
              summary={summary}
              isPremium={user.isPremium}
              showNetAmount
              periodLabel="denna månad"
              footnote="Uppskattning utifrån din nettointäkt/timme denna månad (eller jobbprofil)"
            />
          ) : null}
        </div>
        <FadeIn delayMs={80}>
          <Card>
            <CardHeader>
              <CardTitle>Senaste skift</CardTitle>
              <CardDescription>Dina senaste registrerade pass</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Anteckning</TableHead>
                    <TableHead>Tid</TableHead>
                    <TableHead className="text-right">Belopp</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentShifts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="py-10 text-center text-muted-foreground">
                        Inga skift ännu.{' '}
                        <Link href="/shifts/new" className="underline underline-offset-4">
                          Logga ditt första
                        </Link>
                      </TableCell>
                    </TableRow>
                  ) : (
                    recentShifts.map((shift) => (
                      <TableRow key={shift.id}>
                        <TableCell>{shift.notes ?? '—'}</TableCell>
                        <TableCell className="tabular-nums">
                          {(shift.workedMinutes / 60).toFixed(1)} h
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatKronor(shift.grossOre)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </FadeIn>
      </FadeIn>
    </AppShell>
  );
}
