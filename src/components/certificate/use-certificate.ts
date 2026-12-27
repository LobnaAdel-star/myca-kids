'use client';

import * as React from 'react';
import { downloadCertificate, isApiError } from '@/lib/api';
import { sessionHttp } from '@/lib/session/sessionHttp';

export interface CertificateErrorCopy {
  title: string;
  body: string;
}

const STATUS_COPY: Record<number, CertificateErrorCopy> = {
  422: {
    title: 'الشهادة غير متاحة بعد',
    body: 'أكمل جميع دروس الدورة أولاً، ثم ستتمكّن من إصدار شهادتك وتنزيلها.',
  },
  403: {
    title: 'الشهادة غير متاحة',
    body: 'لم نعثر على شهادة لهذه الدورة ضمن حسابك. تأكّد من تسجيلك في الدورة أو راجع قائمة شهاداتك.',
  },
  404: {
    title: 'الشهادة غير متاحة',
    body: 'لم نعثر على شهادة لهذه الدورة ضمن حسابك. تأكّد من الرقم أو راجع قائمة شهاداتك.',
  },
  401: {
    title: 'انتهت صلاحية الجلسة',
    body: 'يُرجى تسجيل الدخول مرة أخرى ثم إعادة المحاولة.',
  },
};

const GENERIC_COPY: CertificateErrorCopy = {
  title: 'تعذّر تنزيل الشهادة',
  body: 'حدث خطأ غير متوقع. حدّث الصفحة ثم أعد المحاولة، وإن تكرّر الأمر فأبلغ الدعم الفني.',
};

export function certificateErrorCopy(error: unknown): CertificateErrorCopy {
  if (isApiError(error)) {
    return STATUS_COPY[error.status] ?? { title: GENERIC_COPY.title, body: error.userMessage };
  }
  return GENERIC_COPY;
}

export type CertificateStage = 'idle' | 'loading' | 'ready';

export const STAGE_LABEL: Record<CertificateStage, string> = {
  idle: 'تنزيل الشهادة',
  loading: 'جارٍ تجهيز الشهادة…',
  ready: 'تنزيل الشهادة',
};

export function certificateFileName(code: string): string {
  const safe = code.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return `certificate-${safe || 'download'}.pdf`;
}

export interface UseCertificateOptions {
  courseId: string;
  code?: string;
}

export interface UseCertificate {
  stage: CertificateStage;
  busy: boolean;
  error: CertificateErrorCopy | null;
  download: () => void;
}

export function useCertificate({ courseId, code }: UseCertificateOptions): UseCertificate {
  const [stage, setStage] = React.useState<CertificateStage>('idle');
  const [error, setError] = React.useState<CertificateErrorCopy | null>(null);
  const running = React.useRef(false);

  const download = React.useCallback(() => {
    void (async () => {
      if (running.current) return;
      running.current = true;
      setError(null);
      setStage('loading');

      let objectUrl: string | null = null;
      try {
        const blob = await downloadCertificate(sessionHttp, courseId);
        objectUrl = URL.createObjectURL(blob);

        const anchor = document.createElement('a');
        anchor.href = objectUrl;
        anchor.download = certificateFileName(code ?? courseId);
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();

        setStage('ready');
      } catch (e) {
        setError(certificateErrorCopy(e));
        setStage('idle');
      } finally {
        const created = objectUrl;
        if (created) setTimeout(() => URL.revokeObjectURL(created), 60_000);
        running.current = false;
      }
    })();
  }, [courseId, code]);

  return {
    stage,
    busy: stage === 'loading',
    error,
    download,
  };
}
