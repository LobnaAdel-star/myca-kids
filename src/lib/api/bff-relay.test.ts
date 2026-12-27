import assert from 'node:assert/strict';
import test from 'node:test';
import {
  blockedRoot,
  carriesUpload,
  forwardRequestHeaders,
  maxRelayBodyBytes,
  readBodyWithinLimit,
  relayResponseHeaders,
  SMALL_RELAY_BODY_BYTES,
  upstreamPath,
} from './bff-relay.ts';

test('a relayed svg or html body is sandboxed, a json one is left alone', () => {
  const svg = relayResponseHeaders(new Headers({ 'content-type': 'image/svg+xml' }));
  assert.equal(svg.get('content-security-policy'), "sandbox; default-src 'none'");
  assert.equal(svg.get('x-content-type-options'), 'nosniff');

  const html = relayResponseHeaders(new Headers({ 'content-type': 'text/html; charset=utf-8' }));
  assert.equal(html.get('content-security-policy'), "sandbox; default-src 'none'");

  const json = relayResponseHeaders(new Headers({ 'content-type': 'application/json' }));
  assert.equal(json.get('content-security-policy'), null);
});

test('upstream path drops dot segments and re-encodes', () => {
  assert.equal(upstreamPath(['courses', '..', 'دورة', '.', '']), '/courses/%D8%AF%D9%88%D8%B1%D8%A9');
});

test('request headers keep range hints, strip credentials and encoding', () => {
  const incoming = new Headers({
    range: 'bytes=0-1048575',
    'if-range': '"etag"',
    'sec-fetch-dest': 'empty',
    accept: 'application/json',
    cookie: 'session=1',
    authorization: 'Bearer forged',
    'accept-encoding': 'gzip, deflate, br, zstd',
    origin: 'https://example.test',
    'x-forwarded-for': '1.2.3.4',
    host: 'example.test',
  });

  const headers = forwardRequestHeaders(incoming);
  assert.equal(headers.get('range'), 'bytes=0-1048575');
  assert.equal(headers.get('if-range'), '"etag"');
  assert.equal(headers.get('sec-fetch-dest'), 'empty');
  assert.equal(headers.get('accept'), 'application/json');
  for (const name of ['cookie', 'authorization', 'accept-encoding', 'origin', 'x-forwarded-for', 'host']) {
    assert.equal(headers.has(name), false, name);
  }
});

test('unencoded responses relay content-length and range headers', () => {
  const headers = relayResponseHeaders(
    new Headers({
      'content-type': 'application/pdf',
      'content-length': '1048576',
      'content-range': 'bytes 0-1048575/5242880',
      'accept-ranges': 'bytes',
      'set-cookie': 'a=b',
      connection: 'keep-alive',
      'transfer-encoding': 'chunked',
    }),
  );

  assert.equal(headers.get('content-length'), '1048576');
  assert.equal(headers.get('content-range'), 'bytes 0-1048575/5242880');
  assert.equal(headers.get('accept-ranges'), 'bytes');
  assert.equal(headers.get('content-type'), 'application/pdf');
  for (const name of ['set-cookie', 'connection', 'transfer-encoding']) {
    assert.equal(headers.has(name), false, name);
  }
});

test('encoded responses drop content-length and content-encoding', () => {
  const headers = relayResponseHeaders(
    new Headers({ 'content-type': 'application/json', 'content-length': '120', 'content-encoding': 'gzip' }),
  );

  assert.equal(headers.has('content-length'), false);
  assert.equal(headers.has('content-encoding'), false);
  assert.equal(headers.get('content-type'), 'application/json');
});

test('identity content-encoding counts as unencoded', () => {
  const headers = relayResponseHeaders(
    new Headers({ 'content-length': '42', 'content-encoding': 'identity' }),
  );

  assert.equal(headers.get('content-length'), '42');
  assert.equal(headers.has('content-encoding'), false);
});

test('the forbidden roots are read from the segments that go upstream', () => {
  for (const path of [
    ['admin', 'users'],
    ['ADMIN', 'users'],
    ['%61dmin', 'users'],
    ['admin%2Fusers'],
    ['', 'admin', 'users'],
    ['.', 'admin', 'users'],
    ['', '.', 'admin', 'users'],
    ['mcp', 'tools'],
    ['%6dcp', 'tools'],
  ]) {
    assert.equal(blockedRoot(path), true, JSON.stringify(path));
  }
});

test('ordinary paths are not blocked', () => {
  for (const path of [
    ['courses'],
    ['courses', 'ccna'],
    ['auth', 'me'],
    ['admin-ish'],
    ['administrator'],
    [],
    ['', ''],
  ]) {
    assert.equal(blockedRoot(path), false, JSON.stringify(path));
  }
});

function bodyRequest(chunks: string[], headers: Record<string, string> = {}): Request {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(new TextEncoder().encode(chunk));
      controller.close();
    },
  });

  return new Request('https://example.test/api/bff/courses', { method: 'POST', body: stream, duplex: 'half', headers } as RequestInit);
}

test('a body under the cap is relayed whole', async () => {
  const body = await readBodyWithinLimit(bodyRequest(['abcd', 'efg']), 1024);

  assert.notEqual(body, null);
  assert.equal(await (body as Blob).text(), 'abcdefg');
});

test('a declared length over the cap is refused without reading', async () => {
  const request = bodyRequest(['x'], { 'content-length': '2048' });

  assert.equal(await readBodyWithinLimit(request, 1024), null);
});

test('a body that grows past the cap while it is read is refused', async () => {
  assert.equal(await readBodyWithinLimit(bodyRequest(['aaaa', 'bbbb']), 6), null);
});

test('only the routes that carry a file are held to the session rule', () => {
  for (const path of [['uploads'], ['media'], ['courses', '5', 'submissions'], ['media', '9']]) {
    assert.equal(carriesUpload(path), true, JSON.stringify(path));
  }
  for (const path of [['courses'], ['auth', 'login'], ['contact'], ['media']]) {
    assert.equal(carriesUpload(path), path.join('/') === 'media', JSON.stringify(path));
  }
});

test('a route that carries no file is held to the small ceiling', async () => {
  const request = new Request('https://example.test/api/bff/courses', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: 'x'.repeat(SMALL_RELAY_BODY_BYTES + 1),
  });

  assert.equal(await readBodyWithinLimit(request, SMALL_RELAY_BODY_BYTES), null);
  assert.ok(SMALL_RELAY_BODY_BYTES < maxRelayBodyBytes());
});
