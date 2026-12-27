'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, RotateCw } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type ComponentType, type SVGProps } from 'react';
import { CertificateActions } from '@/components/certificate/CertificateActions';
import { CertificatePreview } from '@/components/certificate/CertificatePreview';
import { certificateErrorCopy } from '@/components/certificate/use-certificate';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui';
import { sessionHttp } from '@/lib/session/sessionHttp';
import { getCourseCertificate } from '@/lib/api';
import { qk } from '@/lib/api/queries';
import { usePlayerContext } from './context';

export function CertificatePopup({
  courseTitle,
  open,
  onOpenChange,
}: {
  courseTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { courseId } = usePlayerContext();
  const queryClient = useQueryClient();

  const certificateQuery = useQuery({
    queryKey: qk.courses.certificate(String(courseId)),
    queryFn: () => getCourseCertificate(sessionHttp, String(courseId)),
    enabled: open,
    retry: false,
    staleTime: 30_000,
    refetchOnMount: 'always',
  });

  const issuedCertificateId = certificateQuery.data?.certificate?.id ?? null;
  useEffect(() => {
    if (!issuedCertificateId) return;
    void queryClient.invalidateQueries({ queryKey: qk.certificates.mine });
  }, [issuedCertificateId, queryClient]);

  const result = certificateQuery.data ?? null;
  const certificate = result?.certificate ?? null;
  const revoked = certificate?.status === 'revoked';
  const errorCopy = certificateQuery.error ? certificateErrorCopy(certificateQuery.error) : null;

  const [shareUrl] = useState(() =>
    typeof window !== 'undefined' ? window.location.origin : '',
  );
  const shareText = `لقد أتممت "${courseTitle}"! 🎓`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md text-center">
        <div className="flex flex-col items-center gap-1">
          <DialogTitle className="text-2xl font-bold text-brand-700">
            مبروك التخرّج!
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            👏 ألف مبروك يا بطل/بطلة! لقد أتممت &quot;{courseTitle}&quot; بنجاح.
          </DialogDescription>
        </div>

        <div className="my-1 text-6xl" aria-hidden>
          🏆
        </div>

        <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 text-sm">
          {certificateQuery.isPending ? (
            <p className="flex items-center justify-center gap-2 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              جارٍ التحقق من نتيجتك…
            </p>
          ) : errorCopy ? (
            <>
              <p className="font-semibold text-foreground">{errorCopy.title}</p>
              <p className="text-muted-foreground">{errorCopy.body}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void certificateQuery.refetch()}
                disabled={certificateQuery.isFetching}
                className="self-center"
              >
                <RotateCw aria-hidden />
                إعادة المحاولة
              </Button>
            </>
          ) : certificate ? (
            <>
              {certificate.imageUrl && certificate.shareableCode && (
                <CertificatePreview
                  code={certificate.shareableCode}
                  alt={`شهادة إتمام دورة ${courseTitle}`}
                  className="aspect-[1.414/1] w-full rounded-lg border border-border"
                  sizes="(min-width: 640px) 420px, calc(100vw - 4rem)"
                />
              )}
              <p className="text-muted-foreground">
                {revoked
                  ? 'تم إلغاء هذه الشهادة، ولا يمكن تنزيلها.'
                  : '🎓 اضغط على الزر أدناه لتنزيل شهادتك.'}
              </p>
              <CertificateActions
                courseId={certificate.courseId}
                code={certificate.shareableCode}
                imageUrl={certificate.imageUrl}
                formats={certificate.formats}
                downloadUrl={certificate.downloadUrl}
                revoked={revoked}
                className="items-center"
              />
            </>
          ) : result?.requiresName ? (
            <p className="text-muted-foreground">
              أضف اسمك الكامل في{' '}
              <Link
                href="/profile/settings"
                className="font-semibold text-primary underline underline-offset-4"
              >
                إعدادات الملف الشخصي
              </Link>{' '}
              لإصدار شهادتك، ثم عد إلى هنا لعرضها
            </p>
          ) : (
            <>
              <p className="font-semibold text-foreground">الشهادة غير متاحة بعد</p>
              <p className="text-muted-foreground">
                أكمل جميع دروس الدورة أولاً، ثم ستتمكّن من إصدار شهادتك وتنزيلها.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void certificateQuery.refetch()}
                disabled={certificateQuery.isFetching}
                className="self-center"
              >
                <RotateCw aria-hidden />
                إعادة المحاولة
              </Button>
            </>
          )}
        </div>

        <Link
          href="/profile/certificates"
          className="inline-flex h-12 w-full items-center justify-center rounded-full bg-brand-500 px-6 text-base font-medium text-white transition-colors hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          كل شهاداتي
        </Link>

        <div className="flex flex-col items-center gap-3">
          <p className="text-sm text-muted-foreground">
            شارك إنجازك مع أصحابك على السوشيال ميديا!
          </p>
          <div className="flex items-center gap-3">
            <SocialLink
              label="المشاركة على إنستغرام"
              href="https://www.instagram.com/"
              icon={InstagramIcon}
            />
            <SocialLink
              label="المشاركة على إكس"
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`}
              icon={TwitterIcon}
            />
            <SocialLink
              label="المشاركة على لينكدإن"
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
              icon={LinkedinIcon}
            />
            <SocialLink
              label="المشاركة على فيسبوك"
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
              icon={FacebookIcon}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type BrandIcon = ComponentType<SVGProps<SVGSVGElement>>;

const InstagramIcon: BrandIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} {...props}>
    <rect x="2" y="2" width="20" height="20" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);

const TwitterIcon: BrandIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M17.5 3h3l-6.6 7.5L22 21h-6l-4.3-5.6L6.8 21H3.7l7-8L2.4 3h6.1l3.9 5.1L17.5 3Zm-1.1 16h1.7L7.6 4.8H5.8L16.4 19Z" />
  </svg>
);

const LinkedinIcon: BrandIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M6.94 5A1.94 1.94 0 1 1 3 5a1.94 1.94 0 0 1 3.94 0ZM3.3 8.5h3.3V21H3.3V8.5Zm5.4 0h3.16v1.7h.05c.44-.83 1.5-1.7 3.1-1.7 3.3 0 3.9 2.17 3.9 5V21h-3.3v-4.9c0-1.17 0-2.67-1.63-2.67-1.63 0-1.88 1.27-1.88 2.58V21H8.7V8.5Z" />
  </svg>
);

const FacebookIcon: BrandIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M14 9h3V6h-3c-2.2 0-3.5 1.3-3.5 3.5V11H8v3h2.5v7h3v-7H16l.5-3h-3V9.5c0-.4.2-.5.6-.5Z" />
  </svg>
);

function SocialLink({
  label,
  href,
  icon: Icon,
}: {
  label: string;
  href: string;
  icon: BrandIcon;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className="flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-brand-500 hover:text-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <Icon className="size-4" aria-hidden />
    </a>
  );
}
