'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { trackMetaPageView } from './track';

export function MetaPixelPageView() {
  const pathname = usePathname();
  const countedPath = useRef<string | null>(null);

  useEffect(() => {
    const isFirstPage = countedPath.current === null;
    if (countedPath.current === pathname) return;
    countedPath.current = pathname;
    if (!isFirstPage) trackMetaPageView();
  }, [pathname]);

  return null;
}
