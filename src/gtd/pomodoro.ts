export const WORK_MS = 25 * 60 * 1000;
export const BREAK_MS = 5 * 60 * 1000;

export type PomodoroPhase = 'idle' | 'work' | 'break';
export type PomodoroAction = 'pause' | 'resume' | 'break' | 'work' | 'stop';

export type PomodoroState = {
  phase: PomodoroPhase;
  paused: boolean;
  remainingMs: number;
  endsAt: number | null;
  title: string;
  counts: Record<string, Record<string, number>>;
};

export function emptyPomodoro(): PomodoroState {
  return {
    phase: 'idle',
    paused: false,
    remainingMs: WORK_MS,
    endsAt: null,
    title: '',
    counts: {},
  };
}

export function todayKey(now = Date.now()): string {
  const d = new Date(now);
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

/** First line of card markdown — the key used for per-task counts. */
export function pomodoroTitle(titleRaw: string): string {
  return (titleRaw || '').split('\n')[0].trim();
}

export function countFor(state: PomodoroState, title: string, now = Date.now()): number {
  const day = state.counts[todayKey(now)];
  return (day && day[title]) || 0;
}

export function countTotal(state: PomodoroState, title: string): number {
  let n = 0;
  const days = Object.keys(state.counts);
  for (let i = 0; i < days.length; i++) {
    n += state.counts[days[i]][title] || 0;
  }
  return n;
}

function bumpCount(state: PomodoroState, now: number): PomodoroState {
  if (!state.title) return state;
  const day = todayKey(now);
  const prev = state.counts[day] || {};
  const nextDay: Record<string, number> = {};
  const keys = Object.keys(prev);
  for (let i = 0; i < keys.length; i++) nextDay[keys[i]] = prev[keys[i]];
  nextDay[state.title] = (nextDay[state.title] || 0) + 1;
  const counts: Record<string, Record<string, number>> = {};
  const days = Object.keys(state.counts);
  for (let i = 0; i < days.length; i++) counts[days[i]] = state.counts[days[i]];
  counts[day] = nextDay;
  return { ...state, counts };
}

export function startWork(state: PomodoroState, title: string, now = Date.now()): PomodoroState {
  return {
    ...state,
    phase: 'work',
    paused: false,
    remainingMs: WORK_MS,
    endsAt: now + WORK_MS,
    title,
  };
}

export function applyAction(
  state: PomodoroState,
  action: PomodoroAction,
  now = Date.now()
): PomodoroState {
  if (action === 'stop') {
    return { ...state, phase: 'idle', paused: false, remainingMs: WORK_MS, endsAt: null, title: '' };
  }
  if (action === 'pause' && state.phase !== 'idle' && !state.paused) {
    const left = state.endsAt ? Math.max(0, state.endsAt - now) : state.remainingMs;
    return { ...state, paused: true, remainingMs: left, endsAt: null };
  }
  if (action === 'resume' && state.paused && state.phase !== 'idle') {
    return { ...state, paused: false, endsAt: now + state.remainingMs };
  }
  if (action === 'break') {
    return {
      ...state,
      phase: 'break',
      paused: false,
      remainingMs: BREAK_MS,
      endsAt: now + BREAK_MS,
    };
  }
  if (action === 'work') {
    return startWork(state, state.title, now);
  }
  return state;
}

export function tick(
  state: PomodoroState,
  now = Date.now()
): { state: PomodoroState; completed: 'work' | 'break' | null } {
  if (state.phase === 'idle' || state.paused || !state.endsAt) return { state, completed: null };
  const left = state.endsAt - now;
  if (left > 0) return { state: { ...state, remainingMs: left }, completed: null };
  if (state.phase === 'work') {
    const bumped = bumpCount(state, now);
    return {
      state: {
        ...bumped,
        phase: 'break',
        paused: false,
        remainingMs: BREAK_MS,
        endsAt: now + BREAK_MS,
      },
      completed: 'work',
    };
  }
  return {
    state: { ...state, phase: 'idle', paused: false, remainingMs: WORK_MS, endsAt: null, title: '' },
    completed: 'break',
  };
}

export function hydratePomodoro(raw: unknown): PomodoroState {
  const empty = emptyPomodoro();
  if (!raw || typeof raw !== 'object') return empty;
  const o = raw as Partial<PomodoroState>;
  return {
    phase: o.phase === 'work' || o.phase === 'break' ? o.phase : 'idle',
    paused: !!o.paused,
    remainingMs: typeof o.remainingMs === 'number' ? o.remainingMs : WORK_MS,
    endsAt: typeof o.endsAt === 'number' ? o.endsAt : null,
    title: typeof o.title === 'string' ? o.title : '',
    counts: o.counts && typeof o.counts === 'object' ? o.counts : {},
  };
}
