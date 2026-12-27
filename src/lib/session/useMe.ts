'use client';

import { useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { getMe, isApiError, type Me } from '@/lib/api';
import { sessionHttp } from './sessionHttp';
import { meQueryPolicy, shouldRetryMe, viewerOf, type Viewer } from './viewer';

export const meQueryKey = ['me'] as const;

const noop = () => () => {};

/** false on the server and during hydration, true afterwards. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}

export function useMe(): UseQueryResult<Me | null> {
  const hydrated = useHydrated();
  const query = useQuery({
    queryKey: meQueryKey,
    queryFn: async (): Promise<Me | null> => {
      try {
        return await getMe(sessionHttp);
      } catch (e) {
        if (isApiError(e) && e.status === 401) return null;
        throw e;
      }
    },
    ...meQueryPolicy,
    retry: (failureCount, error) =>
      shouldRetryMe(failureCount, isApiError(error) ? error.status : null),
  });
  // The server never knows the visitor, so it renders every useMe consumer as pending. When
  // /auth/me answers before a consumer hydrates (slow phones), the cache already holds the
  // answer and the first client render would differ from the HTML: React error #418 and a
  // full client re-render. Report "pending" for that one render, like the server did.
  if (!hydrated) {
    return {
      ...query,
      data: undefined,
      error: null,
      status: 'pending',
      isPending: true,
      isLoading: true,
      isSuccess: false,
      isError: false,
      isLoadingError: false,
      isRefetchError: false,
      isFetched: false,
      isFetchedAfterMount: false,
    } as UseQueryResult<Me | null>;
  }
  return query;
}

export function useViewer(): Viewer {
  const { data, isPending } = useMe();
  return viewerOf({ data, isPending });
}

export function useInvalidateMe(): () => Promise<void> {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: meQueryKey });
}
