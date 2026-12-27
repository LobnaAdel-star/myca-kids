import test from 'node:test';
import assert from 'node:assert/strict';
import { isMainSitePath, MAIN_SITE_URL, mainSiteHref } from './main-site.ts';

test('main-site paths are matched whole, with their children only where the route has them', () => {
  for (const path of ['/privacy', '/profile', '/profile/courses', '/bundles/a/b']) assert.equal(isMainSitePath(path), true, path);
  for (const path of ['/', '/kids', '/privacy-kids', '/privacy/x', '/profiles', '/checkout']) assert.equal(isMainSitePath(path), false, path);
});

test('only site-relative links are moved to the main site', () => {
  assert.equal(mainSiteHref('/terms'), `${MAIN_SITE_URL}/terms`);
  assert.equal(mainSiteHref('https://example.com/a'), 'https://example.com/a');
  assert.equal(mainSiteHref('//example.com/a'), '//example.com/a');
});
