'use client';

import { Check, Link2 } from 'lucide-react';
import * as React from 'react';
import { IconButton } from '@/components/ui';
import type { CertificateFormat } from '@/lib/api';
import { cn } from '@/lib/utils/cn';
import { CertificateDownload } from './CertificateDownload';
import {
  certificateShareTargets,
  certificateShareUrl,
  type CertificateShareTarget,
} from './utils';

function LinkedInMark() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden focusable="false">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05a3.74 3.74 0 0 1 3.37-1.85c3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13Zm1.78 13.02H3.55V9h3.57v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.72v20.55C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.72C24 .77 23.2 0 22.22 0Z" />
    </svg>
  );
}

function XMark() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden focusable="false">
      <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.82l4.71 6.23 5.46-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.11l11.97 15.64Z" />
    </svg>
  );
}

function FacebookMark() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden focusable="false">
      <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.25h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07Z" />
    </svg>
  );
}

function WhatsAppMark() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden focusable="false">
      <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.65-2.05-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.53.15-.18.2-.3.3-.5.1-.2.05-.38-.02-.53-.08-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35ZM12.05 21.8h-.02a9.8 9.8 0 0 1-4.99-1.37l-.36-.21-3.71.97.99-3.62-.23-.37a9.79 9.79 0 0 1-1.5-5.23c0-5.4 4.4-9.8 9.83-9.8a9.74 9.74 0 0 1 6.94 2.88 9.74 9.74 0 0 1 2.87 6.93c0 5.4-4.41 9.82-9.82 9.82ZM20.46 3.5A11.72 11.72 0 0 0 12.05 0C5.55 0 .26 5.29.26 11.78c0 2.08.54 4.1 1.58 5.89L.16 24l6.47-1.7a11.76 11.76 0 0 0 5.42 1.34h.01c6.5 0 11.79-5.29 11.79-11.78 0-3.15-1.23-6.11-3.45-8.34Z" />
    </svg>
  );
}

const MARKS: Record<CertificateShareTarget['id'], () => React.ReactElement> = {
  linkedin: LinkedInMark,
  x: XMark,
  facebook: FacebookMark,
  whatsapp: WhatsAppMark,
};

const BRAND_HOVER: Record<CertificateShareTarget['id'], string> = {
  linkedin: 'hover:text-[#0A66C2]',
  x: 'hover:text-foreground',
  facebook: 'hover:text-[#1877F2]',
  whatsapp: 'hover:text-[#25D366]',
};

export interface CertificateShareBarProps {
  certKey: string;
  imageUrl?: string | null;
  formats?: CertificateFormat[] | null;
  downloadUrl?: string | null;
  courseId?: string | null;
  learnerName?: string | null;
  courseTitle?: string | null;
  issuedAt?: string | null;
  revoked?: boolean;
  className?: string;
}

export function CertificateShareBar({
  certKey,
  imageUrl,
  formats,
  downloadUrl,
  courseId,
  courseTitle,
  issuedAt,
  revoked = false,
  className,
}: CertificateShareBarProps) {
  const [copied, setCopied] = React.useState(false);

  const targets = React.useMemo(
    () => certificateShareTargets({ certKey, courseTitle, issuedAt }),
    [certKey, courseTitle, issuedAt],
  );
  const shareUrl = React.useMemo(() => certificateShareUrl(certKey), [certKey]);

  const copy = React.useCallback(() => {
    void (async () => {
      try {
        await navigator.clipboard.writeText(shareUrl);
      } catch {
        const field = document.createElement('textarea');
        field.value = shareUrl;
        field.setAttribute('readonly', '');
        field.className = 'pointer-events-none fixed -top-full opacity-0';
        document.body.appendChild(field);
        field.select();
        document.execCommand('copy');
        field.remove();
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    })();
  }, [shareUrl]);

  if (revoked) return null;

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      <div className="flex min-w-0 flex-wrap items-center justify-start gap-x-3 gap-y-3 sm:justify-center">
        <CertificateDownload
          certKey={certKey}
          imageUrl={imageUrl}
          formats={formats}
          downloadUrl={downloadUrl}
          courseId={courseId}
        />

        <span className="hidden h-6 w-px bg-border sm:block" aria-hidden />

        <div
          className="flex max-w-full flex-wrap items-center gap-1"
          role="group"
          aria-label="مشاركة رابط التحقق من الشهادة"
        >
          {targets.map((target) => {
            const Mark = MARKS[target.id];
            return (
              <a
                key={target.id}
                href={target.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={target.label}
                title={target.label}
                className={cn(
                  'inline-flex size-10 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                  '[&_svg]:size-[18px]',
                  BRAND_HOVER[target.id],
                )}
              >
                <Mark />
              </a>
            );
          })}

          <IconButton
            variant="outline"
            onClick={copy}
            aria-label={copied ? 'تم نسخ رابط التحقق' : 'نسخ رابط التحقق'}
            title="نسخ رابط التحقق"
            className="size-10 rounded-full"
          >
            {copied ? <Check className="text-secondary" aria-hidden /> : <Link2 aria-hidden />}
          </IconButton>
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {copied ? 'تم نسخ رابط التحقق من الشهادة.' : ''}
      </p>
    </div>
  );
}
