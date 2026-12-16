import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  cardMarkdown,
  findDestLaneIndex,
  laneInsertPath,
  laneMatchesDest,
  parsePendingProposals,
  resolveProposalText,
  stripTitleBold,
  suggestedCol,
} from './proposals';

const SAMPLE = `---
updated: 2026-11-01
---

## Entries

## 2026-10-31 — Nicol — GCP idle VM
- **Status:** pending
- **Ask:** add
- **Where:** new card，建議 Next 欄
- **Proposal:** '- [ ] **GCP idle VM** *(meta)* #gcp' + Source: scan
- **Why:** cheap
- **Resolved:** —

## 2026-11-01 — bot — already done
- **Status:** processed
- **Ask:** add
- **Where:** Inbox
- **Proposal:** '- [ ] skip me'
- **Resolved:** yes

## Processed log
- old
`;

test('parsePendingProposals keeps only pending entries', () => {
  const pending = parsePendingProposals(SAMPLE);
  assert.equal(pending.length, 1);
  assert.equal(pending[0].title, 'GCP idle VM');
  assert.equal(pending[0].ask, 'add');
  assert.equal(pending[0].suggestedCol, 'next');
  assert.equal(pending[0].cards[0].title, '**GCP idle VM** *(meta)* #gcp');
  assert.equal(pending[0].cards[0].source, 'scan');
});

test('resolveProposalText splices the entry into Processed log', () => {
  const pending = parsePendingProposals(SAMPLE)[0];
  const next = resolveProposalText(SAMPLE, pending, 'adopt', new Date('2026-11-30T12:00:00'));
  assert.equal(parsePendingProposals(next).length, 0);
  assert.match(next, /✅ 已採用/);
  assert.match(next, /updated: 2026-11-30/);
  assert.ok(next.indexOf('## 2026-10-31 — Nicol — GCP idle VM') === -1);
});

test('suggestedCol and laneMatchesDest', () => {
  assert.equal(suggestedCol('提議 Inbox 欄'), 'inbox');
  assert.equal(suggestedCol('Focus max 6'), 'focus');
  assert.equal(laneMatchesDest('Next', 'next'), true);
  assert.equal(laneMatchesDest('Focus — money line this week (max 6)', 'focus'), true);
  assert.equal(laneMatchesDest('Waiting', 'inbox'), false);
  assert.equal(laneMatchesDest('**Learn Rust — Comprehensive** #dev<br>Source: x', 'next'), false);
});

test('findDestLaneIndex skips mystery columns and lands on Next', () => {
  const titles = [
    '**Learn Rust — Comprehensive Rust** #learning<br>Source: roadmap',
    '**投標準備：路德會沙崙學校** #tender<br>Source: skoltend',
    'Today',
    'Next',
    'Inbox',
  ];
  assert.equal(findDestLaneIndex(titles, 'next'), 3);
  assert.equal(findDestLaneIndex(titles, 'inbox'), 4);
  assert.equal(findDestLaneIndex(titles, 'doing'), 3);
  assert.equal(findDestLaneIndex(['Today', 'Inbox'], 'waiting'), -1);
});

test('laneInsertPath is 2 long so prependItems puts a card in the lane', () => {
  assert.deepEqual(laneInsertPath(3), [3, 0]);
});

test('cardMarkdown keeps source as body', () => {
  assert.equal(cardMarkdown({ title: 'Hello', source: 'note' }), 'Hello\nSource: note');
});

test('cardMarkdown strips wrapping title bold', () => {
  assert.equal(stripTitleBold('**GCP idle VM** *(meta)* #gcp'), 'GCP idle VM *(meta)* #gcp');
  assert.equal(
    cardMarkdown({ title: '**GCP idle VM** *(meta)* #gcp', source: 'scan' }),
    'GCP idle VM *(meta)* #gcp\nSource: scan'
  );
});
