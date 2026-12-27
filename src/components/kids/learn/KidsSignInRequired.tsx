'use client';

import { Lock } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Container } from '@/components/layout';
import { Button, EmptyState } from '@/components/ui';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsPath } from '@/lib/kids/routing';

export function KidsSignInRequired() {
  const m = kidsMessages;
  const pathname = usePathname();
  const returnUrl = encodeURIComponent(pathname);
  return (
    <Container dir={'rtl'} className="flex flex-1 items-center justify-center py-12 [&>div]:w-full [&>div]:max-w-[40rem] [&>div]:rounded-3xl [&>div]:border [&>div]:border-[var(--border-subtle)] [&>div]:bg-[var(--bg-surface)]">
      <EmptyState
        icon={<Lock />}
        title={m.signIn.title}
        description={m.signIn.description}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button asChild className="h-12 bg-[var(--accent-500)] px-6 font-bold text-[var(--accent-foreground)] hover:bg-[var(--accent-600)] active:bg-[var(--accent-700)]">
              <Link href={`${kidsPath('/login')}?returnUrl=${returnUrl}`}>{m.signIn.login}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`${kidsPath('/register')}?returnUrl=${returnUrl}`}>{m.signIn.register}</Link>
            </Button>
          </div>
        }
      />
    </Container>
  );
}
