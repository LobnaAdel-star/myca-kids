'use client';

import { useEffect, useRef } from 'react';

export function useTrackOnce(signature: string | null, effect: () => void): void {
  const fired = useRef<string | null>(null);

  const latest = useRef(effect);
  useEffect(() => {
    latest.current = effect;
  });

  useEffect(() => {
    if (!signature || fired.current === signature) return;
    fired.current = signature;
    latest.current();
  }, [signature]);
}
