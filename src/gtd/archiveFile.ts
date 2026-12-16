import { laneHeadWord } from './proposals';

export const DEFAULT_ARCHIVE_FILE = '1 - Projects/GTD/GTD ARCHIVES.md';

export function normalizeArchivePath(raw: string): string {
  let p = (raw || '').trim().replace(/^\/+/, '').replace(/\\/g, '/');
  if (!p) return '';
  if (!/\.md$/i.test(p)) p += '.md';
  return p;
}

export function archiveFilePath(raw: unknown): string {
  return normalizeArchivePath(String(raw ?? ''));
}

export function isArchiveLaneTitle(title: string): boolean {
  return laneHeadWord(title) === 'archive';
}

export function itemMarkdown(titleRaw: string, checkChar: string, useTab = true): string {
  const indent = useTab ? '\n\t' : '\n    ';
  const body = (titleRaw || '').trim().replace(/(?:\r\n|\n)/g, indent);
  const mark = checkChar == null || checkChar === '' ? ' ' : checkChar;
  return `- [${mark}] ${body}`;
}

export function mergeArchiveFile(existing: string, cardLines: string[]): string {
  const cards = cardLines.filter((line) => line && line.trim());
  if (!cards.length) return existing;
  const block = cards.join('\n');
  const trimmed = (existing || '').replace(/^\uFEFF/, '');
  if (!trimmed.trim()) return `${block}\n`;
  return `${block}\n${trimmed.replace(/^\n+/, '')}`;
}


