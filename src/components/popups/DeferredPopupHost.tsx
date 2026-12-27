'use client';

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { isLandingPath } from './isLandingPath';

const PopupHost = dynamic(() => import('./PopupHost').then((m) => m.PopupHost), { ssr: false });

/**
 * Keeps the popup runtime (dialog, forms, validation) out of the initial bundle: it is fetched
 * and mounted once the page has loaded. Popups never appear before their own trigger delay.
 */
export function DeferredPopupHost() {
  const landing = isLandingPath(usePathname());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (landing) return;
    let timer = 0;
    const start = () => {
      timer = window.setTimeout(() => setReady(true), 1000);
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('load', start);
    };
  }, [landing]);

  return ready && !landing ? <PopupHost /> : null;
}
