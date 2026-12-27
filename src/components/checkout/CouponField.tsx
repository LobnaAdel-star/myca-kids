'use client';

import { useMutation } from '@tanstack/react-query';
import { BadgePercent, Check, X } from 'lucide-react';
import { useState } from 'react';
import { Button, Input, Label } from '@/components/ui';
import { checkCoupon, checkoutErrorMessage, type ID } from '@/lib/api';
import { clientHttp } from '@/lib/api/http';
import { cn } from '@/lib/utils/cn';

export function CouponField({
  courseIds,
  appliedCode,
  appliedDiscount,
  onApply,
  onRemove,
  disabled,
  variant = 'stacked',
}: {
  courseIds: ID[];
  appliedCode: string | null;
  appliedDiscount?: string | null;
  onApply: (code: string) => void;
  onRemove: () => void;
  disabled?: boolean;
  variant?: 'stacked' | 'pill';
}) {
  const [code, setCode] = useState('');

  const check = useMutation({
    mutationFn: (value: string) => checkCoupon(clientHttp, value, courseIds),
    onSuccess: (result) => {
      if (result.isValid) {
        onApply(result.code);
        setCode('');
      }
    },
  });

  if (appliedCode) {
    return (
      <div
        className={cn(
          'flex items-center justify-between gap-3 border border-success/40 bg-success-subtle px-3 py-2 text-sm',
          variant === 'pill' ? 'h-12 rounded-full ps-4' : 'rounded-lg',
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          <Check className="size-4 shrink-0 text-success" aria-hidden />
          <span className="truncate font-semibold">{appliedCode}</span>
          {appliedDiscount && (
            <span className="text-muted-foreground">− {appliedDiscount}</span>
          )}
        </span>
        <Button type="button" variant="ghost" size="sm" onClick={onRemove} disabled={disabled}>
          <X className="size-4" aria-hidden />
          إزالة
        </Button>
      </div>
    );
  }

  const invalid = check.isSuccess && !check.data.isValid;
  const submitDisabled = disabled || check.isPending || !code.trim();

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        const value = code.trim();
        if (value) check.mutate(value);
      }}
    >
      {variant === 'pill' ? (
        <div className="flex h-12 items-center justify-between gap-2 rounded-full border border-border bg-card p-1 pe-4">
          <input
            id="coupon-code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="الصق الكوبون"
            aria-label="كود الخصم"
            autoComplete="off"
            disabled={disabled || check.isPending}
            className="min-w-0 flex-1 bg-transparent px-3 text-xs text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-60"
          />
          <Button
            type="submit"
            size="sm"
            className="h-10 shrink-0 rounded-full px-4 sm:px-8 md:px-5 lg:px-8"
            disabled={submitDisabled}
          >
            {check.isPending ? 'جارٍ التحقّق…' : 'تطبيق الكوبون'}
          </Button>
        </div>
      ) : (
        <>
          <Label htmlFor="coupon-code" className="flex items-center gap-2 text-sm">
            <BadgePercent className="size-4" aria-hidden />
            كود الخصم
          </Label>
          <div className="flex gap-2">
            <Input
              id="coupon-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="أدخل الكود"
              autoComplete="off"
              disabled={disabled || check.isPending}
              className="flex-1"
            />
            <Button type="submit" variant="outline" disabled={submitDisabled}>
              {check.isPending ? 'جارٍ التحقّق…' : 'تطبيق'}
            </Button>
          </div>
        </>
      )}
      {invalid && (
        <p className="text-sm text-danger">
          {check.data.note ?? 'كود الخصم غير صالح لهذه السلّة.'}
        </p>
      )}
      {check.isError && <p className="text-sm text-danger">{checkoutErrorMessage(check.error)}</p>}
    </form>
  );
}
