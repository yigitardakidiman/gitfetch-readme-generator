import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_HEADER_TITLE, isPlaceholderUser, usernameFromTitle } from '../lib/header-title.js';

test('usernameFromTitle reads the part before "@"', () => {
  assert.equal(usernameFromTitle('alice@github'), 'alice');
  assert.equal(usernameFromTitle(' alice @laptop'), 'alice');
  assert.equal(usernameFromTitle('alice'), 'alice');
});

test('usernameFromTitle returns nothing for placeholder or blank titles', () => {
  for (const title of [DEFAULT_HEADER_TITLE, 'Username@laptop', '', '   ', '@github', undefined, null]) {
    assert.equal(usernameFromTitle(title), '', String(title));
  }
  assert.equal(isPlaceholderUser('username'), true);
  assert.equal(isPlaceholderUser('username2'), false);
  assert.equal(isPlaceholderUser(null), false);
});
