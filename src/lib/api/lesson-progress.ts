import { getLessonProgress } from './api';
import type { Http } from './http';

export interface SavedPosition {
  positionSec: number;
  durationSec: number;
}

// A playhead this close to the end restarts the lesson instead of resuming into its last seconds.
const RESUME_TAIL_SECONDS = 5;

export function resumeStartAt(saved: SavedPosition | null): number {
  if (!saved) return 0;
  const { positionSec, durationSec } = saved;
  if (!Number.isFinite(positionSec) || positionSec <= 0) return 0;
  if (Number.isFinite(durationSec) && durationSec > 0 && positionSec >= durationSec - RESUME_TAIL_SECONDS) {
    return 0;
  }
  return Math.floor(positionSec);
}

export async function resumeStartAtFor(http: Http, lessonId: string): Promise<number> {
  return resumeStartAt(await getLessonProgress(http, lessonId).catch(() => null));
}
