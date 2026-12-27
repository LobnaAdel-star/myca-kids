import assert from 'node:assert/strict';
import test from 'node:test';
import { wpAutop } from './wp-autop.ts';

const CASES: Array<[string, string]> = [
  ['Hello world', '<p>Hello world</p>\n'],
  ['First line\nSecond line', '<p>First line<br />\nSecond line</p>\n'],
  ['<h2>Title</h2><p>Text</p>', '<h2>Title</h2>\n<p>Text</p>\n'],
  ['<ul><li>one</li><li>two</li></ul>', '<ul>\n<li>one</li>\n<li>two</li>\n</ul>\n'],
  ['<pre>  keep\n\n  this  </pre>', '<p><pre>  keep\n\n  this  </pre></p>\n'],
  ['a<br /><br />b', '<p>a</p>\n<p>b</p>\n'],
  ['  spaced   text  ', '<p>  spaced   text  </p>\n'],
  [
    '<figure><img src="x.png"><figcaption>cap</figcaption></figure>',
    '<figure><img src="x.png"><figcaption>cap</figcaption></figure>\n',
  ],
  ['<blockquote>quote</blockquote>', '<blockquote><p>quote</p></blockquote>\n'],
  ['line one\n\nline two', '<p>line one</p>\n<p>line two</p>\n'],
  // The shapes where `\s*` and `[^\S\n]*` would part company if the pipeline order ever moved:
  // a tab run, form feed and vertical tab, and whitespace next to two newlines.
  ['a\t\t\t\t\nb', '<p>a<br />\nb</p>\n'],
  ['a\f\v\nb', '<p>a<br />\nb</p>\n'],
  ['a  \n\n  b', '<p>a  </p>\n<p>  b</p>\n'],
];

// The shapes the editor actually stores: a heading over a paragraph, a list, a quote, a figure.
for (const [input, expected] of CASES) {
  test(`wpAutop keeps its output for ${JSON.stringify(input.slice(0, 24))}`, () => {
    assert.equal(wpAutop(input), expected);
  });
}

// `\s*\n` retried the whole run at every position, so a body with a long run of whitespace and no
// newline in it took seconds on the single Node thread. Linear is under a millisecond; the guard is
// generous enough not to be a benchmark, and the old expression took about thirteen seconds.
test('a long run of whitespace does not take seconds', () => {
  const started = Date.now();
  wpAutop(' '.repeat(200_000));
  assert.ok(Date.now() - started < 1000, 'wpAutop is still quadratic on whitespace');
});
