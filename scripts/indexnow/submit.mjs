#!/usr/bin/env node
/**
 * TiziHelp IndexNow submission script (Node.js ESM, zero external dependencies).
 *
 * Usage:
 *   INDEXNOW_KEY=<key> node scripts/indexnow/submit.mjs
 *   INDEXNOW_KEY=<key> node scripts/indexnow/submit.mjs --url https://tizihelp.top/airport/recommend/
 *   node scripts/indexnow/submit.mjs --dry-run
 *   node scripts/indexnow/submit.mjs --dry-run --url https://tizihelp.top/help/dns/
 *
 * Environment variables:
 *   INDEXNOW_KEY           Required for live submission. 8-128 char hex/alphanumeric key.
 *   INDEXNOW_HOST          Optional. Defaults to "tizihelp.top".
 *   INDEXNOW_KEY_LOCATION  Optional. Defaults to "https://<host>/<key>.txt".
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
const DEFAULT_HOST = 'tizihelp.top';
const DEFAULT_SITEMAP = 'dist/sitemap-0.xml';
const MAX_URLS_PER_BATCH = 10000;

function printHelp() {
  console.log(`
TiziHelp IndexNow Submitter

Usage:
  node scripts/indexnow/submit.mjs [options]

Options:
  --url <url>        Submit one or more specific URLs (may be repeated).
                     When omitted, URLs are parsed from the sitemap file.
  --sitemap <path>   Path to sitemap XML (default: ${DEFAULT_SITEMAP}).
  --dry-run          Print the payload and summary without sending HTTP requests.
  -h, --help         Show this help message.

Environment:
  INDEXNOW_KEY           IndexNow API key (required unless --dry-run is set).
  INDEXNOW_HOST          Site host (default: ${DEFAULT_HOST}).
  INDEXNOW_KEY_LOCATION  Key file URL (default: https://<host>/<key>.txt).
`.trim());
}

function parseArgs(argv) {
  const options = {
    urls: [],
    sitemapPath: DEFAULT_SITEMAP,
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      options.dryRun = true;
    } else if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--url') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) {
        throw new Error('Missing value for --url');
      }
      options.urls.push(value.trim());
      i += 1;
    } else if (arg.startsWith('--url=')) {
      const value = arg.slice('--url='.length).trim();
      if (!value) {
        throw new Error('Missing value for --url=');
      }
      options.urls.push(value);
    } else if (arg === '--sitemap') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) {
        throw new Error('Missing value for --sitemap');
      }
      options.sitemapPath = value.trim();
      i += 1;
    } else if (arg.startsWith('--sitemap=')) {
      const value = arg.slice('--sitemap='.length).trim();
      if (!value) {
        throw new Error('Missing value for --sitemap=');
      }
      options.sitemapPath = value;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return options;
}

function extractUrlsFromSitemap(sitemapPath) {
  const resolved = path.resolve(process.cwd(), sitemapPath);
  if (!fs.existsSync(resolved)) {
    throw new Error(
      `Sitemap file not found at "${resolved}". Run "npm run build" first or pass --url <url>.`,
    );
  }

  const xml = fs.readFileSync(resolved, 'utf8');
  const locRegex = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  const urls = [];
  let match = locRegex.exec(xml);
  while (match !== null) {
    const raw = match[1]
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
    urls.push(raw);
    match = locRegex.exec(xml);
  }
  return urls;
}

function validateAndDedupeUrls(rawUrls, expectedHost) {
  const seen = new Set();
  const valid = [];

  for (const raw of rawUrls) {
    let parsed;
    try {
      parsed = new URL(raw);
    } catch {
      console.warn(`[indexnow] Skipping invalid URL: ${raw}`);
      continue;
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      console.warn(`[indexnow] Skipping non-HTTP(S) URL: ${raw}`);
      continue;
    }

    if (parsed.host !== expectedHost) {
      console.warn(
        `[indexnow] Skipping URL on different host (${parsed.host} !== ${expectedHost}): ${raw}`,
      );
      continue;
    }

    const normalized = parsed.toString();
    if (!seen.has(normalized)) {
      seen.add(normalized);
      valid.push(normalized);
    }
  }

  return valid;
}

function chunkArray(items, chunkSize) {
  const chunks = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    chunks.push(items.slice(i, i + chunkSize));
  }
  return chunks;
}

async function submitBatch(payload) {
  const response = await fetch(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  const bodyText = await response.text();
  return {
    ok: response.status === 200 || response.status === 202,
    status: response.status,
    statusText: response.statusText,
    body: bodyText,
  };
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`[indexnow] Argument error: ${err.message}`);
    printHelp();
    process.exitCode = 1;
    return;
  }

  if (options.help) {
    printHelp();
    return;
  }

  const host = (process.env.INDEXNOW_HOST || DEFAULT_HOST).trim();
  let envKey = (process.env.INDEXNOW_KEY || '').trim();
  if (!envKey) {
    const publicDir = path.resolve(process.cwd(), 'public');
    if (fs.existsSync(publicDir)) {
      const keyFile = fs
        .readdirSync(publicDir)
        .find((f) => /^[a-f0-9]{32}\.txt$/i.test(f));
      if (keyFile) {
        envKey = fs.readFileSync(path.join(publicDir, keyFile), 'utf8').trim();
      }
    }
  }

  if (!envKey && !options.dryRun) {
    console.error(
      '[indexnow] Missing INDEXNOW_KEY environment variable. Set INDEXNOW_KEY before live submission, or pass --dry-run to preview locally.',
    );
    process.exitCode = 1;
    return;
  }

  const key = envKey || '<INDEXNOW_KEY_UNSET>';
  const keyLocation = (
    process.env.INDEXNOW_KEY_LOCATION || `https://${host}/${key}.txt`
  ).trim();

  let rawUrls;
  try {
    rawUrls =
      options.urls.length > 0
        ? options.urls
        : extractUrlsFromSitemap(options.sitemapPath);
  } catch (err) {
    console.error(`[indexnow] ${err.message}`);
    process.exitCode = 1;
    return;
  }

  const urlList = validateAndDedupeUrls(rawUrls, host);
  if (urlList.length === 0) {
    console.error('[indexnow] No valid URLs found to submit.');
    process.exitCode = 1;
    return;
  }

  const batches = chunkArray(urlList, MAX_URLS_PER_BATCH);

  console.log(
    `[indexnow] Host: ${host} | URLs: ${urlList.length} | Batches: ${batches.length} | Mode: ${options.dryRun ? 'DRY-RUN' : 'LIVE'}`,
  );

  if (!envKey && options.dryRun) {
    console.warn(
      '[indexnow] Note: INDEXNOW_KEY is not set; using placeholder in dry-run payload.',
    );
  }

  for (let idx = 0; idx < batches.length; idx += 1) {
    const batch = batches[idx];
    const payload = {
      host,
      key,
      keyLocation,
      urlList: batch,
    };

    if (options.dryRun) {
      console.log(
        `[indexnow] Dry-run batch ${idx + 1}/${batches.length} -> POST ${INDEXNOW_ENDPOINT}`,
      );
      console.log(JSON.stringify(payload, null, 2));
      continue;
    }

    try {
      const result = await submitBatch(payload);
      if (result.ok) {
        console.log(
          `[indexnow] Batch ${idx + 1}/${batches.length} accepted (HTTP ${result.status} ${result.statusText}, ${batch.length} URLs).`,
        );
      } else {
        console.error(
          `[indexnow] Batch ${idx + 1}/${batches.length} failed (HTTP ${result.status} ${result.statusText}).`,
        );
        if (result.body) {
          console.error(`[indexnow] Response body: ${result.body}`);
        }
        process.exitCode = 1;
        return;
      }
    } catch (err) {
      console.error(
        `[indexnow] Network error submitting batch ${idx + 1}/${batches.length}: ${err.message}`,
      );
      process.exitCode = 1;
      return;
    }
  }
}

main();
