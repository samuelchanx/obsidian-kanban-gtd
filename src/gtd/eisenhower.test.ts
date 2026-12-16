import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildEisenhower,
  itemQuadrant,
  quadLabel,
  setQuadrantInTitle,
  shouldScanEisenhowerLane,
  tagDisplayLabel,
} from './eisenhower';

test('itemQuadrant reads #Q tags', () => {
  assert.equal(itemQuadrant(['#admin', '#Q2']), 'Q2');
  assert.equal(itemQuadrant(['q1']), 'Q1');
  assert.equal(itemQuadrant(['life']), '');
});

test('quad labels are importance and urgency, not Q1-Q4', () => {
  assert.equal(quadLabel('Q1'), 'Urgent · Important');
  assert.equal(quadLabel('Q2'), 'Important');
  assert.equal(quadLabel('Q3'), 'Urgent');
  assert.equal(quadLabel('Q4'), 'Low');
  assert.equal(quadLabel('Q1', 'full'), 'Urgent and important — do now');
  assert.equal(tagDisplayLabel('#Q1')?.label, 'Urgent · Important');
  assert.equal(tagDisplayLabel('#life'), null);
  for (const q of ['Q1', 'Q2', 'Q3', 'Q4'] as const) {
    assert.equal(/Q[1-4]/i.test(quadLabel(q)), false);
    assert.equal(/Q[1-4]/i.test(quadLabel(q, 'full')), false);
  }
});

test('setQuadrantInTitle replaces an existing Q tag', () => {
  assert.equal(setQuadrantInTitle('Pay rent #Q3 #bills', 'Q1'), 'Pay rent #bills #Q1');
  assert.equal(setQuadrantInTitle('Pay rent #bills', 'Q2'), 'Pay rent #bills #Q2');
  assert.equal(setQuadrantInTitle('Pay rent #Q1', null), 'Pay rent');
});

test('buildEisenhower skips done cards and habit/done lanes', () => {
  const rows = buildEisenhower([
    {
      title: 'Today',
      items: [
        { item: 'a', checked: false, tags: ['#Q1'] },
        { item: 'b', checked: true, tags: ['#Q1'] },
        { item: 'c', checked: false, tags: ['#Q2'] },
      ],
    },
    { title: 'Daily Habits', items: [{ item: 'h', checked: false, tags: ['#Q1'] }] },
    { title: 'Done', items: [{ item: 'd', checked: false, tags: ['#Q3'] }] },
  ]);
  assert.deepEqual(
    rows.map((r) => r.item),
    ['a', 'c']
  );
});

test('shouldScanEisenhowerLane', () => {
  assert.equal(shouldScanEisenhowerLane('Today'), true);
  assert.equal(shouldScanEisenhowerLane('Daily Habits'), false);
  assert.equal(shouldScanEisenhowerLane('Archive'), false);
});
