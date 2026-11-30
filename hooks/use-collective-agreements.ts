'use client';

import { useEffect, useState } from 'react';
import { listCollectiveAgreements } from '@/lib/api';
import type { PublicAgreement } from '@/lib/types';

interface UseCollectiveAgreementsOptions {
  /** false = hoppa över fetch (t.ex. innan auth) */
  enabled?: boolean;
}

export interface UseCollectiveAgreementsResult {
  agreements: PublicAgreement[];
  isLoading: boolean;
}

export function agreementNameById(agreements: PublicAgreement[], id: string | null): string {
  if (!id) return '—';
  return agreements.find((a) => a.id === id)?.name ?? 'Okänt avtal';
}

/** Soft-fail: vid fel → tom lista (OB-select ska aldrig blocka sidan). */
export function useCollectiveAgreements(
  options: UseCollectiveAgreementsOptions = {},
): UseCollectiveAgreementsResult {
  const { enabled = true } = options;
  const [agreements, setAgreements] = useState<PublicAgreement[]>([]);
  const [isLoading, setIsLoading] = useState(enabled);

  useEffect(() => {
    if (!enabled) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    void listCollectiveAgreements()
      .then((data) => {
        if (!cancelled) setAgreements(data);
      })
      .catch(() => {
        if (!cancelled) setAgreements([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return { agreements, isLoading };
}
