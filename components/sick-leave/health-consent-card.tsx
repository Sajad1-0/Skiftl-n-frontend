'use client';

import { useState, useTransition } from 'react';
import { PageError } from '@/components/feedback/page-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { grantHealthConsent } from '@/lib/api';
import type { PublicUser } from '@/lib/types';

interface HealthConsentCardProps {
  onConsented: (user: PublicUser) => void;
}

const CONSENT_TEXT =
  'Jag samtycker till att Shiftkit sparar datum för min sjukfrånvaro för att räkna ut sjuklön. Uppgiften räknas som en hälsouppgift. Den delas inte med någon, och jag kan när som helst återkalla samtycket under Konto, varvid mina sjukperioder raderas.';

export function HealthConsentCard({ onConsented }: HealthConsentCardProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleConsent() {
    startTransition(async () => {
      try {
        const user = await grantHealthConsent();
        onConsented(user);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Kunde inte spara samtycke');
      }
    });
  }

  return (
    <Card className="mx-auto w-full max-w-lg border-border/60">
      <CardHeader>
        <CardTitle>Samtycke krävs</CardTitle>
        <CardDescription>
          Sjukfrånvaro är en känslig personuppgift enligt GDPR. Vi behöver ditt uttryckliga samtycke
          innan du kan använda funktionen.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-sm leading-relaxed text-muted-foreground">{CONSENT_TEXT}</p>
        {error ? <PageError message={error} variant="inline" /> : null}
        <Button type="button" disabled={isPending} onClick={handleConsent} className="w-full">
          {isPending ? 'Sparar…' : 'Jag samtycker'}
        </Button>
      </CardContent>
    </Card>
  );
}
