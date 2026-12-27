import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clientIp,
  isPrivateAddress,
  // @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
} from './client-ip.ts';

// Anyone can send cf-connecting-ip, so it is only believed when the edge signed it with the shared
// secret. Without the secret the address is worked out the way it always was.
test('a forged cf-connecting-ip is ignored when no edge secret is configured', () => {
  const headers = new Headers({
    'cf-connecting-ip': '203.0.113.7',
    'x-forwarded-for': '198.51.100.1, 10.0.0.2',
    'x-real-ip': '192.0.2.9',
  });
  assert.equal(clientIp(headers, undefined), '198.51.100.1');
});

test('a forged cf-connecting-ip is ignored when the secret does not match', () => {
  const headers = new Headers({
    'cf-connecting-ip': '203.0.113.7',
    'x-edge-secret': 'not-the-secret',
    'x-forwarded-for': '198.51.100.1, 10.0.0.2',
  });
  assert.equal(clientIp(headers, 'the-real-secret'), '198.51.100.1');
});

test('cf-connecting-ip is the caller when the edge secret matches', () => {
  const headers = new Headers({
    'cf-connecting-ip': '203.0.113.7',
    'x-edge-secret': 'the-real-secret',
    'x-forwarded-for': '198.51.100.1, 10.0.0.2',
  });
  assert.equal(clientIp(headers, 'the-real-secret'), '203.0.113.7');
});

test('a loose IPv6 shape is not an address', () => {
  for (const candidate of ['::::', '1:2', 'fe80::1%eth0', '2001:db8:::1', '12345::1']) {
    const headers = new Headers({ 'cf-connecting-ip': candidate, 'x-edge-secret': 'the-real-secret' });
    assert.equal(clientIp(headers, 'the-real-secret'), null, candidate);
  }

  const headers = new Headers({ 'cf-connecting-ip': '2001:db8::1', 'x-edge-secret': 'the-real-secret' });
  assert.equal(clientIp(headers, 'the-real-secret'), '2001:db8::1');
});

test('a secret of the wrong length is refused like any other wrong secret', () => {
  const headers = new Headers({
    'cf-connecting-ip': '203.0.113.7',
    'x-edge-secret': 'short',
    'x-forwarded-for': '198.51.100.1',
  });
  assert.equal(clientIp(headers, 'a-much-longer-secret-value'), '198.51.100.1');
});

test('an edge address that is not an address is refused', () => {
  const headers = new Headers({
    'cf-connecting-ip': 'not-an-address',
    'x-edge-secret': 'the-real-secret',
  });
  assert.equal(clientIp(headers, 'the-real-secret'), null);
});

// Each hop appends, so the leftmost entry is the client's own claim: taking it lets a caller rotate
// the address the per-IP limit counts, or lock a known address out.
test('the rightmost public hop is the caller, not the leftmost claim', () => {
  const headers = new Headers({ 'x-forwarded-for': '1.2.3.4, 198.51.100.1, 10.0.0.2' });
  assert.equal(clientIp(headers), '198.51.100.1');
});

test('a chain of private hops yields no address', () => {
  assert.equal(clientIp(new Headers({ 'x-forwarded-for': '10.0.0.1, 192.168.1.9' })), null);
});

test('falls back to x-real-ip when it is public', () => {
  assert.equal(clientIp(new Headers({ 'x-real-ip': '192.0.2.9' })), '192.0.2.9');
  assert.equal(clientIp(new Headers({ 'x-real-ip': '10.0.0.9' })), null);
});

test('private ranges are recognised', () => {
  for (const address of ['10.1.2.3', '127.0.0.1', '192.168.0.5', '172.20.0.1', '169.254.1.1', '::1', 'fd00::1', 'fe80::1']) {
    assert.equal(isPrivateAddress(address), true, address);
  }
  assert.equal(isPrivateAddress('203.0.113.7'), false);
});

test('returns null when no client address is present', () => {
  assert.equal(clientIp(new Headers()), null);
});
