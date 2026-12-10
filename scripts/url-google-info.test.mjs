import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractPageInfo, parseTargetUrl } from './url-google-info.mjs';

test('extracts title, description, canonical, robots and og/twitter tags', () => {
  const html = `
    <html><head>
      <title>Hello &amp; Welcome</title>
      <meta name="description" content="A short &quot;summary&quot;">
      <meta name="robots" content="index,follow">
      <link rel="canonical" href="https://example.com/a">
      <meta property="og:title" content="OG title">
      <meta name="twitter:card" content="summary">
    </head></html>`;
  const info = extractPageInfo(html);
  assert.equal(info.title, 'Hello & Welcome');
  assert.equal(info.description, 'A short "summary"');
  assert.equal(info.robots, 'index,follow');
  assert.equal(info.canonical, 'https://example.com/a');
  assert.deepEqual(info.openGraph, { title: 'OG title' });
  assert.deepEqual(info.twitter, { card: 'summary' });
});

test('collects JSON-LD types, including nested and array @type values', () => {
  const html = `
    <script type="application/ld+json">
      {"@type": "VideoObject", "author": {"@type": "Person"}, "hasPart": [{"@type": ["Clip", "Thing"]}]}
    </script>
    <script type="application/ld+json">{ broken json</script>`;
  assert.deepEqual(extractPageInfo(html).jsonLdTypes, ['VideoObject', 'Person', 'Clip', 'Thing']);
});

test('missing tags yield nulls and empty collections', () => {
  const info = extractPageInfo('<html><body>no head</body></html>');
  assert.equal(info.title, null);
  assert.equal(info.description, null);
  assert.equal(info.canonical, null);
  assert.deepEqual(info.jsonLdTypes, []);
});

test('parseTargetUrl accepts http and https only', () => {
  assert.equal(parseTargetUrl('https://example.com/x').hostname, 'example.com');
  assert.equal(parseTargetUrl('http://example.com').protocol, 'http:');
  assert.throws(() => parseTargetUrl(undefined), /Missing URL/);
  assert.throws(() => parseTargetUrl('not a url'), /Not a valid URL/);
  assert.throws(() => parseTargetUrl('ftp://example.com/file'), /Only http and https/);
});
