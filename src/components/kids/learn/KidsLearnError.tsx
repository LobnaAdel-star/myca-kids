'use client';

import { AlertTriangle, RotateCw } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { Button, EmptyState, Spinner } from '@/components/ui';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsCoursesHref } from '@/lib/kids/routing';

export function KidsLearnError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const m = kidsMessages;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [tries, setTries] = useState(0);

  useEffect(() => {
    console.error('Kids learning error:', error);
  }, [error]);

  const retry = () => {
    setTries((n) => n + 1);
    startTransition(() => {
      router.refresh();
      reset();
    });
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-16">
      <EmptyState
        icon={<AlertTriangle />}
        title={m.errorBoundary.title}
        description={tries > 0 ? m.errorBoundary.descriptionRetry : m.errorBoundary.descriptionFirst}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={retry} disabled={pending} aria-busy={pending}>
              {pending ? <Spinner size="sm" /> : <RotateCw className="size-4" aria-hidden />}
              {m.errorBoundary.retry}
            </Button>
            <Button asChild variant="outline">
              <Link href={kidsCoursesHref()}>{m.errorBoundary.backToCourses}</Link>
            </Button>
          </div>
        }
      />
    </div>
  );
}
