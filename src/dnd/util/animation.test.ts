import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rafThrottle } from './animation';

function fakeWindow() {
  let nextId = 1;
  const pending = new Map<number, FrameRequestCallback>();
  return {
    pending,
    requestAnimationFrame(cb: FrameRequestCallback) {
      const id = nextId++;
      pending.set(id, cb);
      return id;
    },
    cancelAnimationFrame(id: number) {
      pending.delete(id);
    },
    flush() {
      const cbs = [...pending.values()];
      pending.clear();
      cbs.forEach((cb) => cb(0));
    },
  };
}

test('rafThrottle cancel drops a queued call so drag cannot restart after pointerup', () => {
  const win = fakeWindow();
  let n = 0;
  const fn = rafThrottle(win as unknown as Window, () => {
    n += 1;
  });
  fn();
  fn.cancel();
  win.flush();
  assert.equal(n, 0);
});

test('rafThrottle runs once per frame with the latest args', () => {
  const win = fakeWindow();
  const seen: number[] = [];
  const fn = rafThrottle(win as unknown as Window, (v: number) => {
    seen.push(v);
  });
  fn(1);
  fn(2);
  fn(3);
  win.flush();
  assert.deepEqual(seen, [3]);
});
