import type { Lesson, PlayableItem } from '@/lib/api';

export interface PlayableLesson extends PlayableItem {
  type: 'lesson';
  lesson: Lesson;
}
