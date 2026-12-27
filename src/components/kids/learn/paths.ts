import type { LearnPaths } from '@/components/learn/player';
import { kidsLearnLabels } from '@/lib/kids/messages/learn';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsCoursesHref, kidsPath } from '@/lib/kids/routing';

export function kidsLearnPaths(): LearnPaths {
  return {
    basePath: kidsPath('/learn'),
    catalogueLabel: kidsMessages.breadcrumbCourses,
    catalogueHref: kidsCoursesHref(),
    courseBasePath: kidsPath('/courses'),
  };
}

export { kidsLearnLabels };
