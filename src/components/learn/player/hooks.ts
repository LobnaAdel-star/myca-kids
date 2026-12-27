import type { ID } from '@/lib/api';

export const learnKeys = {
  player: (courseId: ID) => ['learn', 'player', courseId] as const,
  certificates: ['learn', 'certificates'] as const,
  assignment: (lessonId: ID) => ['learn', 'assignment', lessonId] as const,
  assignmentSubmissions: (lessonId: ID) => ['learn', 'assignment', lessonId, 'submissions'] as const,
};
