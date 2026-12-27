'use client';

import { LayoutDashboard, PencilLine } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { ADMIN_PATH } from '@/components/auth/returnUrl';
import { STUDIO_URL, studioHrefForPath } from '@/lib/cms/studio';
import { useMe } from '@/lib/session';
import { Container } from './container';

const LINK =
  'inline-flex items-center gap-1.5 rounded-sm py-1 font-medium hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

export function AdminBar() {
  const { data: me } = useMe();
  const pathname = usePathname();

  if (!me?.isAdmin) return null;

  const editHref = studioHrefForPath(pathname);

  return (
    <div dir="rtl" className="bg-brand-600 text-white">
      <Container>
        <div className="flex h-9 items-center gap-4 text-[13px] leading-none">
          <a href={ADMIN_PATH} className={LINK}>
            <LayoutDashboard aria-hidden className="size-4" />
            لوحة التحكم
          </a>

          <a href={editHref ?? STUDIO_URL} className={LINK}>
            <PencilLine aria-hidden className="size-4" />
            {editHref ? 'تحرير هذه الصفحة' : 'تحرير المحتوى'}
          </a>

          <span className="ms-auto truncate text-white/70">{me.name}</span>
        </div>
      </Container>
    </div>
  );
}
