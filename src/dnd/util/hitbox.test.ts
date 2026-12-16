import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MAX_SORT_SHIFT_HEIGHT,
  capDimensions,
  capHitboxHeight,
  centerOfRectangle,
} from './hitbox';

test('centerOfRectangle uses maxY, not maxX', () => {
  const box = [10, 20, 50, 200] as const;
  const c = centerOfRectangle([...box]);
  assert.equal(c.x, 30);
  assert.equal(c.y, 110);
});

test('capHitboxHeight leaves short cards alone', () => {
  const box = [0, 0, 100, 40];
  assert.deepEqual(capHitboxHeight(box, 96, 20), box);
});

test('capHitboxHeight clamps a tall card around the pointer', () => {
  const box = [0, 0, 100, 2000];
  const capped = capHitboxHeight(box, 96, 500);
  assert.equal(capped[0], 0);
  assert.equal(capped[2], 100);
  assert.equal(capped[3] - capped[1], 96);
  assert.equal(capped[1], 500 - 48);
});

test('capDimensions never shifts neighbours by the full tall-card height', () => {
  const dims = capDimensions({ width: 272, height: 2400 }, MAX_SORT_SHIFT_HEIGHT);
  assert.equal(dims.width, 272);
  assert.equal(dims.height, MAX_SORT_SHIFT_HEIGHT);
  assert.equal(dims.height < 200, true);
});
