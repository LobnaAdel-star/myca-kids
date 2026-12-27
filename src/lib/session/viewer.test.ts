import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { enrollControl, meQueryPolicy, meRetryDelay, shouldRetryMe, viewerOf } from './viewer.ts';

const MEMBER = { id: 1 };

test('a signed-out visitor is a guest only once the server answered with no session', () => {
  assert.equal(viewerOf({ data: null, isPending: false }), 'guest');
});

test('a signed-in visitor whose /me succeeded is a member', () => {
  assert.equal(viewerOf({ data: MEMBER, isPending: false }), 'member');
});

test('a slow /me is checking, never a guest', () => {
  assert.equal(viewerOf({ data: undefined, isPending: true }), 'checking');
});

test('a failed /me with no data is unknown, never a guest', () => {
  assert.equal(viewerOf({ data: undefined, isPending: false }), 'unknown');
});

test('a failed refetch keeps the member the last good answer described', () => {
  assert.equal(viewerOf({ data: MEMBER, isPending: false }), 'member');
});

test('nobody but a confirmed guest is sent to sign in', () => {
  for (const free of [true, false]) {
    for (const viewer of ['checking', 'member', 'unknown'] as const) {
      assert.notEqual(enrollControl(viewer, free), 'sign_in');
    }
  }
});

test('a visitor on a paid course gets the purchase control, not a sign-in wall', () => {
  assert.equal(enrollControl('guest', false), 'add_to_cart');
});

test('a free course still asks a visitor to sign in, because enrolling free needs an account', () => {
  assert.equal(enrollControl('guest', true), 'sign_in');
});

test('a member and an unknown viewer keep the purchase control after a failed /me', () => {
  for (const viewer of ['member', 'unknown'] as const) {
    assert.equal(enrollControl(viewer, false), 'add_to_cart');
    assert.equal(enrollControl(viewer, true), 'enroll_free');
  }
});

test('a transient network or server failure is retried, a definite answer is not', () => {
  assert.equal(shouldRetryMe(0, null), true);
  assert.equal(shouldRetryMe(1, 500), true);
  assert.equal(shouldRetryMe(0, 502), true);
  assert.equal(shouldRetryMe(0, 401), false);
  assert.equal(shouldRetryMe(0, 403), false);
  assert.equal(shouldRetryMe(0, 422), false);
});

test('retries stop after two attempts and back off', () => {
  assert.equal(shouldRetryMe(2, 500), false);
  assert.equal(shouldRetryMe(2, null), false);
  assert.ok(meRetryDelay(1) > meRetryDelay(0));
});

test('a temporary failure followed by a success ends as a member', () => {
  const attempts: Array<{ data: object | null | undefined; isPending: boolean }> = [
    { data: undefined, isPending: true },
    { data: undefined, isPending: true },
    { data: MEMBER, isPending: false },
  ];
  const seen = attempts.map(viewerOf);
  assert.deepEqual(seen, ['checking', 'checking', 'member']);
  assert.equal(enrollControl(seen[2], false), 'add_to_cart');
});

const FAST_RETRY = { retryDelay: () => 5 };
const SETTLE_MS = 400;

async function persistentFailureWith(policy: object): Promise<{ fetches: number; settled: string }> {
  const client = new QueryClient();
  let fetches = 0;
  const options = {
    queryKey: ['me'],
    queryFn: async () => {
      fetches += 1;
      throw Object.assign(new Error('server error'), { status: 500 });
    },
    retry: (failureCount: number, error: Error & { status: number }) => shouldRetryMe(failureCount, error.status),
    ...policy,
  };
  const card = new QueryObserver(client, options);
  let button: (() => void) | null = null;
  let settled = 'checking';
  const stopCard = card.subscribe((result) => {
    settled = viewerOf(result);
    const showsButton = enrollControl(settled as never, false) === 'add_to_cart';
    if (showsButton && !button) button = new QueryObserver(client, options).subscribe(() => {});
    if (!showsButton && button) {
      button();
      button = null;
    }
  });
  await new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
  stopCard();
  (button as (() => void) | null)?.();
  return { fetches, settled };
}

test('a purchase control that reads the viewer itself cannot restart the failed lookup', async () => {
  const { fetches, settled } = await persistentFailureWith({ ...meQueryPolicy, ...FAST_RETRY });
  assert.equal(fetches, 3);
  assert.equal(settled, 'unknown');
});

test('without the policy the mounted control restarts the lookup in a loop', async () => {
  const { fetches } = await persistentFailureWith({ staleTime: 60_000, ...FAST_RETRY });
  assert.ok(fetches > 3);
});
