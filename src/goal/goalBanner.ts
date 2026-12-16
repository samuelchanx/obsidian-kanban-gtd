export interface GoalBannerSettingsInput {
  'gtd-goal-enabled'?: boolean;
  'gtd-goal-title'?: string;
  'gtd-goal-subtitle'?: string;
  'gtd-goal-start'?: string;
  'gtd-goal-deadline'?: string;
  'gtd-goal-note'?: string;
  'gtd-goal-collapsed'?: boolean;
}

export interface GoalBannerData {
  enabled: boolean;
  title: string;
  subtitle: string;
  start: string;
  deadline: string;
  note: string;
  collapsed: boolean;
}

export type GoalCountdownStatus = 'upcoming' | 'soon' | 'today' | 'overdue';

export interface GoalCountdown {
  daysRemaining: number;
  label: string;
  status: GoalCountdownStatus;
  deadline: string;
}

export interface GoalProgress {
  percent: number;
  elapsedDays: number;
  totalDays: number;
  isOverdue: boolean;
  isBeforeStart: boolean;
}

const MS_PER_DAY = 86_400_000;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseIsoDateUtcMs(value: string | undefined | null): number | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const match = ISO_DATE_RE.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcMs = Date.UTC(year, month - 1, day);
  const check = new Date(utcMs);

  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  return utcMs;
}

export function isValidIsoDate(value: string | undefined | null): boolean {
  return parseIsoDateUtcMs(value) !== null;
}

export function getLocalTodayUtcMs(now: Date = new Date()): number {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
}

export function formatLocalIsoDate(now: Date = new Date()): string {
  const y = String(now.getFullYear()).padStart(4, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeGoalCountdown(
  deadline: string | undefined | null,
  now: Date = new Date()
): GoalCountdown | null {
  if (typeof deadline !== 'string') return null;
  const trimmed = deadline.trim();
  const deadlineMs = parseIsoDateUtcMs(trimmed);
  if (deadlineMs === null) return null;

  const todayMs = getLocalTodayUtcMs(now);
  const daysRemaining = Math.round((deadlineMs - todayMs) / MS_PER_DAY);

  if (daysRemaining > 0) {
    return {
      daysRemaining,
      label: `${daysRemaining}d left · ${trimmed}`,
      status: daysRemaining <= 7 ? 'soon' : 'upcoming',
      deadline: trimmed,
    };
  }

  if (daysRemaining === 0) {
    return {
      daysRemaining: 0,
      label: 'Due today',
      status: 'today',
      deadline: trimmed,
    };
  }

  return {
    daysRemaining,
    label: `${Math.abs(daysRemaining)}d overdue`,
    status: 'overdue',
    deadline: trimmed,
  };
}

export function computeGoalProgress(
  start: string | undefined | null,
  deadline: string | undefined | null,
  now: Date = new Date()
): GoalProgress | null {
  const startMs = parseIsoDateUtcMs(start);
  const deadlineMs = parseIsoDateUtcMs(deadline);
  if (startMs === null || deadlineMs === null || deadlineMs < startMs) {
    return null;
  }

  const todayMs = getLocalTodayUtcMs(now);
  const totalDays = Math.round((deadlineMs - startMs) / MS_PER_DAY);
  const rawElapsed = Math.round((todayMs - startMs) / MS_PER_DAY);
  const isBeforeStart = todayMs < startMs;
  const isOverdue = todayMs > deadlineMs;

  if (totalDays === 0) {
    return {
      percent: todayMs >= deadlineMs ? 100 : 0,
      elapsedDays: 0,
      totalDays: 0,
      isOverdue,
      isBeforeStart,
    };
  }

  const elapsedDays = Math.max(0, Math.min(totalDays, rawElapsed));
  const percent = Math.max(0, Math.min(100, Math.round((rawElapsed / totalDays) * 100)));

  return {
    percent,
    elapsedDays,
    totalDays,
    isOverdue,
    isBeforeStart,
  };
}

export function normalizeGoalNoteTarget(raw: string | undefined | null): string {
  if (typeof raw !== 'string') return '';
  let target = raw.trim();
  if (!target) return '';

  if (target.startsWith('[[') && target.endsWith(']]')) {
    target = target.slice(2, -2).trim();
  }

  const pipeIdx = target.indexOf('|');
  if (pipeIdx !== -1) {
    target = target.slice(0, pipeIdx).trim();
  }

  return target;
}

export function readGoalBannerData(
  settings: GoalBannerSettingsInput | Record<string, unknown> | null | undefined
): GoalBannerData {
  const s = (settings ?? {}) as Record<string, unknown>;
  return {
    enabled: typeof s['gtd-goal-enabled'] === 'boolean' ? s['gtd-goal-enabled'] : true,
    title: typeof s['gtd-goal-title'] === 'string' ? s['gtd-goal-title'] : '',
    subtitle: typeof s['gtd-goal-subtitle'] === 'string' ? s['gtd-goal-subtitle'] : '',
    start: typeof s['gtd-goal-start'] === 'string' ? s['gtd-goal-start'] : '',
    deadline: typeof s['gtd-goal-deadline'] === 'string' ? s['gtd-goal-deadline'] : '',
    note: typeof s['gtd-goal-note'] === 'string' ? s['gtd-goal-note'] : '',
    collapsed: typeof s['gtd-goal-collapsed'] === 'boolean' ? s['gtd-goal-collapsed'] : false,
  };
}
