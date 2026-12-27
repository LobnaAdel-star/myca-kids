'use client';

import * as React from 'react';
import { Alert, Button, Label, Rating, Spinner, Textarea } from '@/components/ui';
import type { Review } from '@/lib/api';
import { isApiError } from '@/lib/api';

export interface ReviewFormProps {
  initial?: Review | null;
  onSubmit: (input: { rating: number; body?: string }) => Promise<unknown>;
  onCancel?: () => void;
  title?: string;
  kind?: 'course' | 'booklet';
}

const MAX_BODY = 5000;

const COPY = {
  course: {
    forbidden: 'يجب أن تكون مشتركًا في الدورة لتتمكّن من تقييمها.',
    bodyLabel: 'رأيك في الدورة (اختياري)',
  },
  booklet: {
    forbidden: 'يجب أن تحصل على الكتيب لتتمكّن من تقييمه.',
    bodyLabel: 'رأيك في الكتيب (اختياري)',
  },
} as const;

function errorMessage(error: unknown, forbidden: string): string {
  if (isApiError(error)) {
    if (error.status === 403) return forbidden;
    if (error.status === 401) return 'انتهت جلستك. سجّل الدخول مرة أخرى ثم أعد المحاولة.';
    if (error.status === 422) return error.userMessage || 'تحقّق من التقييم والنص ثم أعد المحاولة.';
    return error.userMessage || 'تعذّر حفظ التقييم. حاول مرة أخرى.';
  }
  return 'تعذّر حفظ التقييم. حاول مرة أخرى.';
}

export function ReviewForm({ initial, onSubmit, onCancel, title, kind = 'course' }: ReviewFormProps) {
  const copy = COPY[kind];
  const [rating, setRating] = React.useState(initial?.rating ?? 0);
  const [body, setBody] = React.useState(initial?.body ?? '');
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const bodyId = React.useId();
  const ratingErrorId = React.useId();

  const missingRating = rating < 1;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (missingRating) {
      setError('اختر عدد النجوم أولًا.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSubmit({ rating, body: body.trim() || undefined });
    } catch (e) {
      setError(errorMessage(e, copy.forbidden));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-surface-2/30 p-6 text-start"
      noValidate
    >
      {title && <h3 className="text-lg font-bold text-section-title">{title}</h3>}

      <div className="flex flex-col gap-2">
        <Label>تقييمك</Label>
        <Rating
          value={rating}
          onChange={setRating}
          size="lg"
          label="اختر تقييمك من 1 إلى 5"
          className="self-start"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={bodyId}>{copy.bodyLabel}</Label>
        <Textarea
          id={bodyId}
          value={body}
          onChange={(e) => setBody(e.target.value.slice(0, MAX_BODY))}
          rows={4}
          maxLength={MAX_BODY}
          placeholder="ما الذي أعجبك؟ وما الذي يمكن تحسينه؟"
          aria-describedby={error ? ratingErrorId : undefined}
        />
        <span className="text-xs text-muted-foreground">
          {body.length} / {MAX_BODY}
        </span>
      </div>

      {error && (
        <Alert id={ratingErrorId} variant="danger" role="alert">
          {error}
        </Alert>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={saving || missingRating}>
          {saving && <Spinner className="size-4" />}
          {initial ? 'حفظ التعديل' : 'إرسال التقييم'}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>
            إلغاء
          </Button>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        تُنشر التقييمات بعد مراجعتها. يمكنك تعديل تقييمك أو حذفه في أي وقت.
      </p>
    </form>
  );
}
