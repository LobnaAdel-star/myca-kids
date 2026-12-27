'use client';

import { ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui';
import type { CertificateFormat } from '@/lib/api';
import { cn } from '@/lib/utils/cn';
import { CertificateShareBar } from './CertificateShareBar';
import { certificateHref } from './utils';

export interface CertificateActionsProps {
  courseId: string;
  code: string;
  imageUrl?: string | null;
  formats?: CertificateFormat[] | null;
  downloadUrl?: string | null;
  revoked?: boolean;
  className?: string;
}

export function CertificateActions({
  courseId,
  code,
  imageUrl,
  formats,
  downloadUrl,
  revoked = false,
  className,
}: CertificateActionsProps) {
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {code && (
        <CertificateShareBar
          certKey={code}
          imageUrl={imageUrl}
          formats={formats}
          downloadUrl={downloadUrl}
          courseId={courseId}
          revoked={revoked}
        />
      )}

      {code && (
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href={certificateHref(code)}>
              <ShieldCheck aria-hidden />
              صفحة التحقق
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
