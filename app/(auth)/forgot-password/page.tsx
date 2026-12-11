'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Logo } from '@/components/brand/logo';
import { PageError } from '@/components/feedback/page-error';
import { FadeIn } from '@/components/motion/fade-in';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { forgotPassword } from '@/lib/api';

interface FormState {
  error: string | null;
  message: string | null;
}

const initialState: FormState = { error: null, message: null };

export default function ForgotPasswordPage() {
  const [state, formAction, isPending] = useActionState(
    async (_prev: FormState, formDate: FormData): Promise<FormState> => {
      const email = String(formDate.get('email') ?? '').trim();

      try {
        await forgotPassword(email);
        return {
          error: null,
          message: 'Om konto finns skickar vi en länk för att återställa lösenordet.',
        };
      } catch (error) {
        return {
          error: error instanceof Error ? error.message : 'Något gick fel',
          message: null,
        };
      }
    },
    initialState,
  );

  return (
    <FadeIn>
      <Card className="border-border/60 shadow-lg shadow-primary/5">
        <CardHeader className="space-y-4 pb-4">
          <Logo href="/" size="lg" showWordmark />
          <CardTitle className="text-2xl font-semibold tracking-tight">Glömt lösenord</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="flex flex-col gap-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-muted-foreground">
                E-post
              </Label>
              <Input
                id="email"
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder="namn@example.com"
                className="h-11"
              />
            </div>

            {state.error ? <PageError message={state.error} /> : null}
            {state.message ? (
              <p className="text-sm text-muted-foreground">{state.message}</p>
            ) : null}
            <Button type="submit" disabled={isPending} size="lg" className="mt-1 h-11 w-full">
              {isPending ? 'Skickar…' : 'Skicka återställningslänk'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            <Link
              href="/login"
              className="font-medium text-foreground underline underline-offset-4"
            >
              Tillbaka till inloggning
            </Link>
          </p>
        </CardContent>
      </Card>
    </FadeIn>
  );
}
