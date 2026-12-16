import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  archiveFilePath,
  isArchiveLaneTitle,
  itemMarkdown,
  mergeArchiveFile,
  normalizeArchivePath,
} from './archiveFile';

test('normalizeArchivePath adds .md and strips slashes', () => {
  assert.equal(normalizeArchivePath('1 - Projects/GTD/GTD ARCHIVES'), '1 - Projects/GTD/GTD ARCHIVES.md');
  assert.equal(normalizeArchivePath('/1 - Projects/GTD/GTD ARCHIVES.md'), '1 - Projects/GTD/GTD ARCHIVES.md');
  assert.equal(normalizeArchivePath('   '), '');
  assert.equal(archiveFilePath(undefined), '');
});

test('itemMarkdown indents body lines like a kanban card', () => {
  assert.equal(itemMarkdown('Buy milk', 'x'), '- [x] Buy milk');
  assert.equal(
    itemMarkdown('Title\nSource: note', ' '),
    '- [ ] Title\n\tSource: note'
  );
});

test('mergeArchiveFile prepends newest cards', () => {
  const existing = '- [x] old card\n';
  const next = mergeArchiveFile(existing, ['- [x] new card']);
  assert.equal(next, '- [x] new card\n- [x] old card\n');
  assert.equal(mergeArchiveFile('', ['- [x] only']), '- [x] only\n');
  assert.equal(mergeArchiveFile(existing, []), existing);
});

test('isArchiveLaneTitle matches Archive columns only', () => {
  assert.equal(isArchiveLaneTitle('Archive'), true);
  assert.equal(isArchiveLaneTitle('Archive (99)'), true);
  assert.equal(isArchiveLaneTitle('Next'), false);
});
