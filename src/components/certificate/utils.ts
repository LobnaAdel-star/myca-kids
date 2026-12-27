import type { CertificateFormat, CertificateStatus } from '@/lib/api';

const CERT_KEY_RE = /^[A-Z0-9]{4}-[0-9A-F]{8}$/;

const LEGACY_CERT_KEY_RE = /^[0-9a-f]{32}$/i;

const LAB_CERT_KEY_RE = /^[A-Z0-9]{10}$/;

const SEPARATORS = /[^A-Za-z0-9-]+/;

export function normalizeCertKey(raw: string): string {
  const compact = raw.trim().replace(/\s+/g, '');
  if (!compact) return '';

  for (const token of compact.split(SEPARATORS)) {
    if (!token) continue;
    if (LEGACY_CERT_KEY_RE.test(token)) return token.toLowerCase();
    if (CERT_KEY_RE.test(token.toUpperCase())) return token.toUpperCase();
    if (LAB_CERT_KEY_RE.test(token.toUpperCase())) return token.toUpperCase();
  }

  return compact.toUpperCase();
}

export function isCertKey(value: string): boolean {
  return CERT_KEY_RE.test(value) || LEGACY_CERT_KEY_RE.test(value) || LAB_CERT_KEY_RE.test(value);
}

export function isLegacyCertKey(value: string): boolean {
  return LEGACY_CERT_KEY_RE.test(value);
}

export function certificateHref(certKey: string): string {
  return `/certificates/${encodeURIComponent(certKey)}`;
}

export function certificateImageHref(certKey: string): string {
  return `/certificates/${encodeURIComponent(certKey)}/image`;
}

export function verifyHref(certKey: string): string {
  return `/verify?uid=${encodeURIComponent(certKey)}`;
}

const SITE_ORIGIN = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.my-communication.com').replace(
  /\/+$/,
  '',
);

export function certificateShareUrl(certKey: string): string {
  return `${SITE_ORIGIN}${certificateHref(certKey)}`;
}

function extensionOf(url: string): string | null {
  try {
    const path = new URL(url, SITE_ORIGIN).pathname;
    const match = /\.([a-z0-9]{2,5})$/i.exec(path);
    return match ? match[1].toLowerCase() : null;
  } catch {
    return null;
  }
}

function safeCode(code: string): string {
  return code.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'download';
}

export function certificateDownloadHref(certKey: string): string {
  return `/certificates/${encodeURIComponent(certKey)}/download`;
}

export interface CertificateDownloadOption {
  format: 'png' | 'pdf';
  label: string;
  fileName: string;
  url: string | null;
}

export interface CertificateDownloadInput {
  certKey: string;
  imageUrl?: string | null;
  formats?: CertificateFormat[] | null;
  downloadUrl?: string | null;
  courseId?: string | null;
}

export function certificateDownloadOptions(
  input: CertificateDownloadInput,
): CertificateDownloadOption[] {
  const { certKey, imageUrl, formats, downloadUrl, courseId } = input;
  const hasImage = !formats || formats.includes('png') || formats.includes('svg');
  const stem = safeCode(certKey);
  const options: CertificateDownloadOption[] = [];

  if (imageUrl && hasImage) {
    const extension = extensionOf(imageUrl) ?? 'png';
    options.push({
      format: 'png',
      label: 'صورة الشهادة (PNG)',
      fileName: `certificate-${stem}.${extension === 'svg' ? 'png' : extension}`,
      url: certificateDownloadHref(certKey),
    });
  }

  if (courseId && downloadUrl) {
    options.push({
      format: 'pdf',
      label: 'ملف الشهادة (PDF)',
      fileName: `certificate-${stem}.pdf`,
      url: null,
    });
  }

  return options;
}

export interface CertificateShareTarget {
  id: 'linkedin' | 'x' | 'facebook' | 'whatsapp';
  label: string;
  href: string;
}

export function certificateShareTargets(options: {
  certKey: string;
  learnerName?: string | null;
  courseTitle?: string | null;
  issuedAt?: string | null;
  organization?: string;
}): CertificateShareTarget[] {
  const { certKey, courseTitle, issuedAt, organization = 'أكاديمية My Communication' } = options;

  const url = certificateShareUrl(certKey);
  const title = courseTitle ? `شهادة إتمام دورة ${courseTitle}` : 'شهادة إتمام';
  const message = `${title} — تحقّق من الشهادة عبر: ${url}`;

  const linkedIn = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: title,
    organizationName: organization,
    certUrl: url,
    certId: certKey,
  });

  const issued = issuedAt ? new Date(issuedAt) : null;
  if (issued && !Number.isNaN(issued.getTime())) {
    linkedIn.set('issueYear', String(issued.getFullYear()));
    linkedIn.set('issueMonth', String(issued.getMonth() + 1));
  }

  return [
    {
      id: 'linkedin',
      label: 'إضافة إلى ملفك في LinkedIn',
      href: `https://www.linkedin.com/profile/add?${linkedIn.toString()}`,
    },
    {
      id: 'x',
      label: 'المشاركة على X',
      href: `https://x.com/intent/post?${new URLSearchParams({ url, text: title }).toString()}`,
    },
    {
      id: 'facebook',
      label: 'المشاركة على فيسبوك',
      href: `https://www.facebook.com/sharer/sharer.php?${new URLSearchParams({ u: url }).toString()}`,
    },
    {
      id: 'whatsapp',
      label: 'المشاركة على واتساب',
      href: `https://wa.me/?${new URLSearchParams({ text: message }).toString()}`,
    },
  ];
}

export function formatCertDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('ar-EG-u-nu-latn', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export const CERT_STATUS_META: Record<
  CertificateStatus,
  { label: string; variant: 'success' | 'danger' }
> = {
  issued: { label: 'صالحة', variant: 'success' },
  revoked: { label: 'ملغاة', variant: 'danger' },
};
