import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findTodayLaneIndex, todayFaceTitle } from './today';

test('findTodayLaneIndex matches the Today list only', () => {
  assert.equal(findTodayLaneIndex(['Inbox', 'Today', 'Next']), 1);
  assert.equal(findTodayLaneIndex(['Today — focus', 'Next']), 0);
  assert.equal(findTodayLaneIndex(['Inbox', 'Next']), -1);
});

test('todayFaceTitle drops meta and tags', () => {
  assert.equal(
    todayFaceTitle('SmarTone 續約 *(服務號碼)* #life #bills'),
    'SmarTone 續約'
  );
  assert.equal(todayFaceTitle('Kiddy architecture & security upgrade'), 'Kiddy architecture & security upgrade');
});
