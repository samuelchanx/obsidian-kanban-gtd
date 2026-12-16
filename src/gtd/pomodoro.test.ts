import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BREAK_MS,
  WORK_MS,
  applyAction,
  countFor,
  countTotal,
  emptyPomodoro,
  formatRemaining,
  hydratePomodoro,
  pomodoroTitle,
  startWork,
  tick,
  todayKey,
} from './pomodoro';

test('formatRemaining pads seconds', () => {
  assert.equal(formatRemaining(0), '0:00');
  assert.equal(formatRemaining(65_000), '1:05');
});

test('startWork and tick complete into a break', () => {
  const t0 = Date.parse('2026-11-30T10:00:00');
  let s = startWork(emptyPomodoro(), 'Write tests', t0);
  assert.equal(s.phase, 'work');
  const mid = tick(s, t0 + 60_000);
  assert.equal(mid.completed, null);
  assert.ok(mid.state.remainingMs < WORK_MS);
  const done = tick(s, t0 + WORK_MS + 10);
  assert.equal(done.completed, 'work');
  assert.equal(done.state.phase, 'break');
  assert.equal(countFor(done.state, 'Write tests', t0), 1);
  assert.equal(done.state.remainingMs, BREAK_MS);
});

test('pause freezes remaining time', () => {
  const t0 = 1_000_000;
  let s = startWork(emptyPomodoro(), 'Card', t0);
  s = applyAction(s, 'pause', t0 + 5_000);
  assert.equal(s.paused, true);
  assert.equal(s.remainingMs, WORK_MS - 5_000);
  const later = tick(s, t0 + 50_000);
  assert.equal(later.state.remainingMs, WORK_MS - 5_000);
});

test('todayKey is local YYYY-MM-DD', () => {
  assert.match(todayKey(), /^\d{4}-\d{2}-\d{2}$/);
});

test('pomodoroTitle uses the first line only', () => {
  assert.equal(pomodoroTitle('Kiddy upgrade\n- notes'), 'Kiddy upgrade');
  assert.equal(pomodoroTitle(''), '');
});

test('completed work bumps the task count and stop keeps it', () => {
  const t0 = Date.parse('2026-12-03T10:00:00');
  const title = 'Mun tung follow-up';
  let s = startWork(emptyPomodoro(), title, t0);
  s = tick(s, t0 + WORK_MS + 1).state;
  assert.equal(countFor(s, title, t0), 1);
  assert.equal(countTotal(s, title), 1);
  s = applyAction(s, 'stop', t0 + WORK_MS + 2);
  assert.equal(s.phase, 'idle');
  assert.equal(countFor(s, title, t0), 1);
  const hydrated = hydratePomodoro(JSON.parse(JSON.stringify(s)));
  assert.equal(countFor(hydrated, title, t0), 1);
  assert.equal(countFor(hydrated, 'other card', t0), 0);
});
