export const DEFAULT_PROPOSALS_PATH = '0 - Bullets/_agent-inbox/gtd-proposals.md';

export const ADDABLE_DESTS = [
  'inbox',
  'next',
  'doing',
  'focus',
  'backlog',
  'waiting',
  'someday',
] as const;

export type ProposalDest = (typeof ADDABLE_DESTS)[number];
export type ProposalAsk = 'add' | 'edit' | 'complete' | 'move' | 'question' | string;
export type ResolveAction = 'adopt' | 'reject' | 'done';

export type ProposalCard = { title: string; source?: string };

export type GtdProposal = {
  id: string;
  date: string;
  agent: string;
  title: string;
  ask: ProposalAsk;
  where: string;
  why: string;
  proposal: string;
  suggestedCol: ProposalDest;
  cards: ProposalCard[];
  applyText: string;
  needle: string;
  start: number;
  end: number;
};

const ENTRY_RE = /^##\s+(20\d{2}-\d{2}-\d{2})\s*[—–-]\s*(.+?)\s*$/;
const FIELD_RE = /^- \*\*(Status|Ask|Where|Proposal|Why|Resolved):\*\*\s*(.*)$/;
const COL_HINTS: Array<[string, ProposalDest]> = [
  ['inbox', 'inbox'],
  ['doing', 'doing'],
  ['focus', 'focus'],
  ['backlog', 'backlog'],
  ['waiting', 'waiting'],
  ['someday', 'someday'],
  ['next', 'next'],
];

function splitAgentTitle(rest: string): { agent: string; title: string } {
  const parts = rest.split(' — ');
  if (parts.length >= 2) {
    return { agent: parts.slice(0, -1).join(' — ').trim(), title: parts[parts.length - 1].trim() };
  }
  const idx = Math.max(rest.lastIndexOf('—'), rest.lastIndexOf('–'));
  if (idx > 0) {
    return { agent: rest.slice(0, idx).trim(), title: rest.slice(idx + 1).trim() };
  }
  return { agent: 'external agent', title: rest.trim() };
}

export function suggestedCol(where: string): ProposalDest {
  const w = (where || '').toLowerCase();
  for (let i = 0; i < COL_HINTS.length; i++) {
    if (w.indexOf(COL_HINTS[i][0]) !== -1) return COL_HINTS[i][1];
  }
  return 'next';
}

const CANONICAL_LANE_WORDS = new Set([
  'inbox',
  'next',
  'doing',
  'focus',
  'backlog',
  'waiting',
  'someday',
  'today',
  'done',
  'archive',
  'daily',
]);

export function laneHeadWord(laneTitle: string): string {
  const t = laneTitle.trim().replace(/<br>[\s\S]*$/i, '');
  const word = t.split(/[\s—–\-:(/]/)[0] || '';
  return word.replace(/^\*+|\*+$/g, '').toLowerCase();
}

export function isCanonicalLaneTitle(laneTitle: string): boolean {
  return CANONICAL_LANE_WORDS.has(laneHeadWord(laneTitle));
}

export function laneMatchesDest(laneTitle: string, dest: string): boolean {
  return isCanonicalLaneTitle(laneTitle) && laneHeadWord(laneTitle) === dest.toLowerCase();
}

export function findDestLaneIndex(laneTitles: string[], dest: string): number {
  const wanted = dest.toLowerCase();
  const match = (d: string) => laneTitles.findIndex((title) => laneMatchesDest(title, d));
  let i = match(wanted);
  if (i >= 0) return i;
  if (wanted !== 'next') i = match('next');
  return i;
}

export function laneInsertPath(laneIndex: number): [number, number] {
  return [laneIndex, 0];
}

function parseCards(value: string): ProposalCard[] {
  const cards: ProposalCard[] = [];
  const re = /- \[[ x]\]\s+(.+?)(?=\s+\+\s*Source:|\s*$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(value))) {
    cards.push({ title: m[1].replace(/[`'"]+$/g, '').trim() });
  }
  const sm = value.match(/\+\s*Source:\s*(.+)$/);
  if (cards.length && sm) {
    cards[0].source = sm[1].replace(/`/g, '').trim();
  }
  return cards;
}

function cleanApply(value: string): string {
  let t = value.trim().replace(/^(sub-note\s*文字|卡片文字|卡文字|新卡文字)\s*[:：]\s*/, '');
  if (t.charAt(0) === '「' && t.charAt(t.length - 1) === '」') t = t.slice(1, -1).trim();
  return t;
}

export function parsePendingProposals(text: string): GtdProposal[] {
  const lines = text.split(/\r?\n/);
  const headings: number[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (ENTRY_RE.test(lines[i])) headings.push(i);
  }
  const out: GtdProposal[] = [];
  for (let h = 0; h < headings.length; h++) {
    const start = headings[h];
    const end = h + 1 < headings.length ? headings[h + 1] : lines.length;
    const hm = lines[start].match(ENTRY_RE);
    if (!hm) continue;
    const { agent, title } = splitAgentTitle(hm[2]);
    const fields: Record<string, string> = {};
    let last = '';
    for (let i = start + 1; i < end; i++) {
      const fm = lines[i].match(FIELD_RE);
      if (fm) {
        last = fm[1].toLowerCase();
        fields[last] = fm[2] || '';
      } else if (last && lines[i] && !/^##\s/.test(lines[i]) && !/^- \*\*/.test(lines[i])) {
        fields[last] = `${fields[last] || ''}\n${lines[i]}`.trim();
      }
    }
    const status = (fields.status || 'pending').trim().toLowerCase();
    if (status !== 'pending') continue;
    const ask = ((fields.ask || 'add').trim().toLowerCase() || 'add') as ProposalAsk;
    const where = fields.where || '';
    const proposal = fields.proposal || '';
    const needleM = ask === 'edit' ? where.match(/「([^」]+)」/) : null;
    out.push({
      id: `${start}:${hm[1]}:${title}`,
      date: hm[1],
      agent,
      title,
      ask,
      where,
      why: fields.why || '',
      proposal,
      suggestedCol: suggestedCol(where),
      cards: ask === 'add' ? parseCards(proposal) : [],
      applyText: ask === 'edit' ? cleanApply(proposal) : '',
      needle: needleM ? needleM[1].trim() : '',
      start,
      end,
    });
  }
  return out;
}

function compactLine(p: GtdProposal, action: ResolveAction, now: Date): string {
  const mark =
    action === 'adopt' ? '✅ 已採用' : action === 'reject' ? '❌ 已拒絕' : '✅ 已手動處理';
  const y = now.getFullYear();
  const m = `${now.getMonth() + 1}`.padStart(2, '0');
  const d = `${now.getDate()}`.padStart(2, '0');
  return `- ${p.date} — ${p.agent} — ${p.title} ${p.ask} → ${mark}（${y}-${m}-${d} kanban-gtd）`;
}

function bumpUpdated(text: string, now: Date): string {
  const y = now.getFullYear();
  const m = `${now.getMonth() + 1}`.padStart(2, '0');
  const d = `${now.getDate()}`.padStart(2, '0');
  const stamp = `${y}-${m}-${d}`;
  if (/^updated:\s*/m.test(text)) return text.replace(/^updated:\s*.*$/m, `updated: ${stamp}`);
  return text;
}

export function resolveProposalText(
  text: string,
  proposal: GtdProposal,
  action: ResolveAction,
  now = new Date()
): string {
  const lines = text.split(/\r?\n/);
  const kept = lines.slice(0, proposal.start).concat(lines.slice(proposal.end));
  while (kept.length > proposal.start && kept[proposal.start] === '') kept.splice(proposal.start, 1);
  let next = kept.join('\n');
  const logLine = compactLine(proposal, action, now);
  if (/^## Processed log\s*$/m.test(next)) {
    next = next.replace(/^(## Processed log\s*)$/m, `$1\n${logLine}`);
  } else {
    next = `${next.replace(/\s*$/, '')}\n\n## Processed log\n${logLine}\n`;
  }
  return bumpUpdated(next, now);
}

/** Drop a wrapping **title** pair so adopted cards are not bold. */
export function stripTitleBold(title: string): string {
  return title.replace(/^(\*\*)(.+?)(\*\*)/, '$2');
}

export function cardMarkdown(card: ProposalCard): string {
  const title = stripTitleBold(card.title.replace(/^- \[[ x]\]\s*/, ''));
  if (card.source) return `${title}\nSource: ${card.source}`;
  return title;
}
