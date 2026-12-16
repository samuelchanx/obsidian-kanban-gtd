import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prependEntities, appendEntities } from './data';
import { Nestable } from '../types';

function node(id: string, children: Nestable[] = []): Nestable {
  return { id, type: 'n', accepts: [], children, data: { title: id } };
}

test('prependEntities with a 1-length path unshifts onto the board (new columns)', () => {
  const board = node('board', [node('today', [node('old')]), node('next')]);
  const card = node('learn-rust');
  const next = prependEntities(board, [1], [card]);
  assert.equal(next.children[0].id, 'learn-rust');
  assert.equal(next.children[1].id, 'today');
  assert.equal(next.children[2].id, 'next');
});

test('prependEntities with a 2-length path unshifts into the lane', () => {
  const board = node('board', [node('today', [node('old')]), node('next', [node('existing')])]);
  const card = node('learn-rust');
  const next = prependEntities(board, [1, 0], [card]);
  assert.equal(next.children[0].id, 'today');
  assert.equal(next.children[1].id, 'next');
  assert.equal(next.children[1].children[0].id, 'learn-rust');
  assert.equal(next.children[1].children[1].id, 'existing');
});

test('appendEntities with a 1-length path pushes onto the board', () => {
  const board = node('board', [node('today'), node('next')]);
  const card = node('learn-rust');
  const next = appendEntities(board, [1], [card]);
  assert.equal(next.children[2].id, 'learn-rust');
});
