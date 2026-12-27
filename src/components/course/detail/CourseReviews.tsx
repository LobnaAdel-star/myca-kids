'use client';

import { Lock, MessageSquareOff, PencilLine, Star, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as React from 'react';
import { Alert, Button, EmptyState, Pagination, Skeleton, Spinner } from '@/components/ui';
import { useCourseReviews, useDeleteReview, useSubmitReview } from '@/lib/api/queries';
import { useMe } from '@/lib/session/useMe';
import { isApiError } from '@/lib/api';
import type { Review } from '@/lib/api';
import { ReviewForm } from './ReviewForm';
import { ReviewListItem } from './ReviewListItem';
import { ReviewSummaryPanel } from './ReviewSummaryPanel';
import { ACADEMY_COURSE_DETAIL_LABELS, type CourseDetailLabels } from './labels';
import { SECTION_HEADING_CLASS } from './utils';

export interface CourseReviewsProps {
  courseRef: string;
  isEnrolled: boolean;
  kind?: 'course' | 'booklet';
  labels?: CourseDetailLabels;
}

const PER_PAGE = 10;

function GateNotice({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border bg-surface-2/30 p-6 text-start">
      <div className="flex items-center gap-2 font-bold text-section-title">
        {icon}
        <span>{title}</span>
      </div>
      {children}
    </div>
  );
}

export function CourseReviews({
  courseRef,
  isEnrolled,
  kind = 'course',
  labels = ACADEMY_COURSE_DETAIL_LABELS,
}: CourseReviewsProps) {
  const copy = labels.reviews;
  const kindCopy = copy.kinds[kind];
  const pathname = usePathname();
  const [page, setPage] = React.useState(1);
  const [editing, setEditing] = React.useState(false);

  const { data: me, isPending: mePending } = useMe();
  const { data, isPending, isError, error, isPlaceholderData } = useCourseReviews(courseRef, page);
  const submit = useSubmitReview(courseRef);
  const remove = useDeleteReview(courseRef);

  const myReview: Review | null = React.useMemo(() => {
    if (data?.myReview) return data.myReview;
    if (!data || !me) return null;
    return data.data.find((r) => r.authorId !== null && r.authorId === me.id) ?? null;
  }, [data, me]);

  const canWrite = (data?.canReview ?? isEnrolled) === true;

  const pageCount = React.useMemo(() => {
    if (!data) return 1;
    if (data.total !== null) return Math.max(1, Math.ceil(data.total / PER_PAGE));
    return page + (data.hasMore ? 1 : 0);
  }, [data, page]);

  function handlePageChange(next: number) {
    setPage(next);
    if (typeof window !== 'undefined') {
      document.getElementById('course-reviews')?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  let gate: React.ReactNode = null;

  if (mePending || isPending) {
    gate = <Skeleton className="h-40 w-full rounded-2xl" />;
  } else if (!me) {
    gate = (
      <GateNotice icon={<Lock className="size-5" aria-hidden />} title={kindCopy.signInTitle}>
        <p className="text-muted-foreground">{kindCopy.signInBody}</p>
        <Button asChild variant="outline" size="sm">
          <Link href={`/login?returnUrl=${encodeURIComponent(pathname)}`}>{copy.signIn}</Link>
        </Button>
      </GateNotice>
    );
  } else if (myReview && !editing) {
    gate = (
      <div className="rounded-2xl border border-border/70 bg-surface-2/30 px-6 py-2">
        <ul className="flex flex-col">
          <ReviewListItem
            review={myReview}
            isMine
            pending={submit.isPending || remove.isPending}
            actions={
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditing(true)}
                  disabled={remove.isPending}
                >
                  <PencilLine aria-hidden />
                  {copy.edit}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-danger"
                  onClick={() => remove.mutate()}
                  disabled={remove.isPending}
                >
                  {remove.isPending ? <Spinner size="sm" /> : <Trash2 aria-hidden />}
                  {copy.remove}
                </Button>
              </>
            }
          />
        </ul>
        {remove.isError && (
          <Alert variant="danger" role="alert" className="mb-4">
            {copy.deleteFailed}
          </Alert>
        )}
      </div>
    );
  } else if (canWrite) {
    gate = (
      <ReviewForm
        initial={editing ? myReview : null}
        title={editing ? copy.editingTitle : kindCopy.formTitle}
        kind={kind}
        onCancel={editing ? () => setEditing(false) : undefined}
        onSubmit={async (input) => {
          await submit.mutateAsync(input);
          setEditing(false);
        }}
      />
    );
  } else {
    gate = (
      <GateNotice icon={<Star className="size-5" aria-hidden />} title={kindCopy.gateTitle}>
        <p className="text-muted-foreground">{data?.cannotReviewReason ?? kindCopy.gateBody}</p>
      </GateNotice>
    );
  }

  const pinnedId = myReview && !editing ? myReview.id : null;
  const listReviews = data ? data.data.filter((r) => r.id !== pinnedId) : [];

  let list: React.ReactNode;

  if (isPending) {
    list = (
      <div className="flex flex-col gap-4">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-28 w-full rounded-xl" />
        ))}
      </div>
    );
  } else if (isError) {
    list = (
      <Alert variant="danger" title={copy.loadFailedTitle} role="alert">
        {isApiError(error) ? error.userMessage : copy.loadFailedFallback}
      </Alert>
    );
  } else if (data.data.length === 0) {
    list = (
      <EmptyState
        icon={<MessageSquareOff className="size-8" aria-hidden />}
        title={copy.emptyTitle}
        description={kindCopy.emptyDescription}
      />
    );
  } else {
    list = (
      <>
        {listReviews.length === 0 ? (
          <p className="text-muted-foreground">{copy.noOtherReviews}</p>
        ) : (
          <ul
            className={
              isPlaceholderData ? 'flex flex-col opacity-60 transition-opacity' : 'flex flex-col'
            }
            aria-busy={isPlaceholderData || undefined}
          >
            {listReviews.map((review) => (
              <ReviewListItem
                key={review.id}
                review={review}
                isMine={Boolean(me && review.authorId !== null && review.authorId === me.id)}
              />
            ))}
          </ul>
        )}
        <Pagination
          page={page}
          pageCount={pageCount}
          onPageChange={handlePageChange}
          className="justify-center"
        />
      </>
    );
  }

  return (
    <section id="course-reviews" className="flex scroll-mt-24 flex-col gap-8 py-6">
      <h2 className={SECTION_HEADING_CLASS}>{kindCopy.heading}</h2>

      {data && <ReviewSummaryPanel summary={data.summary} />}

      {gate}

      {list}
    </section>
  );
}
