import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  cardMatchesFilter,
  chipFilterCount,
  collectBoardTags,
  countSinkable,
  defaultFilterState,
  filterIsActive,
  normalizeTag,
  parsePinnedTags,
  shouldSkipSinkLane,
  sinkDoneItems,
} from './boardFilter';

test('parsePinnedTags splits and strips hashes', () => {
  assert.deepEqual(parsePinnedTags('admin, #life trading'), ['admin', 'life', 'trading']);
  assert.deepEqual(parsePinnedTags(''), []);
});

test('cardMatchesFilter hideDone, quadrant, tags, and query', () => {
  const card = {
    checked: true,
    titleSearch: 'pay rent #admin #q1',
    tags: ['#admin', '#Q1'],
  };

  assert.equal(cardMatchesFilter(card, { ...defaultFilterState(), hideDone: true }), false);
  assert.equal(cardMatchesFilter({ ...card, checked: false }, { ...defaultFilterState(), hideDone: true }), true);
  assert.equal(cardMatchesFilter(card, { ...defaultFilterState(), quadrant: 'Q1' }), true);
  assert.equal(cardMatchesFilter(card, { ...defaultFilterState(), quadrant: 'Q2' }), false);
  assert.equal(cardMatchesFilter(card, { ...defaultFilterState(), tags: ['admin'] }), true);
  assert.equal(cardMatchesFilter(card, { ...defaultFilterState(), tags: ['trading'] }), false);
  assert.equal(cardMatchesFilter(card, { ...defaultFilterState(), q: 'rent' }), true);
  assert.equal(cardMatchesFilter(card, { ...defaultFilterState(), q: 'invoice' }), false);
});

test('collectBoardTags puts pinned first and drops quadrants', () => {
  const tags = collectBoardTags(
    [
      ['#admin', '#Q1'],
      ['#life', '#admin', '#trading'],
      ['#bills'],
    ],
    ['admin', 'life', 'trading', 'prop', 'bills']
  );
  assert.deepEqual(tags.slice(0, 4), ['admin', 'life', 'trading', 'bills']);
  assert.equal(tags.includes('q1'), false);
});

test('sinkDoneItems keeps relative order and no-ops when none done', () => {
  const items = [
    { id: 'a', checked: false },
    { id: 'b', checked: true },
    { id: 'c', checked: false },
    { id: 'd', checked: true },
  ];
  assert.deepEqual(
    sinkDoneItems(items).map((i) => i.id),
    ['a', 'c', 'b', 'd']
  );
  const open = [{ id: 'a', checked: false }];
  assert.equal(sinkDoneItems(open), open);
});

test('shouldSkipSinkLane skips habits, done, complete lanes', () => {
  assert.equal(shouldSkipSinkLane('Daily Habits'), true);
  assert.equal(shouldSkipSinkLane('Done'), true);
  assert.equal(shouldSkipSinkLane('Next'), false);
  assert.equal(shouldSkipSinkLane('Inbox', true), true);
});

test('countSinkable ignores skipped lanes', () => {
  const n = countSinkable([
    {
      title: 'Next',
      items: [
        { checked: true },
        { checked: false },
      ],
    },
    {
      title: 'Daily Habits',
      items: [{ checked: true }],
    },
  ]);
  assert.equal(n, 1);
});

test('chipFilterCount ignores search text', () => {
  assert.equal(chipFilterCount(defaultFilterState()), 0);
  assert.equal(chipFilterCount({ ...defaultFilterState(), q: 'rent' }), 0);
  assert.equal(
    chipFilterCount({ ...defaultFilterState(), quadrant: 'Q1', tags: ['admin', 'life'], hideDone: true }),
    4
  );
});

test('filterIsActive and normalizeTag', () => {
  assert.equal(filterIsActive(defaultFilterState()), false);
  assert.equal(filterIsActive({ ...defaultFilterState(), hideDone: true }), true);
  assert.equal(normalizeTag('#Admin'), 'admin');
});
