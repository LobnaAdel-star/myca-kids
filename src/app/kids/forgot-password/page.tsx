import { KidsAuthShell } from '@/components/kids/auth/KidsAuthShell';
import { KidsForgotPasswordForm } from '@/components/kids/auth/KidsForgotPasswordForm';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsPageMetadata } from '@/lib/kids/seo';

export const metadata = kidsPageMetadata('/forgot-password', kidsMessages.auth.forgotTitle);

export default function KidsForgotPasswordPage() {
  return (
    <KidsAuthShell title={kidsMessages.auth.forgotTitle} subtitle={kidsMessages.auth.forgotSubtitle}>
      <KidsForgotPasswordForm />
    </KidsAuthShell>
  );
}
