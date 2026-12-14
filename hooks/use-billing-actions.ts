'use client';

import { useState } from 'react';
import { createBillingCheckout, createBillingPortal } from '@/lib/api';

interface CheckoutOptions {
  successPath?: string;
  cancelPath?: string;
}

interface BillingActions {
  isPending: boolean;
  error: string | null;
  startCheckout: (options?: CheckoutOptions) => Promise<void>;
  openPortal: () => Promise<void>;
  clearError: () => void;
}

export function useBillingActions(): BillingActions {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startCheckout(options?: CheckoutOptions): Promise<void> {
    if (isPending) return;
    setError(null);
    setIsPending(true);

    try {
      const { url } = await createBillingCheckout(options);
      window.location.href = url;
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Checkout misslyckades');
      setIsPending(false);
    }
  }

  async function openPortal(): Promise<void> {
    if (isPending) return;
    setError(null);
    setIsPending(true);
    try {
      const { url } = await createBillingPortal();
      const opened = window.open(url, '_blank', 'noopener,noreferrer');
      if (!opened) {
        // Popup blocker — same-tab fallback so the user still reaches Stripe.
        window.location.href = url;
        return;
      }
      setIsPending(false);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Portal misslyckades');
      setIsPending(false);
    }
  }

  return {
    isPending,
    error,
    startCheckout,
    openPortal,
    clearError: () => setError(null),
  };
}
