#!/usr/bin/env node
// Prints the metadata Google reads from a public URL (title, description,
// canonical, robots, Open Graph, Twitter card, JSON-LD types) as JSON.
//
// Usage: npm run url:info -- "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
//
// This reads the page HTML only. It does not query Google Search results,
// which requires a paid SERP API.

import { pathToFileURL } from 'node:url';

const TIMEOUT_MS = 10_000;
const USER_AGENT = 'TranscriptAI-url-info/0.1 (metadata probe)';

function decodeEntities(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function attributes(tag) {
  const attrs = {};
  for (const match of tag.matchAll(/([a-zA-Z:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) {
    attrs[match[1].toLowerCase()] = decodeEntities(match[3] ?? match[4] ?? '');
  }
  return attrs;
}

/** Pure function: HTML string in, Google-relevant metadata out. */
export function extractPageInfo(html) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const info = {
    title: titleMatch ? decodeEntities(titleMatch[1]) : null,
    description: null,
    canonical: null,
    robots: null,
    openGraph: {},
    twitter: {},
    jsonLdTypes: [],
  };

  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const attrs = attributes(tag);
    const key = (attrs.name ?? attrs.property ?? '').toLowerCase();
    const value = attrs.content ?? null;
    if (value === null || !key) continue;
    if (key === 'description' && info.description === null) info.description = value;
    else if (key === 'robots' && info.robots === null) info.robots = value;
    else if (key.startsWith('og:')) info.openGraph[key.slice(3)] = value;
    else if (key.startsWith('twitter:')) info.twitter[key.slice(8)] = value;
  }

  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const attrs = attributes(tag);
    if ((attrs.rel ?? '').toLowerCase() === 'canonical' && info.canonical === null) {
      info.canonical = attrs.href ?? null;
    }
  }

  for (const block of html.matchAll(/<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      collectJsonLdTypes(JSON.parse(block[1]), info.jsonLdTypes);
    } catch {
      // Malformed JSON-LD is common; skip the block rather than fail the probe.
    }
  }
  info.jsonLdTypes = [...new Set(info.jsonLdTypes)];
  return info;
}

function collectJsonLdTypes(node, out) {
  if (Array.isArray(node)) {
    for (const item of node) collectJsonLdTypes(item, out);
    return;
  }
  if (node && typeof node === 'object') {
    const type = node['@type'];
    if (typeof type === 'string') out.push(type);
    else if (Array.isArray(type)) out.push(...type.filter((t) => typeof t === 'string'));
    for (const value of Object.values(node)) collectJsonLdTypes(value, out);
  }
}

/** Returns the http(s) URL, or throws a readable error. */
export function parseTargetUrl(input) {
  if (!input) throw new Error('Missing URL. Usage: npm run url:info -- "https://example.com"');
  let url;
  try {
    url = new URL(input);
  } catch {
    throw new Error(`Not a valid URL: ${input}`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`Only http and https URLs are supported: ${input}`);
  }
  return url;
}

async function main() {
  const url = parseTargetUrl(process.argv[2]?.trim());
  const response = await fetch(url, {
    headers: { 'user-agent': USER_AGENT, accept: 'text/html,application/xhtml+xml' },
    redirect: 'follow',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const html = await response.text();
  const info = extractPageInfo(html);

  console.log(
    JSON.stringify(
      {
        requestedUrl: url.href,
        finalUrl: response.url,
        status: response.status,
        contentType: response.headers.get('content-type'),
        ...info,
      },
      null,
      2,
    ),
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(`url:info failed: ${error.message}`);
    process.exitCode = 1;
  });
}
