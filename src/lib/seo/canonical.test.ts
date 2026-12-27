import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SITE_URL, canonicalUrl } from './canonical.ts';

test('a canonical is the clean path on the site origin', () => {
  assert.equal(canonicalUrl('/'), SITE_URL);
  assert.equal(canonicalUrl('/blog'), `${SITE_URL}/blog`);
  assert.equal(canonicalUrl('/blog/'), `${SITE_URL}/blog`);
  assert.equal(canonicalUrl('privacy'), `${SITE_URL}/privacy`);
  assert.equal(canonicalUrl('/courses/ccna-course'), `${SITE_URL}/courses/ccna-course`);
});

test('a canonical never carries a query string or a fragment', () => {
  assert.equal(canonicalUrl('/blog?category=networks'), `${SITE_URL}/blog`);
  assert.equal(canonicalUrl('/blog#top'), `${SITE_URL}/blog`);
});
