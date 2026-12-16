export const QUADS = ['Q1', 'Q2', 'Q3', 'Q4'] as const;
export type Quadrant = (typeof QUADS)[number];

export const DEFAULT_Q_TAG_COLORS = [
  { tagKey: '#Q1', color: '#9f1239', backgroundColor: '#ffe4e6' },
  { tagKey: '#Q2', color: '#065f46', backgroundColor: '#d1fae5' },
  { tagKey: '#Q3', color: '#9a3412', backgroundColor: '#ffedd5' },
  { tagKey: '#Q4', color: '#52525b', backgroundColor: '#e4e4e7' },
];

export const QUAD_LABELS: Record<Quadrant, { short: string; full: string }> = {
  Q1: { short: 'Urgent · Important', full: 'Urgent and important — do now' },
  Q2: { short: 'Important', full: 'Important, not urgent — schedule' },
  Q3: { short: 'Urgent', full: 'Urgent, not important — delegate' },
  Q4: { short: 'Low', full: 'Neither urgent nor important' },
};

export function quadLabel(q: Quadrant | '' | string, mode: 'short' | 'full' = 'short'): string {
  if (!q) return '';
  const entry = QUAD_LABELS[q as Quadrant];
  return entry ? entry[mode] : q;
}

export function tagDisplayLabel(tag: string): { quadrant: Quadrant; label: string } | null {
  const q = itemQuadrant([tag]);
  return q ? { quadrant: q, label: QUAD_LABELS[q].short } : null;
}

const Q_RE = /#Q[1-4]\b/gi;

export function itemQuadrant(tags?: string[] | null): Quadrant | '' {
  if (!tags) return '';
  for (let i = 0; i < tags.length; i++) {
    const t = tags[i].replace(/^#/, '').toUpperCase();
    if (t === 'Q1' || t === 'Q2' || t === 'Q3' || t === 'Q4') return t;
  }
  return '';
}

export function quadrantFromTitle(title: string): Quadrant | '' {
  const m = title.match(/#Q([1-4])\b/i);
  return m ? (`Q${m[1]}` as Quadrant) : '';
}

export function setQuadrantInTitle(titleRaw: string, q: Quadrant | null): string {
  const stripped = titleRaw.replace(Q_RE, '').replace(/[ \t]{2,}/g, ' ');
  if (!q) return stripped.replace(/[ \t]+\n/g, '\n').trimEnd();
  const lines = stripped.split('\n');
  lines[0] = `${lines[0].trimEnd()} #${q}`;
  return lines.join('\n');
}

export function shouldScanEisenhowerLane(title: string): boolean {
  const t = title.toLowerCase();
  if (/\bhabit/.test(t)) return false;
  if (/^done\b/.test(t) || t.trim() === 'archive') return false;
  return true;
}

export type MatrixRow<T> = { quadrant: Quadrant; item: T };

export function buildEisenhower<T>(
  lanes: { title: string; items: { item: T; checked: boolean; tags?: string[] }[] }[]
): MatrixRow<T>[] {
  const rows: MatrixRow<T>[] = [];
  for (let i = 0; i < lanes.length; i++) {
    const lane = lanes[i];
    if (!shouldScanEisenhowerLane(lane.title)) continue;
    for (let j = 0; j < lane.items.length; j++) {
      const row = lane.items[j];
      if (row.checked) continue;
      const q = itemQuadrant(row.tags);
      if (q) rows.push({ quadrant: q, item: row.item });
    }
  }
  const order: Record<Quadrant, number> = { Q1: 0, Q2: 1, Q3: 2, Q4: 3 };
  rows.sort((a, b) => order[a.quadrant] - order[b.quadrant]);
  return rows;
}
