import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  computeGoalCountdown,
  computeGoalProgress,
  formatLocalIsoDate,
  isValidIsoDate,
  normalizeGoalNoteTarget,
  parseIsoDateUtcMs,
  readGoalBannerData,
} from './goalBanner';

test('parseIsoDateUtcMs validates strict YYYY-MM-DD and real calendar dates', () => {
  assert.notEqual(parseIsoDateUtcMs('2026-12-16'), null);
  assert.notEqual(parseIsoDateUtcMs(' 2024-02-29 '), null);
  assert.equal(parseIsoDateUtcMs('2026-02-29'), null);
  assert.equal(parseIsoDateUtcMs('2026-13-01'), null);
  assert.equal(parseIsoDateUtcMs('2026-04-31'), null);
  assert.equal(parseIsoDateUtcMs('12-16-2026'), null);
  assert.equal(parseIsoDateUtcMs(''), null);
  assert.equal(isValidIsoDate('2027-02-07'), true);
  assert.equal(isValidIsoDate('not-a-date'), false);
});

test('computeGoalCountdown handles upcoming, soon, due today, and overdue', () => {
  const now = new Date(2026, 11, 16, 14, 30, 0); // 2026-12-16 local

  const far = computeGoalCountdown('2027-02-07', now);
  assert.deepEqual(far, {
    daysRemaining: 53,
    label: '53d left · 2027-02-07',
    status: 'upcoming',
    deadline: '2027-02-07',
  });

  const soon = computeGoalCountdown('2026-12-20', now);
  assert.equal(soon?.daysRemaining, 4);
  assert.equal(soon?.status, 'soon');
  assert.equal(soon?.label, '4d left · 2026-12-20');

  const today = computeGoalCountdown('2026-12-16', now);
  assert.deepEqual(today, {
    daysRemaining: 0,
    label: 'Due today',
    status: 'today',
    deadline: '2026-12-16',
  });

  const overdue = computeGoalCountdown('2026-12-13', now);
  assert.deepEqual(overdue, {
    daysRemaining: -3,
    label: '3d overdue',
    status: 'overdue',
    deadline: '2026-12-13',
  });

  assert.equal(computeGoalCountdown('', now), null);
  assert.equal(computeGoalCountdown('2026-02-30', now), null);
});

test('computeGoalProgress computes clamped percentage and rejects invalid ranges', () => {
  const now = new Date(2026, 11, 16, 9, 0, 0); // 2026-12-16

  const mid = computeGoalProgress('2026-12-06', '2026-12-26', now);
  assert.deepEqual(mid, {
    percent: 50,
    elapsedDays: 10,
    totalDays: 20,
    isOverdue: false,
    isBeforeStart: false,
  });

  const before = computeGoalProgress('2026-12-20', '2026-12-30', now);
  assert.deepEqual(before, {
    percent: 0,
    elapsedDays: 0,
    totalDays: 10,
    isOverdue: false,
    isBeforeStart: true,
  });

  const after = computeGoalProgress('2026-12-01', '2026-12-11', now);
  assert.deepEqual(after, {
    percent: 100,
    elapsedDays: 10,
    totalDays: 10,
    isOverdue: true,
    isBeforeStart: false,
  });

  const sameDay = computeGoalProgress('2026-12-16', '2026-12-16', now);
  assert.deepEqual(sameDay, {
    percent: 100,
    elapsedDays: 0,
    totalDays: 0,
    isOverdue: false,
    isBeforeStart: false,
  });

  // Start after deadline -> invalid
  assert.equal(computeGoalProgress('2026-12-20', '2026-12-10', now), null);
  // Missing one side -> null
  assert.equal(computeGoalProgress('', '2026-12-20', now), null);
  assert.equal(computeGoalProgress('2026-12-01', '', now), null);
});

test('normalizeGoalNoteTarget strips wikilink brackets and aliases', () => {
  assert.equal(normalizeGoalNoteTarget('[[North Star]]'), 'North Star');
  assert.equal(normalizeGoalNoteTarget('[[Goals/Q1 North Star|Q1 Goal]]'), 'Goals/Q1 North Star');
  assert.equal(normalizeGoalNoteTarget('  Goals/Q1 North Star  '), 'Goals/Q1 North Star');
  assert.equal(normalizeGoalNoteTarget(''), '');
  assert.equal(normalizeGoalNoteTarget(undefined), '');
});

test('readGoalBannerData applies safe defaults for legacy data.json', () => {
  assert.deepEqual(readGoalBannerData(undefined), {
    enabled: true,
    title: '',
    subtitle: '',
    start: '',
    deadline: '',
    note: '',
    collapsed: false,
  });

  assert.deepEqual(
    readGoalBannerData({
      'gtd-goal-enabled': false,
      'gtd-goal-title': 'Launch MVP',
      'gtd-goal-subtitle': '10 paying users',
      'gtd-goal-start': '2026-12-01',
      'gtd-goal-deadline': '2027-02-07',
      'gtd-goal-note': '[[Launch MVP]]',
      'gtd-goal-collapsed': true,
    }),
    {
      enabled: false,
      title: 'Launch MVP',
      subtitle: '10 paying users',
      start: '2026-12-01',
      deadline: '2027-02-07',
      note: '[[Launch MVP]]',
      collapsed: true,
    }
  );
});

test('formatLocalIsoDate formats YYYY-MM-DD', () => {
  assert.equal(formatLocalIsoDate(new Date(2026, 0, 5)), '2026-01-05');
});
