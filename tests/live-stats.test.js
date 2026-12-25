import test from 'node:test';
import assert from 'node:assert/strict';
import { hasLiveFields, isGitHubTitle, refreshLiveFields } from '../lib/live-stats.js';

const NOW = new Date('2027-03-01T12:00:00Z');
const STATS = {
  publicRepos: 21,
  stars: 40,
  starsLoaded: true,
  followers: 35,
  following: 30,
  createdAt: '2024-12-16T22:27:49Z',
  uptime: '2 years, 2 months, 13 days'
};

const refreshOne = (key, value, stats = STATS) =>
  refreshLiveFields([{ key, value }], stats, NOW)[0].value;

test('refreshLiveFields updates the rows Studio generates', () => {
  assert.equal(refreshOne('Repos', '18 | Stars: 16'), '21 | Stars: 40');
  assert.equal(refreshOne('Repos:', '18 | Stars: 16'), '21 | Stars: 40');
  assert.equal(refreshOne('Followers', '28 | Following: 27'), '35 | Following: 30');
  assert.equal(refreshOne('Uptime', '2 years, 0 months, 9 days'), '2 years, 2 months, 13 days');
});

test('refreshLiveFields leaves hand-written rows alone', () => {
  const fields = [
    { key: 'OS', value: 'Windows 11' },
    { key: 'Kernel', value: 'just a software engineering student' },
    { key: 'Repos', value: '42 {Contributed: 78} | Stars: 156' },
    { key: 'Repos', value: 'too many' },
    { key: 'Followers', value: '28 Followers' },
    { key: 'Contest', value: '18 | Stars: 16' },
    { key: 'Uptime', value: '99.99%' },
    { key: '', value: '' },
    { key: 'SECTION: GitHub Stats', value: 'GitHub Stats' }
  ];
  assert.deepEqual(refreshLiveFields(fields, STATS, NOW), fields);
  assert.equal(hasLiveFields(fields), false);
  assert.equal(hasLiveFields([...fields, { key: 'Repos', value: '1 | Stars: 0' }]), true);
});

test('refreshLiveFields keeps an uptime that cannot be the account age', () => {
  // The user's own age, longer than the account has existed.
  assert.equal(refreshOne('Uptime', '22 years, 3 months, 12 days'), '22 years, 3 months, 12 days');
  // Would have been copied before GitFetch existed.
  assert.equal(refreshOne('Uptime', '0 years, 5 months, 1 day'), '0 years, 5 months, 1 day');
  assert.equal(
    refreshOne('Uptime', '2 years, 0 months, 9 days', { ...STATS, createdAt: undefined }),
    '2 years, 0 months, 9 days'
  );
});

test('refreshLiveFields accepts the approximate uptime format used before v1.3.0', () => {
  // Same algorithm as the first release: 365-day years, 30-day months.
  const legacyUptime = (createdAt, copiedAt) => {
    const days = Math.floor((new Date(copiedAt) - new Date(createdAt)) / 86400000);
    return `${Math.floor(days / 365)} years, ${Math.floor((days % 365) / 30)} months, ${days % 30} days`;
  };
  for (const createdAt of ['2008-02-29T00:00:00Z', '2015-07-01T00:00:00Z', '2024-12-16T22:27:49Z']) {
    for (let day = 0; day < 150; day++) {
      const copiedAt = new Date(Date.UTC(2026, 6, 22 + day));
      const value = legacyUptime(createdAt, copiedAt);
      assert.equal(refreshOne('Uptime', value, { ...STATS, createdAt, uptime: 'LIVE' }), 'LIVE', value);
    }
  }
});

test('refreshLiveFields keeps config values for numbers it does not have', () => {
  const fields = [
    { key: 'Repos', value: '18 | Stars: 16' },
    { key: 'Followers', value: '28 | Following: 27' }
  ];
  assert.deepEqual(refreshLiveFields(fields, null, NOW), fields);
  assert.equal(refreshOne('Repos', '18 | Stars: 16', { ...STATS, stars: 0, starsLoaded: false }), '21 | Stars: 16');
  assert.equal(refreshOne('Followers', '28 | Following: 27', { ...STATS, followers: undefined }), '28 | Following: 27');
});

test('isGitHubTitle only trusts "<user>@github"', () => {
  assert.equal(isGitHubTitle('alice@github', 'alice'), true);
  assert.equal(isGitHubTitle(' Alice@GitHub ', 'alice'), true);
  assert.equal(isGitHubTitle('alice@laptop', 'alice'), false);
  assert.equal(isGitHubTitle('bob@github', 'alice'), false);
  assert.equal(isGitHubTitle('alice@github', null), false);
});
