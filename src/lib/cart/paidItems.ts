import type { CartItem } from './types';

interface PaidLine {
  courseId: string | null;
  bundleId: string | null;
  bootcampId?: string | null;
}

export function itemsLeftAfterOrder<T extends Pick<CartItem, 'type' | 'id'>>(items: readonly T[], lines: readonly PaidLine[]): T[] {
  const paid = new Set(
    lines.flatMap((line) => [
      line.courseId == null ? null : `course:${line.courseId}`,
      line.bundleId == null ? null : `bundle:${line.bundleId}`,
      line.bootcampId == null ? null : `bootcamp:${line.bootcampId}`,
    ]),
  );
  return items.filter((item) => !paid.has(`${item.type}:${item.id}`));
}
