import { laneHeadWord } from './proposals';
import { pomodoroTitle } from './pomodoro';

export function findTodayLaneIndex(laneTitles: string[]): number {
  return laneTitles.findIndex((title) => laneHeadWord(title) === 'today');
}

/** Face title: first line without italic meta or #tags. */
export function todayFaceTitle(titleRaw: string): string {
  const line = pomodoroTitle(titleRaw);
  const stripped = line
    .replace(/\s*\*\([^)]*\)\*/g, '')
    .replace(/\s+#[^\s#]+/g, '')
    .trim();
  return stripped || line;
}
