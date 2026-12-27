import { firstValue } from '@/components/auth/returnUrl';
import { kidsReturnUrl } from '@/components/kids/auth/returnUrl';
import { KidsAuthShell } from '@/components/kids/auth/KidsAuthShell';
import { KidsVerifyEmailForm } from '@/components/kids/auth/KidsVerifyEmailForm';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsPageMetadata } from '@/lib/kids/seo';

export const metadata = kidsPageMetadata('/verify-email', kidsMessages.auth.verifyTitle);

export default async function KidsVerifyEmailPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  return (
    <KidsAuthShell title={kidsMessages.auth.verifyTitle} subtitle={kidsMessages.auth.verifySubtitle}>
      <KidsVerifyEmailForm
        initialEmail={firstValue(params.email) ?? ''}
        initialCode={firstValue(params.code) ?? ''}
        returnUrl={kidsReturnUrl(params.returnUrl)}
      />
    </KidsAuthShell>
  );
}
