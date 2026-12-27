type Raw = Record<string, unknown>;

/**
 * The lesson payloads of a course, held against the course object itself.
 *
 * A module-level Map keyed by course id was shared by every request the server handled: one
 * visitor's lesson payload could be read while building another visitor's page, and nothing ever
 * removed an entry. Keyed by the course object, the store is as private as the object it belongs
 * to and goes away with it.
 *
 * The constraint that makes this work: the reader must be handed the very object mapCourse
 * returned. Copying, cloning or serialising a course between mapCourse and getPlayableItem would
 * leave every lookup missing and build lessons with empty fields, silently. Callers read a course,
 * they do not rebuild one.
 */
const lessonPayloads = new WeakMap<object, Map<string, Raw>>();

export function rememberLessonPayloads(course: object, curriculum: unknown[]): void {
  const byId = new Map<string, Raw>();
  for (const section of curriculum) {
    const lessons = (section as { lessons?: unknown } | null)?.lessons;
    for (const lesson of Array.isArray(lessons) ? lessons : []) {
      const id = (lesson as Raw | null)?.id;
      if (id === undefined || id === null) continue;
      byId.set(String(id), lesson as Raw);
    }
  }
  lessonPayloads.set(course, byId);
}

export function lessonPayload(course: object, itemId: string | number): Raw {
  return lessonPayloads.get(course)?.get(String(itemId)) ?? {};
}
