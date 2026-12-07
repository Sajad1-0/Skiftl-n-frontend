// app/account/page.tsx
'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { AuthRequired, PageError } from '@/components/feedback/page-error';
import { PageLoading } from '@/components/feedback/page-loading';
import { AppShell } from '@/components/layout/app-shell';
import { FadeIn } from '@/components/motion/fade-in';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthUser } from '@/hooks/use-auth-user';
import {
  deleteAccount,
  exportMyData,
  logout,
  revokeHealthConsent,
  triggerBlobDownload,
  updateMarketingEmails,
} from '@/lib/api';
import { clearLegacyToken } from '@/lib/auth-storage';

export default function AccountPage() {
  const router = useRouter();
  const { user, userName, isLoading, setUser } = useAuthUser();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (isLoading) return <PageLoading label="Laddar konto…" userName={userName} />;
  if (!user) return <AuthRequired />;

  async function handleExport() {
    if (!password) {
      setError('Ange ditt lösenord för att exportera');
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const blob = await exportMyData(password);
      triggerBlobDownload(blob, `shiftkit-export-${new Date().toISOString().slice(0, 10)}.pdf`);
      setMessage('PDF-export nedladdad.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export misslyckades');
    } finally {
      setBusy(false);
    }
  }

  async function handleRevokeHealth() {
    if (!password) {
      setError('Ange ditt lösenord för att återkalla samtycke');
      return;
    }
    if (!window.confirm('Återkalla hälsosamtycke? Alla dina sjukperioder raderas permanent.')) {
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const updated = await revokeHealthConsent(password);
      setUser(updated);
      setMessage('Hälsosamtycke återkallat. Sjukperioder raderade.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kunde inte återkalla');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!password) {
      setError('Ange ditt lösenord för att radera kontot');
      return;
    }
    if (!window.confirm('Radera kontot permanent? Detta går inte att ångra.')) return;
    setBusy(true);
    setError(null);
    try {
      await deleteAccount(password);
      // deleteAccount rensar httpOnly-cookien i svaret; logout är fallback om clear misslyckats
      try {
        await logout();
      } catch {
        // Session kan redan vara borta efter delete
      }
      clearLegacyToken();
      router.replace('/register');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kunde inte radera kontot');
      setBusy(false);
    }
  }

  async function handleMarketingToggle() {
    if (!user) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const nextOptedOut = !user.marketingEmailsOptedOut;
      const updated = await updateMarketingEmails(nextOptedOut);
      setUser(updated);
      setMessage(
        nextOptedOut
          ? 'Avregistrerad från marknadsmejl. Schemalagda utskick avbryts.'
          : 'Marknadsmejl är på igen (redan schemalagda mejl återställs inte).',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kunde inte uppdatera mejlinställningar');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell userName={userName}>
      <FadeIn className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Konto</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {user.email} · GDPR: export, mejl, hälsosamtycke och radering
          </p>
        </div>

        {error ? <PageError message={error} variant="inline" /> : null}
        {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}

        <Card>
          <CardHeader>
            <CardTitle>Bekräfta med lösenord</CardTitle>
            <CardDescription>
              Krävs för export, återkalla hälsosamtycke och radera konto.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label htmlFor="accountPassword">Lösenord</Label>
              <Input
                id="accountPassword"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ladda ner mina data</CardTitle>
            <CardDescription>
              PDF med konto, profiler, pass, sjukperioder och skatt.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              disabled={busy}
              onClick={() => void handleExport()}
            >
              <Download className="size-4" />
              Exportera
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Marknadsmejl</CardTitle>
            <CardDescription>
              Premium-beta och liknande utskick via e-post. Välkomst- och kontomejl skickas ändå.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              Status:{' '}
              {user.marketingEmailsOptedOut ? 'Avregistrerad' : 'Prenumererar'}
            </p>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void handleMarketingToggle()}
            >
              {user.marketingEmailsOptedOut
                ? 'Aktivera marknadsmejl igen'
                : 'Avregistrera från marknadsmejl'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Hälsosamtycke (sjukfrånvaro)</CardTitle>
            <CardDescription>
              {user.healthConsentAt
                ? `Givet ${new Date(user.healthConsentAt).toLocaleString('sv-SE')}`
                : 'Inget samtycke sparat'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {user.healthConsentAt ? (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => void handleRevokeHealth()}
              >
                Återkalla samtycke
              </Button>
            ) : (
              <p className="text-sm text-muted-foreground">
                Du ger samtycke första gången du öppnar Sjukanmälan.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="border-destructive/30">
          <CardHeader>
            <CardTitle className="text-destructive">Radera konto</CardTitle>
            <CardDescription>
              Tar bort all data i Shiftkit och avslutar Stripe-abonnemang om det finns.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              variant="destructive"
              className="gap-2"
              disabled={busy}
              onClick={() => void handleDelete()}
            >
              <Trash2 className="size-4" />
              Radera mitt konto
            </Button>
          </CardContent>
        </Card>
      </FadeIn>
    </AppShell>
  );
}
