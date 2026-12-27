'use client';

import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui';
import { useSignOut } from '@/lib/session';

export function LogoutButton() {
  const { signOut, isSigningOut } = useSignOut();

  return (
    <Button variant="outline" onClick={() => void signOut()} disabled={isSigningOut}>
      <LogOut className="size-4" aria-hidden />
      {isSigningOut ? 'جارٍ تسجيل الخروج…' : 'تسجيل الخروج'}
    </Button>
  );
}
