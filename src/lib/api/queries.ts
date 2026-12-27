'use client';

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { sessionHttp } from '@/lib/session/sessionHttp';
import { meQueryKey } from '@/lib/session/useMe';
import {
  completeItem,
  createReview,
  deleteNotification,
  deleteReview,
  downloadCertificate,
  
  getCourse,
  getCourseCertificate,
  getCourseReviews,
  getCourses,
  getMyCertificates,
  getMyCoursesPage,
  getMyOrders,
  getMyQuizResults,
  getNotifications,
  getNotificationSettings,
  getQuiz,
  getQuizResults,
  getUnreadNotificationCount,
  getWishlist,
  markAllNotificationsRead,
  markNotificationRead,
  reportProgress,
  saveQuizProgress,
  setWishlisted,
  submitQuiz,
  updateMe,
  updateNotificationSettings,
  type CourseListQuery,
  type MyCoursesStatus,
} from './api';
import type {
  Certificate,
  CertificateEligibility,
  Course,
  CourseReviewsPage,
  CourseSummary,
  Enrollment,
  ID,
  Me,
  Notification,
  NotificationSettings,
  Order,
  Page,
  Quiz,
  QuizResult,
  Review,
  ReviewSummary,
  SavedAnswer,
  UpdateProfileInput,
} from './types';

const CATALOG_STALE = 10 * 60 * 1000;
const DETAIL_STALE = 60 * 60 * 1000;
const ACCOUNT_STALE = 60 * 1000;
const BADGE_STALE = 30 * 1000;

export const qk = {
  courses: {
    all: ['courses'] as const,
    list: (query: CourseListQuery) => ['courses', 'list', query] as const,
    detail: (ref: string) => ['courses', 'detail', ref] as const,
    reviews: (ref: string, page: number) => ['courses', 'reviews', ref, page] as const,
    certificate: (ref: string) => ['courses', 'certificate', ref] as const,
  },
  myCourses: {
    all: ['my-courses'] as const,
    list: (status?: MyCoursesStatus, q?: string) => ['my-courses', 'list', status ?? null, q ?? null] as const,
  },
  quizzes: {
    all: ['quizzes'] as const,
    detail: (lessonId: string) => ['quizzes', 'detail', lessonId] as const,
    results: (lessonId: string) => ['quizzes', 'results', lessonId] as const,
    mine: (page: number) => ['quizzes', 'mine', page] as const,
  },
  certificates: {
    all: ['certificates'] as const,
    mine: ['certificates', 'mine'] as const,
  },
  notifications: {
    all: ['notifications'] as const,
    list: (page: number, unreadOnly: boolean) => ['notifications', 'list', page, unreadOnly] as const,
    unreadCount: ['notifications', 'unread-count'] as const,
    settings: ['notifications', 'settings'] as const,
  },
  orders: {
    all: ['orders'] as const,
    list: (page: number, status?: string) => ['orders', 'list', page, status ?? null] as const,
  },
  wishlist: ['wishlist'] as const,
  me: meQueryKey,
} as const;

export function useCourses(query: CourseListQuery = {}): UseQueryResult<Page<CourseSummary>> {
  return useQuery({
    queryKey: qk.courses.list(query),
    queryFn: () => getCourses(sessionHttp, query),
    staleTime: CATALOG_STALE,
    placeholderData: (previous) => previous,
  });
}

export function useCourse(ref: string | null): UseQueryResult<Course> {
  return useQuery({
    queryKey: qk.courses.detail(ref ?? ''),
    queryFn: () => getCourse(sessionHttp, ref as string),
    enabled: Boolean(ref),
    staleTime: DETAIL_STALE,
  });
}

export function useCourseReviews(
  ref: string | null,
  page = 1,
): UseQueryResult<CourseReviewsPage> {
  return useQuery({
    queryKey: qk.courses.reviews(ref ?? '', page),
    queryFn: () => getCourseReviews(sessionHttp, ref as string, { cursor: String(page) }),
    enabled: Boolean(ref),
    staleTime: CATALOG_STALE,
    placeholderData: (previous) => previous,
  });
}

export function useMyCourses(
  status?: MyCoursesStatus,
  q?: string,
): UseQueryResult<Page<Enrollment>> {
  return useQuery({
    queryKey: qk.myCourses.list(status, q),
    queryFn: () => getMyCoursesPage(sessionHttp, { status, q, limit: 100 }),
    staleTime: ACCOUNT_STALE,
    placeholderData: (previous) => previous,
  });
}

export function useCompleteLesson(courseRef: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ lessonId, isCompleted }: { lessonId: ID; isCompleted?: boolean }) =>
      completeItem(sessionHttp, lessonId, isCompleted),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.courses.detail(courseRef) });
      void queryClient.invalidateQueries({ queryKey: qk.myCourses.all });
    },
  });
}

export function useReportProgress() {
  return useMutation({
    mutationFn: ({ lessonId, positionSec }: { lessonId: ID; positionSec: number }) =>
      reportProgress(sessionHttp, lessonId, positionSec),
  });
}

export function useQuiz(lessonId: string | null): UseQueryResult<Quiz> {
  return useQuery({
    queryKey: qk.quizzes.detail(lessonId ?? ''),
    queryFn: () => getQuiz(sessionHttp, lessonId as string),
    enabled: Boolean(lessonId),
    staleTime: ACCOUNT_STALE,
  });
}

export function useQuizResults(lessonId: string | null): UseQueryResult<QuizResult[]> {
  return useQuery({
    queryKey: qk.quizzes.results(lessonId ?? ''),
    queryFn: () => getQuizResults(sessionHttp, lessonId as string),
    enabled: Boolean(lessonId),
    staleTime: ACCOUNT_STALE,
  });
}

export function useMyQuizResults(page = 1): UseQueryResult<Page<QuizResult>> {
  return useQuery({
    queryKey: qk.quizzes.mine(page),
    queryFn: () => getMyQuizResults(sessionHttp, { cursor: String(page) }),
    staleTime: ACCOUNT_STALE,
  });
}

export function useSaveQuizProgress(lessonId: string) {
  return useMutation({
    mutationFn: (answers: SavedAnswer[]) => saveQuizProgress(sessionHttp, lessonId, answers),
  });
}

export function useSubmitQuiz(lessonId: string, courseRef?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (answers: SavedAnswer[]) => submitQuiz(sessionHttp, lessonId, answers),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.quizzes.detail(lessonId) });
      void queryClient.invalidateQueries({ queryKey: qk.quizzes.results(lessonId) });
      void queryClient.invalidateQueries({ queryKey: qk.myCourses.all });
      if (courseRef) {
        void queryClient.invalidateQueries({ queryKey: qk.courses.detail(courseRef) });
      }
    },
  });
}

export function useMyCertificates(): UseQueryResult<Certificate[]> {
  return useQuery({
    queryKey: qk.certificates.mine,
    queryFn: () => getMyCertificates(sessionHttp),
    staleTime: ACCOUNT_STALE,
  });
}

export function useCourseCertificate(
  ref: string | null,
  enabled = true,
): UseQueryResult<CertificateEligibility> {
  return useQuery({
    queryKey: qk.courses.certificate(ref ?? ''),
    queryFn: () => getCourseCertificate(sessionHttp, ref as string),
    enabled: Boolean(ref) && enabled,
    staleTime: ACCOUNT_STALE,
  });
}

export function useDownloadCertificate() {
  return useMutation({
    mutationFn: async ({ courseRef, fileName }: { courseRef: string; fileName?: string }) => {
      const blob = await downloadCertificate(sessionHttp, courseRef);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName ?? `certificate-${courseRef}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    },
  });
}

export function useNotifications(
  page = 1,
  unreadOnly = false,
): UseQueryResult<Page<Notification> & { unreadCount: number }> {
  return useQuery({
    queryKey: qk.notifications.list(page, unreadOnly),
    queryFn: () => getNotifications(sessionHttp, { cursor: String(page), unreadOnly }),
    staleTime: ACCOUNT_STALE,
    placeholderData: (previous) => previous,
  });
}

export function useUnreadNotificationCount(): UseQueryResult<number> {
  return useQuery({
    queryKey: qk.notifications.unreadCount,
    queryFn: () => getUnreadNotificationCount(sessionHttp),
    staleTime: BADGE_STALE,
    refetchInterval: 60_000,
    retry: false,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (notificationId: ID) => markNotificationRead(sessionHttp, notificationId),
    onMutate: async (notificationId) => {
      await queryClient.cancelQueries({ queryKey: qk.notifications.all });
      const previous = queryClient.getQueriesData({ queryKey: qk.notifications.all });

      queryClient.setQueriesData<Page<Notification> & { unreadCount: number }>(
        { queryKey: qk.notifications.all },
        (old) => {
          if (!old?.data) return old;
          let removed = 0;
          const data = old.data.map((n) => {
            if (n.id !== notificationId || n.isRead) return n;
            removed += 1;
            return { ...n, isRead: true, readAt: new Date().toISOString() };
          });
          return { ...old, data, unreadCount: Math.max(0, old.unreadCount - removed) };
        },
      );
      queryClient.setQueryData<number>(qk.notifications.unreadCount, (old) =>
        typeof old === 'number' ? Math.max(0, old - 1) : old,
      );

      return { previous };
    },
    onError: (_error, _id, context) => {
      for (const [key, value] of context?.previous ?? []) queryClient.setQueryData(key, value);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: qk.notifications.all });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => markAllNotificationsRead(sessionHttp),
    onSuccess: () => {
      queryClient.setQueryData<number>(qk.notifications.unreadCount, 0);
      void queryClient.invalidateQueries({ queryKey: qk.notifications.all });
    },
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (notificationId: ID) => deleteNotification(sessionHttp, notificationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.notifications.all });
    },
  });
}

export function useNotificationSettings(): UseQueryResult<NotificationSettings> {
  return useQuery({
    queryKey: qk.notifications.settings,
    queryFn: () => getNotificationSettings(sessionHttp),
    staleTime: ACCOUNT_STALE,
  });
}

export function useUpdateNotificationSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: Partial<NotificationSettings>) =>
      updateNotificationSettings(sessionHttp, changes),
    onMutate: async (changes) => {
      await queryClient.cancelQueries({ queryKey: qk.notifications.settings });
      const previous = queryClient.getQueryData<NotificationSettings>(qk.notifications.settings);
      queryClient.setQueryData<NotificationSettings>(qk.notifications.settings, (old) => {
        const next: NotificationSettings = { ...(old ?? {}) };
        for (const [key, value] of Object.entries(changes)) {
          if (typeof value === 'boolean') next[key] = value;
        }
        return next;
      });
      return { previous };
    },
    onError: (_error, _changes, context) => {
      if (context?.previous) {
        queryClient.setQueryData(qk.notifications.settings, context.previous);
      }
    },
    onSuccess: (settings) => {
      queryClient.setQueryData(qk.notifications.settings, settings);
    },
  });
}

export function useMyOrders(page = 1, status?: string): UseQueryResult<Page<Order>> {
  return useQuery({
    queryKey: qk.orders.list(page, status),
    queryFn: () => getMyOrders(sessionHttp, { cursor: String(page), status }),
    staleTime: ACCOUNT_STALE,
    placeholderData: (previous) => previous,
  });
}

export function useWishlist(): UseQueryResult<CourseSummary[]> {
  return useQuery({
    queryKey: qk.wishlist,
    queryFn: () => getWishlist(sessionHttp),
    staleTime: ACCOUNT_STALE,
  });
}

export function useToggleWishlist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseRef, wishlisted }: { courseRef: string; wishlisted: boolean }) =>
      setWishlisted(sessionHttp, courseRef, wishlisted),
    onMutate: async ({ courseRef, wishlisted }) => {
      await queryClient.cancelQueries({ queryKey: qk.courses.detail(courseRef) });
      const previous = queryClient.getQueryData<Course>(qk.courses.detail(courseRef));
      if (previous) {
        queryClient.setQueryData<Course>(qk.courses.detail(courseRef), {
          ...previous,
          isWishlisted: wishlisted,
        });
      }
      return { previous, courseRef };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(qk.courses.detail(context.courseRef), context.previous);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: qk.wishlist });
      void queryClient.invalidateQueries({ queryKey: qk.courses.all });
    },
  });
}

export function useUpdateProfile(): UseMutationResult<Me, Error, UpdateProfileInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => updateMe(sessionHttp, input),
    onSuccess: (me) => {
      queryClient.setQueryData<Me>(qk.me, me);
    },
  });
}

function reviewPagesKey(courseRef: string) {
  return ['courses', 'reviews', courseRef] as const;
}

function reviewPagesSnapshot(
  queryClient: ReturnType<typeof useQueryClient>,
  courseRef: string,
): [readonly unknown[], CourseReviewsPage | undefined][] {
  return queryClient.getQueriesData<CourseReviewsPage>({ queryKey: reviewPagesKey(courseRef) });
}

function restoreReviewPages(
  queryClient: ReturnType<typeof useQueryClient>,
  snapshot: [readonly unknown[], CourseReviewsPage | undefined][],
) {
  for (const [key, data] of snapshot) queryClient.setQueryData(key, data);
}

function existingRatingOf(
  snapshot: [readonly unknown[], CourseReviewsPage | undefined][],
  me: Me | null | undefined,
): number | null {
  for (const [, page] of snapshot) {
    if (!page) continue;
    if (page.myReview) return page.myReview.rating;
    const mine = me
      ? page.data.find((r) => r.authorId !== null && r.authorId === me.id)
      : undefined;
    if (mine) return mine.rating;
  }
  return null;
}

function summaryWith(
  summary: ReviewSummary,
  previous: number | null,
  next: number | null,
): ReviewSummary {
  const histogram = { ...summary.histogram };
  const bump = (star: number, by: number) => {
    const key = String(Math.round(star));
    histogram[key] = Math.max(0, (histogram[key] ?? 0) + by);
  };

  const total = Math.max(0, summary.total - (previous === null ? 0 : 1) + (next === null ? 0 : 1));
  const sum = summary.average * summary.total - (previous ?? 0) + (next ?? 0);

  if (previous !== null) bump(previous, -1);
  if (next !== null) bump(next, 1);

  return {
    average: total > 0 ? Math.round((sum / total) * 10) / 10 : 0,
    total,
    histogram,
  };
}

export function useSubmitReview(courseRef: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ rating, body }: { rating: number; body?: string }) =>
      createReview(sessionHttp, courseRef, { rating, body }),

    onMutate: async ({ rating, body }) => {
      await queryClient.cancelQueries({ queryKey: reviewPagesKey(courseRef) });
      const snapshot = reviewPagesSnapshot(queryClient, courseRef);
      const me = queryClient.getQueryData<Me | null>(meQueryKey);
      const previousRating = existingRatingOf(snapshot, me);

      for (const [key, page] of snapshot) {
        if (!page) continue;
        const mineIndex = me
          ? page.data.findIndex((r) => r.authorId !== null && r.authorId === me.id)
          : -1;
        const existing = mineIndex >= 0 ? page.data[mineIndex] : null;

        const optimistic: Review = {
          id: existing?.id ?? `optimistic:${courseRef}`,
          rating,
          title: null,
          body: body?.trim() ? body.trim() : null,
          status: existing?.status ?? 'pending',
          createdAt: existing?.createdAt ?? new Date().toISOString(),
          author: existing?.author ?? (me ? { name: me.name, imageUrl: me.imageUrl } : null),
          authorId: existing?.authorId ?? (me ? me.id : null),
        };

        const isNew = previousRating === null;
        const isFirstPage = Array.isArray(key) && key[3] === 1;
        const data =
          mineIndex >= 0
            ? page.data.map((r, i) => (i === mineIndex ? optimistic : r))
            : isNew && isFirstPage
              ? [optimistic, ...page.data]
              : page.data;

        queryClient.setQueryData<CourseReviewsPage>(key, {
          ...page,
          data,
          summary: summaryWith(page.summary, previousRating, rating),
          myReview: optimistic,
        });
      }

      return { snapshot };
    },

    onError: (_error, _vars, context) => {
      if (context?.snapshot) restoreReviewPages(queryClient, context.snapshot);
    },

    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: reviewPagesKey(courseRef) });
      void queryClient.invalidateQueries({ queryKey: qk.courses.detail(courseRef) });
    },
  });
}

export function useDeleteReview(courseRef: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteReview(sessionHttp, courseRef),

    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: reviewPagesKey(courseRef) });
      const snapshot = reviewPagesSnapshot(queryClient, courseRef);
      const me = queryClient.getQueryData<Me | null>(meQueryKey);
      const previousRating = existingRatingOf(snapshot, me);

      if (previousRating === null) return { snapshot };

      for (const [key, page] of snapshot) {
        if (!page) continue;
        const mine = me
          ? (page.data.find((r) => r.authorId !== null && r.authorId === me.id) ?? null)
          : null;

        queryClient.setQueryData<CourseReviewsPage>(key, {
          ...page,
          data: mine ? page.data.filter((r) => r.id !== mine.id) : page.data,
          summary: summaryWith(page.summary, previousRating, null),
          myReview: null,
        });
      }

      return { snapshot };
    },

    onError: (_error, _vars, context) => {
      if (context?.snapshot) restoreReviewPages(queryClient, context.snapshot);
    },

    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: reviewPagesKey(courseRef) });
      void queryClient.invalidateQueries({ queryKey: qk.courses.detail(courseRef) });
    },
  });
}
