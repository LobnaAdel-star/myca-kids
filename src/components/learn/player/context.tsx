'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { clientHttp } from '@/lib/api/http';
import { getCoursePlayer } from '@/lib/api';
import type { CoursePlayer, Enrollment, ID, PlayerSection } from '@/lib/api';
import { learnKeys } from './hooks';
import { ACADEMY_LEARN_LABELS, type LearnLabels } from './labels';
import { ACADEMY_LEARN_PATHS, extractItemId, type LearnPaths } from './utils';

export interface PlayerContextValue {
  courseId: ID;
  courseSlug: string;
  paths: LearnPaths;
  labels: LearnLabels;
  enrollmentId: ID;
  enrollment: Enrollment;
  sections: PlayerSection[];
  currentItemId: ID | null;
  refresh: () => Promise<void>;

  courseTitle: string;
  isComplete: boolean;
  isGraduated: boolean;
  isRefreshing: boolean;
  completed: ReadonlySet<ID>;
  markCompletedLocal: (itemId: ID) => void;
  certificateOpen: boolean;
  setCertificateOpen: (open: boolean) => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export interface PlayerProviderProps {
  courseSlug: string;
  initialPlayer: CoursePlayer;
  paths?: LearnPaths;
  labels?: LearnLabels;
  children: ReactNode;
}

export function PlayerProvider({
  courseSlug,
  initialPlayer,
  paths = ACADEMY_LEARN_PATHS,
  labels = ACADEMY_LEARN_LABELS,
  children,
}: PlayerProviderProps) {
  const queryClient = useQueryClient();
  const courseId = initialPlayer.enrollment.courseId;
  const pathname = usePathname();
  const currentItemId = extractItemId(pathname, paths.basePath);

  const [completed, setCompleted] = useState<ReadonlySet<ID>>(new Set());

  const playerQuery = useQuery({
    queryKey: learnKeys.player(courseSlug),
    queryFn: () => getCoursePlayer(clientHttp, courseSlug),
    initialData: initialPlayer,
    staleTime: 5_000,
  });

  const player = playerQuery.data ?? initialPlayer;

  const markCompletedLocal = useCallback((itemId: ID) => {
    setCompleted((prev) => {
      if (prev.has(itemId)) return prev;
      const next = new Set(prev);
      next.add(itemId);
      return next;
    });
  }, []);

  const refresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: learnKeys.player(courseSlug) });
  }, [courseSlug, queryClient]);

  const isGraduated = player.enrollment.status === 'completed';
  const isComplete = player.enrollment.progressPercent >= 100 || isGraduated;

  const [certificateOpen, setCertificateOpen] = useState(false);
  const autoOpenedRef = useRef(false);

  useEffect(() => {
    if (isComplete && !autoOpenedRef.current) {
      autoOpenedRef.current = true;
      setCertificateOpen(true);
    }
  }, [isComplete]);

  const value = useMemo<PlayerContextValue>(
    () => ({
      courseId,
      courseSlug,
      paths,
      labels,
      enrollmentId: player.enrollment.id,
      enrollment: player.enrollment,
      sections: player.sections,
      currentItemId,
      refresh,
      courseTitle: player.enrollment.course.title,
      isComplete,
      isGraduated,
      isRefreshing: playerQuery.isFetching,
      completed,
      markCompletedLocal,
      certificateOpen,
      setCertificateOpen,
    }),
    [
      courseId,
      courseSlug,
      paths,
      labels,
      player,
      currentItemId,
      refresh,
      isComplete,
      isGraduated,
      playerQuery.isFetching,
      completed,
      markCompletedLocal,
      certificateOpen,
    ],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayerContext(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) {
    throw new Error('usePlayerContext must be used within a PlayerProvider');
  }
  return ctx;
}
