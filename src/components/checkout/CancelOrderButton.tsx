'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Spinner,
} from '@/components/ui';
import { cancelOrder, isApiError, type ID } from '@/lib/api';
import { clientHttp } from '@/lib/api/http';

export function CancelOrderButton({ orderId }: { orderId: ID }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const cancelMutation = useMutation({
    mutationFn: () => cancelOrder(clientHttp, orderId),
  });

  function closeDialog() {
    if (cancelMutation.isPending) return;
    const shouldRefresh = cancelMutation.isSuccess;
    setOpen(false);
    if (shouldRefresh) router.refresh();
  }

  function openDialog() {
    cancelMutation.reset();
    setOpen(true);
  }

  return (
    <>
      <Button variant="outline" onClick={openDialog}>
        ألغِ الطلب
      </Button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (cancelMutation.isPending) return;
          if (!next) {
            closeDialog();
            return;
          }
          setOpen(true);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {cancelMutation.isSuccess ? 'تم إلغاء الطلب' : `إلغاء الطلب رقم ${orderId}؟`}
            </DialogTitle>
            <DialogDescription>
              {cancelMutation.isSuccess
                ? 'لن يظهر هذا الطلب كطلب قابل لمتابعة الدفع، ويمكنك طلب دوراته من جديد في أي وقت.'
                : 'سيُلغى الطلب ولن تتمكّن من إتمام الدفع عليه. يمكنك طلب الدورة من جديد في أي وقت.'}
            </DialogDescription>
          </DialogHeader>

          {cancelMutation.isSuccess && (
            <Alert variant="success" title="أُلغي الطلب بنجاح">
              أُغلقت محاولات الدفع المفتوحة، وسيتم تحديث الحالة بعد إغلاق هذه الرسالة.
            </Alert>
          )}

          {cancelMutation.isError && (
            <Alert variant="danger" title="تعذّر إلغاء الطلب">
              {cancelErrorMessage(cancelMutation.error)}
            </Alert>
          )}

          <DialogFooter>
            {cancelMutation.isSuccess ? (
              <Button onClick={closeDialog}>حسنًا</Button>
            ) : (
              <>
                <Button
                  variant="ghost"
                  onClick={closeDialog}
                  disabled={cancelMutation.isPending}
                >
                  أبقِ الطلب
                </Button>
                <Button
                  variant="danger"
                  onClick={() => cancelMutation.mutate()}
                  disabled={cancelMutation.isPending}
                >
                  {cancelMutation.isPending && <Spinner size="sm" className="text-current" />}
                  <span>{cancelMutation.isPending ? 'جارٍ إلغاء الطلب…' : 'ألغِ الطلب'}</span>
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function cancelErrorMessage(error: unknown): string {
  if (!isApiError(error)) {
    return 'تعذّر الاتصال بالخادم لإلغاء الطلب. تحقّق من اتصالك ثم أعِد المحاولة.';
  }

  if (error.code === 'order_not_cancellable') {
    return 'لم يعد هذا الطلب قابلاً للإلغاء. ربما اكتمل الدفع أو تغيّرت حالته؛ أغلق الرسالة وحدّث الصفحة.';
  }
  if (error.status === 401) return 'انتهت جلستك. سجّل الدخول ثم أعِد المحاولة.';
  if (error.status === 404) return 'تعذّر العثور على هذا الطلب في حسابك.';
  if (error.status === 429) return 'محاولات كثيرة خلال وقت قصير. انتظر قليلاً ثم أعِد المحاولة.';
  if (error.status >= 500) return 'خدمة إلغاء الطلبات غير متاحة الآن. أعِد المحاولة بعد قليل.';

  return 'تعذّر إلغاء الطلب الآن. حدّث الصفحة وتحقّق من حالته قبل إعادة المحاولة.';
}
