import { firstValue } from '@/components/auth/returnUrl';
import { KidsAuthShell } from '@/components/kids/auth/KidsAuthShell';
import { KidsResetPasswordForm } from '@/components/kids/auth/KidsResetPasswordForm';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsPageMetadata } from '@/lib/kids/seo';

export const metadata = kidsPageMetadata('/reset-password', kidsMessages.auth.resetTitle);

export default async function KidsResetPasswordPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  return (
    <KidsAuthShell title={kidsMessages.auth.resetTitle} subtitle={kidsMessages.auth.resetSubtitle}>
      <KidsResetPasswordForm token={firstValue(params.token) ?? ''} email={firstValue(params.email) ?? ''} />
    </KidsAuthShell>
  );
}
