import test from 'node:test';
import assert from 'node:assert/strict';
import { hostMatches, isPrivateIp, normalizeInputUrl } from '../utils/url.js';

test('normalizeInputUrl upgrades public URLs to HTTPS and removes fragments', () => {
  const parsed = normalizeInputUrl('http://example.com/watch?v=123#comments');
  assert.equal(parsed.protocol, 'https:');
  assert.equal(parsed.hash, '');
  assert.equal(parsed.hostname, 'example.com');
  assert.equal(parsed.search, '?v=123');
});

test('normalizeInputUrl trims surrounding whitespace', () => {
  const parsed = normalizeInputUrl('  https://www.youtube.com/watch?v=dQw4w9WgXcQ  ');
  assert.equal(parsed.href, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
});

test('normalizeInputUrl rejects non-HTTP protocols and malformed values', () => {
  for (const value of ['ftp://example.com/file', 'javascript:alert(1)', '/relative/path', 'not a url']) {
    assert.throws(() => normalizeInputUrl(value), (error) => error.code === 'INVALID_URL', value);
  }
});

test('normalizeInputUrl rejects credentials, unusual ports, and control characters', () => {
  assert.throws(
    () => normalizeInputUrl('https://user:pass@example.com/video'),
    (error) => error.code === 'INVALID_URL',
  );
  assert.throws(
    () => normalizeInputUrl('https://example.com:8443/video'),
    (error) => error.code === 'INVALID_URL',
  );
  assert.throws(
    () => normalizeInputUrl('https://example.com/video\u0000'),
    (error) => error.code === 'INVALID_URL',
  );
});

test('normalizeInputUrl enforces a maximum URL length', () => {
  const longUrl = `https://example.com/${'a'.repeat(2100)}`;
  assert.throws(() => normalizeInputUrl(longUrl), (error) => error.code === 'INVALID_URL');
});

test('hostMatches only matches exact normalized hosts', () => {
  assert.equal(hostMatches('www.youtube.com', ['youtube.com', 'www.youtube.com']), true);
  assert.equal(hostMatches('WWW.YOUTUBE.COM', ['www.youtube.com']), true);
  assert.equal(hostMatches('youtube.com.', ['youtube.com']), true);
  assert.equal(hostMatches('evil-youtube.com', ['youtube.com']), false);
  assert.equal(hostMatches('youtube.com.evil.test', ['youtube.com']), false);
});

test('isPrivateIp identifies private, loopback, link-local, and invalid addresses', () => {
  const privateAddresses = [
    '0.0.0.0',
    '10.1.2.3',
    '100.64.0.1',
    '127.0.0.1',
    '169.254.169.254',
    '172.16.0.1',
    '172.31.255.255',
    '192.168.1.1',
    '224.0.0.1',
    '::1',
    '::',
    'fc00::1',
    'fd12:3456::1',
    'fe80::1',
    '::ffff:127.0.0.1',
    '::ffff:7f00:1',
    '64:ff9b::7f00:1',
    '2002:7f00:1::',
    '2001:db8::1',
    'not-an-ip',
  ];
  for (const address of privateAddresses) {
    assert.equal(isPrivateIp(address), true, address);
  }

  for (const address of ['8.8.8.8', '1.1.1.1', '172.32.0.1', '2606:4700:4700::1111']) {
    assert.equal(isPrivateIp(address), false, address);
  }
});
