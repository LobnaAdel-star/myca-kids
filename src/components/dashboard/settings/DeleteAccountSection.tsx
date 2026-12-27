'use client';

import { Trash2 } from 'lucide-react';
import * as React from 'react';
import { errorId, Field, PasswordInput } from '@/components/auth';
import {
  Alert,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui';
import { deleteAccount, isApiError } from '@/lib/api';
import { clientHttp } from '@/lib/api/http';
import { useSignOut } from '@/lib/session';

export function DeleteAccountSection() {
  const { signOut } = useSignOut();
  const [open, setOpen] = React.useState(false);
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function confirmDelete() {
    if (busy || password.trim() === '') return;
    setBusy(true);
    setError(null);
    try {
      await deleteAccount(clientHttp, { currentPassword: password });
      await signOut({ redirectTo: '/' });
    } catch (e) {
      setBusy(false);
      setError(
        isApiError(e) ? e.userMessage : 'تعذّر حذف الحساب الآن. يرجى المحاولة مرة أخرى.',
      );
    }
  }

  return (
    <section className="flex flex-col gap-3 border-t border-danger/30 pt-6">
      <h2 className="text-lg font-bold text-danger">حذف الحساب</h2>
      <p className="text-sm text-muted-foreground">
        يحذف حسابك نهائياً ويزيل بياناتك الشخصية. لا يمكن التراجع عن هذا الإجراء، ولن تتمكن من
        تسجيل الدخول بعد ذلك.
      </p>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (busy) return;
          setOpen(next);
          if (!next) {
            setPassword('');
            setError(null);
          }
        }}
      >
        <DialogTrigger asChild>
          <Button variant="danger" size="sm" className="self-start">
            <Trash2 className="size-4" aria-hidden />
            حذف حسابي
          </Button>
        </DialogTrigger>
        <DialogContent className="text-start">
          <DialogHeader>
            <DialogTitle>تأكيد حذف الحساب</DialogTitle>
            <DialogDescription>
              سيُحذف حسابك وتُزال بياناتك الشخصية نهائياً. أدخل كلمة المرور للتأكيد.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <Alert variant="danger" title="تعذّر حذف الحساب">
              {error}
            </Alert>
          )}

          <Field id="delete-account-password" label="كلمة المرور الحالية" error={undefined} required>
            <PasswordInput
              id="delete-account-password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={busy}
              aria-describedby={error ? errorId('delete-account-password') : undefined}
            />
          </Field>

          <DialogFooter>
            <Button
              variant="danger"
              onClick={() => void confirmDelete()}
              disabled={busy || password.trim() === ''}
              aria-busy={busy}
            >
              {busy ? 'جارٍ حذف الحساب…' : 'حذف الحساب نهائياً'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
