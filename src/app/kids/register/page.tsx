import { redirectIfSignedIn } from '@/components/auth/guest.server';
import { KidsAuthShell } from '@/components/kids/auth/KidsAuthShell';
import { KidsRegisterForm } from '@/components/kids/auth/KidsRegisterForm';
import { kidsReturnUrl } from '@/components/kids/auth/returnUrl';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsPageMetadata } from '@/lib/kids/seo';

export const metadata = kidsPageMetadata('/register', kidsMessages.auth.registerTitle);

export default async function KidsRegisterPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const returnUrl = kidsReturnUrl((await searchParams).returnUrl);
  await redirectIfSignedIn(returnUrl);
  return (
    <KidsAuthShell title={kidsMessages.auth.registerTitle} subtitle={kidsMessages.auth.registerSubtitle}>
      <KidsRegisterForm returnUrl={returnUrl} />
    </KidsAuthShell>
  );
}
