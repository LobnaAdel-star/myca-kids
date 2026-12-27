import { redirectIfSignedIn } from '@/components/auth/guest.server';
import { KidsAuthShell } from '@/components/kids/auth/KidsAuthShell';
import { KidsLoginForm } from '@/components/kids/auth/KidsLoginForm';
import { kidsReturnUrl } from '@/components/kids/auth/returnUrl';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsPageMetadata } from '@/lib/kids/seo';

export const metadata = kidsPageMetadata('/login', kidsMessages.auth.loginTitle);

export default async function KidsLoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const returnUrl = kidsReturnUrl((await searchParams).returnUrl);
  await redirectIfSignedIn(returnUrl);
  return (
    <KidsAuthShell title={kidsMessages.auth.loginTitle} subtitle={kidsMessages.auth.loginSubtitle}>
      <KidsLoginForm returnUrl={returnUrl} />
    </KidsAuthShell>
  );
}
