'use client';

import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { listJobProfiles } from '@/lib/api';
import type { PublicJobProfile } from '@/lib/types';

export function primaryProfileId(profiles: PublicJobProfile[]): string {
  return profiles.find((p) => p.isPrimary)?.id ?? profiles[0]?.id ?? '';
}

export function profileNameById(profiles: PublicJobProfile[], id: string): string {
  return profiles.find((p) => p.id === id)?.name ?? 'Okänd profil';
}

interface UseJobProfilesOptions {
  /** false = hoppa över fetch (t.ex. innan auth / utan Premium) */
  enabled?: boolean;
  includeArchived?: boolean;
  /** Vid fel: behåll ev. befintlig lista och sätt error=null (t.ex. namnlookup i tabell) */
  softFail?: boolean;
}

export interface UseJobProfilesResult {
  profiles: PublicJobProfile[];
  setProfiles: Dispatch<SetStateAction<PublicJobProfile[]>>;
  isLoading: boolean;
  error: string | null;
  primaryId: string;
  reload: () => Promise<PublicJobProfile[]>;
  /** true efter lyckad fetch */
  hasLoadedSuccessfully: boolean;
  /** true efter success eller error — använd för att lämna loading-gates */
  hasSettled: boolean;
}

type ProfilesFetchStatus = 'idle' | 'loading' | 'success' | 'error';

export function useJobProfiles(options: UseJobProfilesOptions = {}): UseJobProfilesResult {
  const { enabled = true, includeArchived = false, softFail = false } = options;
  const [profiles, setProfiles] = useState<PublicJobProfile[]>([]);
  const [status, setStatus] = useState<ProfilesFetchStatus>(enabled ? 'loading' : 'idle');
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async (): Promise<PublicJobProfile[]> => {
    setStatus('loading');
    try {
      const list = await listJobProfiles({ includeArchived });
      setProfiles(list);
      setError(null);
      setStatus('success');
      return list;
    } catch (err: unknown) {
      if (!softFail) {
        setProfiles([]);
        setError(err instanceof Error ? err.message : 'Kunde inte ladda jobbprofiler');
      } else {
        setError(null);
      }
      setStatus('error');
      throw err;
    }
  }, [includeArchived, softFail]);

  useEffect(() => {
    if (!enabled) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStatus('idle');
      setProfiles([]);
      setError(null);
      return;
    }

    let cancelled = false;
    setStatus('loading');

    void listJobProfiles({ includeArchived })
      .then((list) => {
        if (!cancelled) {
          setProfiles(list);
          setError(null);
          setStatus('success');
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          if (!softFail) {
            setProfiles([]);
            setError(err instanceof Error ? err.message : 'Kunde inte ladda jobbprofiler');
          } else {
            setError(null);
          }
          setStatus('error');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, includeArchived, softFail]);

  // enabled + idle = väntar på effect (undvik falsk "tom lista")
  const isLoading = enabled && (status === 'loading' || status === 'idle');

  return {
    profiles,
    setProfiles,
    isLoading,
    error,
    primaryId: primaryProfileId(profiles),
    reload,
    hasLoadedSuccessfully: status === 'success',
    hasSettled: status === 'success' || status === 'error',
  };
}
