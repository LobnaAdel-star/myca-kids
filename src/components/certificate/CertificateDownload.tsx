'use client';

import { ChevronDown, Download, FileText, Image as ImageIcon } from 'lucide-react';
import * as React from 'react';
import {
  Alert,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Spinner,
} from '@/components/ui';
import type { CertificateFormat } from '@/lib/api';
import { cn } from '@/lib/utils/cn';
import { useCertificate } from './use-certificate';
import { certificateDownloadOptions, type CertificateDownloadOption } from './utils';

const FORMAT_ICON: Record<CertificateDownloadOption['format'], typeof Download> = {
  png: ImageIcon,
  pdf: FileText,
};

export interface CertificateDownloadProps {
  certKey: string;
  imageUrl?: string | null;
  formats?: CertificateFormat[] | null;
  downloadUrl?: string | null;
  courseId?: string | null;
  revoked?: boolean;
  className?: string;
  size?: 'sm' | 'md';
}

export function CertificateDownload({
  certKey,
  imageUrl,
  formats,
  downloadUrl,
  courseId,
  revoked = false,
  className,
  size = 'sm',
}: CertificateDownloadProps) {
  const options = React.useMemo(
    () => certificateDownloadOptions({ certKey, imageUrl, formats, downloadUrl, courseId }),
    [certKey, imageUrl, formats, downloadUrl, courseId],
  );

  const pdf = useCertificate({ courseId: courseId ?? '', code: certKey });

  if (revoked) return null;

  const busy = pdf.busy;

  if (options.length === 0) {
    return (
      <p className={cn('text-sm leading-6 text-muted-foreground', className)}>
        لا يتوفّر ملف قابل للتنزيل لهذه الشهادة حالياً. يمكنك مشاركة رابط التحقق منها، وسنضيف
        النسخة القابلة للتنزيل فور توفّرها.
      </p>
    );
  }

  const single = options.length === 1 ? options[0] : null;

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {single ? (
        single.url ? (
          <Button asChild size={size} variant="primary" className="self-start">
            <a href={single.url} download={single.fileName}>
              <Download aria-hidden />
              {`تنزيل ${single.label}`}
            </a>
          </Button>
        ) : (
          <Button
            size={size}
            variant="primary"
            onClick={() => pdf.download()}
            disabled={busy}
            className="self-start"
          >
            {busy ? <Spinner size="sm" /> : <Download aria-hidden />}
            {`تنزيل ${single.label}`}
          </Button>
        )
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size={size} variant="primary" disabled={busy} className="self-start">
              {busy ? <Spinner size="sm" /> : <Download aria-hidden />}
              تنزيل الشهادة
              <ChevronDown aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-56">
            {options.map((option) => {
              const Icon = FORMAT_ICON[option.format];

              if (option.url) {
                return (
                  <DropdownMenuItem key={option.format} asChild>
                    <a href={option.url} download={option.fileName}>
                      <Icon aria-hidden />
                      <span className="text-start">{option.label}</span>
                    </a>
                  </DropdownMenuItem>
                );
              }

              return (
                <DropdownMenuItem key={option.format} onSelect={() => pdf.download()}>
                  <Icon aria-hidden />
                  <span className="text-start">{option.label}</span>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {busy && (
        <p className="text-xs text-muted-foreground" role="status" aria-live="polite">
          يجري تجهيز ملف الشهادة. قد يستغرق ذلك بضع ثوانٍ.
        </p>
      )}

      {pdf.error && (
        <Alert variant="danger" title={pdf.error.title}>
          {pdf.error.body}
        </Alert>
      )}
    </div>
  );
}
