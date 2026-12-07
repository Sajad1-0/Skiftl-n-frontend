// app/unsubscribe/page.tsx
'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState, useTransition } from 'react';
import { Logo } from '@/components/brand/logo';
import { PageError } from '@/components/feedback/page-error';
import { FadeIn } from '@/components/motion/fade-in';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { unsubscribeMarketingEmails } from '@/lib/api';

function UnsubscribeForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function handleUnsubscribe() {
    if (!token) {
      setError('Länken saknar giltig token.');
      return;
    }
    startTransition(async () => {
      try {
        await unsubscribeMarketingEmails(token);
        setDone(true);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Kunde inte avregistrera');
      }
    });
  }

  return (
    <Card className="w-full max-w-md border-border/60 shadow-lg shadow-primary/5">
      <CardHeader className="space-y-4">
        <Logo href="/" size="lg" showWordmark />
        <CardTitle className="text-2xl font-semibold tracking-tight">Marknadsmejl</CardTitle>
        <CardDescription>
          Avregistrera dig från Premium-beta och liknande utskick. Välkomst- och kontomejl påverkas
          inte.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error ? <PageError message={error} variant="inline" /> : null}
        {done ? (
          <p className="text-sm text-muted-foreground">
            Du är avregistrerad. Du kan ändra detta igen under{' '}
            <Link href="/account" className="text-primary underline-offset-4 hover:underline">
              Konto
            </Link>{' '}
            när du är inloggad.
          </p>
        ) : (
          <Button type="button" disabled={isPending || !token} onClick={handleUnsubscribe}>
            {isPending ? 'Avregistrerar…' : 'Avregistrera från marknadsmejl'}
          </Button>
        )}
        {!token ? (
          <p className="text-sm text-muted-foreground">Öppna länken från mejlet för att fortsätta.</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default function UnsubscribePage() {
  return (
    <FadeIn className="flex min-h-full items-center justify-center bg-gradient-to-b from-muted/40 to-background px-4 py-16">
      <Suspense
        fallback={
          <p className="text-sm text-muted-foreground" role="status">
            Laddar…
          </p>
        }
      >
        <UnsubscribeForm />
      </Suspense>
    </FadeIn>
  );
}
