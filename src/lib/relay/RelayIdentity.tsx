'use client';

import { useEffect } from 'react';
import { useMe } from '@/lib/session/useMe';
import { fetchRelayIdentity, identifyWithRelay, refreshDelayMs } from './identity';

export function RelayIdentity() {
  const { data: me } = useMe();
  const userId = me?.id;

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const identify = async () => {
      const identity = await fetchRelayIdentity();
      if (cancelled || !identity) return;
      identifyWithRelay(identity);
      timer = setTimeout(identify, refreshDelayMs(identity.expiresAt, Date.now()));
    };

    void identify();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [userId]);

  return null;
}
