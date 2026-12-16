export const QUADS = ['Q1', 'Q2', 'Q3', 'Q4'] as const;

export type BoardFilterState = {
  q: string;
  quadrant: string;
  tags: string[];
  hideDone: boolean;
};

export type FilterCard = {
  checked: boolean;
  titleSearch: string;
  tags: string[];
};

export function defaultFilterState(): BoardFilterState {
  return { q: '', quadrant: '', tags: [], hideDone: false };
}

export function normalizeTag(tag: string): string {
  return tag.replace(/^#/, '').trim().toLowerCase();
}

export function parsePinnedTags(raw: string | undefined | null): string[] {
  if (!raw) return [];
  return raw
    .split(/[,\s]+/)
    .map((s) => normalizeTag(s))
    .filter(Boolean);
}

export function filterIsActive(state: BoardFilterState): boolean {
  return !!(state.q.trim() || state.quadrant || state.tags.length || state.hideDone);
}

/** Chip filters only (not the search box). Used for the mobile Filters badge. */
export function chipFilterCount(state: BoardFilterState): number {
  return (state.quadrant ? 1 : 0) + state.tags.length + (state.hideDone ? 1 : 0);
}

export function cardMatchesFilter(card: FilterCard, state: BoardFilterState): boolean {
  if (state.hideDone && card.checked) return false;

  const tags = card.tags.map(normalizeTag);

  if (state.quadrant && !tags.includes(normalizeTag(state.quadrant))) return false;

  if (state.tags.length) {
    const want = state.tags.map(normalizeTag);
    if (!want.some((t) => tags.includes(t))) return false;
  }

  const q = state.q.trim().toLowerCase();
  if (q && !card.titleSearch.includes(q)) return false;

  return true;
}

export function collectBoardTags(tagLists: string[][], pinned: string[]): string[] {
  const freq = new Map<string, number>();
  const quad = new Set(QUADS.map((q) => q.toLowerCase()));

  for (const list of tagLists) {
    for (const t of list) {
      const n = normalizeTag(t);
      if (!n || quad.has(n)) continue;
      freq.set(n, (freq.get(n) ?? 0) + 1);
    }
  }

  const pinnedNorm = pinned.map(normalizeTag).filter((t) => freq.has(t));
  const rest = [...freq.keys()]
    .filter((t) => !pinnedNorm.includes(t))
    .sort((a, b) => freq.get(b)! - freq.get(a)! || a.localeCompare(b));

  return [...pinnedNorm, ...rest];
}

export function shouldSkipSinkLane(title: string, shouldMarkItemsComplete?: boolean): boolean {
  if (shouldMarkItemsComplete) return true;
  const t = title.toLowerCase();
  if (/\bhabit/.test(t)) return true;
  if (/^done\b/.test(t) || t.trim() === 'archive') return true;
  return false;
}

export function sinkDoneItems<T extends { checked: boolean }>(items: T[]): T[] {
  const open: T[] = [];
  const done: T[] = [];
  for (const item of items) {
    (item.checked ? done : open).push(item);
  }
  if (done.length === 0) return items;
  return [...open, ...done];
}

export function countSinkable<T extends { checked: boolean }>(
  lanes: Array<{ title: string; shouldMarkItemsComplete?: boolean; items: T[] }>
): number {
  let n = 0;
  for (const lane of lanes) {
    if (shouldSkipSinkLane(lane.title, lane.shouldMarkItemsComplete)) continue;
    const sunk = sinkDoneItems(lane.items);
    if (sunk !== lane.items) {
      n += lane.items.filter((i) => i.checked).length;
    }
  }
  return n;
}

const STORAGE_PREFIX = 'kanban-gtd-filter:';

export function readStoredFilter(filePath: string): BoardFilterState {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + filePath);
    if (!raw) return defaultFilterState();
    const p = JSON.parse(raw) as Partial<BoardFilterState>;
    return {
      q: typeof p.q === 'string' ? p.q : '',
      quadrant: QUADS.includes(p.quadrant as (typeof QUADS)[number]) ? p.quadrant! : '',
      tags: Array.isArray(p.tags) ? p.tags.filter((t) => typeof t === 'string') : [],
      hideDone: !!p.hideDone,
    };
  } catch {
    return defaultFilterState();
  }
}

export function writeStoredFilter(filePath: string, state: BoardFilterState) {
  localStorage.setItem(STORAGE_PREFIX + filePath, JSON.stringify(state));
}
