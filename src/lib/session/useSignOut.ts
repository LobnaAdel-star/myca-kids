'use client';

import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { clientHttp } from '@/lib/api/http';
import { signOut } from '@/lib/api';
import { clearRegistrationTraces, sessionStore } from '@/lib/landing/signupPrefill';

export interface SignOutOptions {
  all?: boolean;
  redirectTo?: string;
}

export interface UseSignOut {
  signOut: (options?: SignOutOptions) => Promise<void>;
  isSigningOut: boolean;
}

export function useSignOut(): UseSignOut {
  const queryClient = useQueryClient();
  const [isSigningOut, setIsSigningOut] = React.useState(false);

  const run = React.useCallback(
    async (options: SignOutOptions = {}): Promise<void> => {
      setIsSigningOut(true);
      try {
        await signOut(clientHttp, options.all ?? false);
      } catch {
      }
      queryClient.clear();
      clearRegistrationTraces(sessionStore());
      window.location.assign(options.redirectTo ?? '/');
    },
    [queryClient],
  );

  return { signOut: run, isSigningOut };
}
