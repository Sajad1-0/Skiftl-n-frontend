'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useActionState, useEffect, useState } from 'react';
import { Logo } from '@/components/brand/logo';
import { PageError } from '@/components/feedback/page-error';
import { FadeIn } from '@/components/motion/fade-in';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { resetPassword } from '@/lib/api';

interface FormState {
  error: string | null;
}

const initialState: FormState = { error: null };

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [token, setToken] = useState(() => searchParams.get('token')?.trim() ?? '');

  // Ta bort token från URL så den inte läcker via Referer / historik / loggar
  useEffect(() => {
    const fromQuery = searchParams.get('token')?.trim() ?? '';
    if (!fromQuery) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToken(fromQuery);
    router.replace('/reset-password', { scroll: false });
  }, [searchParams, router]);

  const [state, formAction, isPending] = useActionState(
    async (_prev: FormState, formData: FormData): Promise<FormState> => {
      const password = String(formData.get('password') ?? '');
      const confirm = String(formData.get('confirmPassword') ?? '');
      if (!token) {
        return { error: 'Länken saknar token. Begär en ny återställning.' };
      }
      if (password.length > 72) {
        return { error: 'Lösenordet får vara högst 72 tecken' };
      }
      if (password !== confirm) {
        return { error: 'Lösenorden matchar inte' };
      }
      try {
        await resetPassword(token, password);
        router.replace('/login');
        return { error: null };
      } catch (error) {
        return {
          error: error instanceof Error ? error.message : 'Kunde inte återställa lösenordet',
        };
      }
    },
    initialState,
  );

  if (!token) {
    return (
      <Card className="border-border/60 shadow-lg shadow-primary/5">
        <CardHeader className="space-y-4 pb-4">
          <Logo href="/" size="lg" showWordmark />
          <CardTitle className="text-2xl font-semibold tracking-tight">
            Välj nytt lösenord
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            Länken saknar giltig token. Begär en ny återställning och öppna länken från mejlet.
          </p>
          <Button asChild size="lg" className="h-11 w-full">
            <Link href="/forgot-password">Begär ny länk</Link>
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            <Link
              href="/login"
              className="font-medium text-foreground underline underline-offset-4"
            >
              Tillbaka till inloggning
            </Link>
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/60 shadow-lg shadow-primary/5">
      <CardHeader className="space-y-4 pb-4">
        <Logo href="/" size="lg" showWordmark />
        <CardTitle className="text-2xl font-semibold tracking-tight">Välj nytt lösenord</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="flex flex-col gap-4">
          <div className="space-y-2">
            <Label htmlFor="password" className="text-muted-foreground">
              Nytt lösenord
            </Label>
            <Input
              id="password"
              type="password"
              name="password"
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              className="h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmPassword" className="text-muted-foreground">
              Bekräfta lösenord
            </Label>
            <Input
              id="confirmPassword"
              type="password"
              name="confirmPassword"
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              className="h-11"
            />
          </div>
          {state.error ? <PageError message={state.error} /> : null}
          <Button type="submit" disabled={isPending} size="lg" className="mt-1 h-11 w-full">
            {isPending ? 'Sparar…' : 'Spara nytt lösenord'}
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
            Tillbaka till inloggning
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <FadeIn>
      <Suspense
        fallback={
          <p className="text-sm text-muted-foreground" role="status">
            Laddar…
          </p>
        }
      >
        <ResetPasswordForm />
      </Suspense>
    </FadeIn>
  );
}
