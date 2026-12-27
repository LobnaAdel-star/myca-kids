'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Form } from '@/components/forms';
import { Button } from '@/components/ui';
import { clientHttp } from '@/lib/api/http';
import { getActivePopups, sendPopupEvent } from '@/lib/api/popups';
import { isExternalHref, safeHref } from '@/lib/cms/links';
import { cn } from '@/lib/utils/cn';
import { sanitizeBasicHtml } from '@/lib/utils/safe-html';
import { canShow, firstEligible, loadState, recordAction, recordView, saveState } from './frequency';
import { popupBlocked } from './journey';
import { journeyStore, usePopupsSuppressed } from './suppression';
import { detectDevice, normalizePath, scrollProgress, triggerDelayMs } from './targeting';
import { isLandingPath } from './isLandingPath';
import type { PopupEventType, PopupPosition, PopupSize, PublicPopup } from './types';

const LOCALE = 'ar';
const TOUCH_EXIT_FALLBACK_SECONDS = 15;

const POSITION_CLASS: Record<PopupPosition, string> = {
  center: 'left-1/2 top-1/2 w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-3xl p-8',
  bottom_right: 'bottom-4 right-4 w-[calc(100%-2rem)] rounded-2xl sm:w-full',
  bottom_left: 'bottom-4 left-4 w-[calc(100%-2rem)] rounded-2xl sm:w-full',
  top_bar: 'inset-x-0 top-0 w-full rounded-none',
  fullscreen: 'inset-0 h-full w-full rounded-none',
};

const SIZE_CLASS: Record<PopupSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
};

function dialogClass(position: PopupPosition, size: PopupSize): string {
  return cn(
    'fixed z-[60] flex max-h-[90vh] flex-col gap-4 overflow-y-auto border border-white/40 bg-card/80 p-6 shadow-2xl backdrop-blur-xl backdrop-saturate-150 focus:outline-none dark:border-white/10',
    POSITION_CLASS[position],
    position === 'top_bar' || position === 'fullscreen' ? 'max-h-none' : SIZE_CLASS[size],
  );
}

function track(popupId: number, type: PopupEventType, path: string): void {
  void sendPopupEvent(clientHttp, popupId, type, path).catch(() => undefined);
}

export function PopupHost() {
  const pathname = usePathname();
  const suppressed = usePopupsSuppressed();
  const [popup, setPopup] = useState<PublicPopup | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const pathRef = useRef('/');

  const record = useCallback((target: PublicPopup, type: PopupEventType) => {
    saveState(target, recordAction(target.frequency, loadState(target), type));
    track(target.id, type, pathRef.current);
  }, []);

  const show = useCallback((target: PublicPopup) => {
    const now = Date.now();
    const state = loadState(target);
    if (!canShow(target.frequency, state, now)) return;
    saveState(target, recordView(target.frequency, state, now));
    track(target.id, 'impression', pathRef.current);
    returnFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setPopup(target);
  }, []);

  useEffect(() => {
    if (suppressed) return;
    const path = normalizePath(pathname);
    if (isLandingPath(path)) return;
    if (popupBlocked(journeyStore(), path)) return;
    pathRef.current = path;

    let cancelled = false;
    const cleanups: Array<() => void> = [];

    void getActivePopups(clientHttp, {
      path,
      device: detectDevice(window.innerWidth),
      locale: LOCALE,
    })
      .then((list) => {
        if (cancelled) return;
        const candidate = firstEligible(list, Date.now());
        if (!candidate) return;

        const { trigger, delaySeconds, scrollPercent } = candidate.display;
        const fire = () => {
          if (!cancelled) show(candidate);
        };

        if (trigger === 'on_load' || trigger === 'delay') {
          const timer = window.setTimeout(fire, triggerDelayMs(trigger, delaySeconds));
          cleanups.push(() => window.clearTimeout(timer));
        } else if (trigger === 'scroll') {
          const onScroll = () => {
            const root = document.documentElement;
            if (scrollProgress(window.scrollY, root.scrollHeight, window.innerHeight) >= scrollPercent) {
              window.removeEventListener('scroll', onScroll);
              fire();
            }
          };
          window.addEventListener('scroll', onScroll, { passive: true });
          cleanups.push(() => window.removeEventListener('scroll', onScroll));
          onScroll();
        } else if (window.matchMedia('(hover: hover)').matches) {
          const onLeave = (event: MouseEvent) => {
            if (event.clientY > 0 || event.relatedTarget) return;
            document.removeEventListener('mouseout', onLeave);
            fire();
          };
          document.addEventListener('mouseout', onLeave);
          cleanups.push(() => document.removeEventListener('mouseout', onLeave));
        } else {
          const timer = window.setTimeout(fire, Math.max(delaySeconds, TOUCH_EXIT_FALLBACK_SECONDS) * 1000);
          cleanups.push(() => window.clearTimeout(timer));
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      cleanups.forEach((cleanup) => cleanup());
      setPopup(null);
    };
  }, [pathname, show, suppressed]);

  if (!popup) return null;

  const close = () => {
    record(popup, 'dismiss');
    setPopup(null);
  };

  const { display } = popup;
  const modal = display.overlay;
  const html = sanitizeBasicHtml(popup.html);
  const ctaHref = popup.cta ? safeHref(popup.cta.url) : null;
  const labelled = popup.title !== null;
  const centered = display.position === 'center';

  return (
    <DialogPrimitive.Root
      open
      modal={modal}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <DialogPrimitive.Portal>
        {modal && (
          <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-[var(--overlay)] backdrop-blur-md data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        )}
        <DialogPrimitive.Content
          dir="rtl"
          aria-describedby={undefined}
          aria-label={labelled ? undefined : 'إعلان'}
          className={dialogClass(display.position, display.size)}
          onPointerDownOutside={(event) => {
            if (!modal || !display.closeOnOverlay) event.preventDefault();
          }}
          onInteractOutside={(event) => {
            if (!modal || !display.closeOnOverlay) event.preventDefault();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocus.current?.focus();
          }}
        >
          <DialogPrimitive.Close
            className="absolute end-4 top-4 rounded-md p-1 text-muted-foreground transition-opacity hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="إغلاق"
          >
            <X className="size-5" aria-hidden />
          </DialogPrimitive.Close>

          {popup.imageUrl && (
            <div className="relative aspect-video w-full overflow-hidden rounded-xl">
              <Image src={popup.imageUrl} alt="" fill sizes="(min-width: 768px) 640px, 100vw" className="object-cover" />
            </div>
          )}

          {labelled ? (
            <DialogPrimitive.Title
              className={cn(
                'text-xl font-bold leading-snug text-section-title',
                centered ? 'px-8 text-center text-2xl' : 'pe-8',
              )}
            >
              {popup.title}
            </DialogPrimitive.Title>
          ) : (
            <DialogPrimitive.Title className="sr-only">إعلان</DialogPrimitive.Title>
          )}

          {html && (
            <div
              className={cn(
                'text-base leading-relaxed [&_a]:text-primary [&_a]:underline [&_img]:h-auto [&_img]:max-w-full [&_ol]:list-decimal [&_ol]:ps-6 [&_ul]:list-disc [&_ul]:ps-6',
                popup.contentType === 'form' ? 'text-muted-foreground' : 'text-foreground',
                centered && 'text-center',
              )}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          )}

          {popup.contentType === 'form' && popup.form && (
            <Form
              formId={popup.form.id}
              displayMode={popup.form.displayMode}
              onSubmitted={() => record(popup, 'submit')}
            />
          )}

          {popup.cta && ctaHref && popup.cta.label && (
            <Button asChild size="lg" onClick={() => record(popup, 'cta_click')}>
              <a
                href={ctaHref}
                {...(isExternalHref(ctaHref) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                {popup.cta.label}
              </a>
            </Button>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
