import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const SITE_ORIGIN = 'https://tizihelp.top';

function walkHtml(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkHtml(p));
    else if (entry.name.endsWith('.html')) results.push(p);
  }
  return results;
}

function decodeHtml(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function csvCell(val) {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

if (!fs.existsSync(DIST_DIR)) {
  console.error('dist/ directory not found. Run npm run build first.');
  process.exit(1);
}

// Load keyword-research.csv to map primary & secondary keywords to URLs
const kwMap = new Map();
const kwCsvPath = path.join(ROOT, 'docs', 'seo', 'keyword-research.csv');
if (fs.existsSync(kwCsvPath)) {
  const lines = fs.readFileSync(kwCsvPath, 'utf8').split(/\r?\n/).filter(Boolean).slice(1);
  for (const line of lines) {
    // Simple CSV split handling quoted fields
    const cols = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQ = !inQ;
      } else if (ch === ',' && !inQ) {
        cols.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    cols.push(cur);
    const keyword = (cols[0] || '').trim();
    const targetUrl = (cols[3] || '').trim();
    if (keyword && targetUrl) {
      if (!kwMap.has(targetUrl)) kwMap.set(targetUrl, []);
      kwMap.get(targetUrl).push(keyword);
    }
  }
}

const htmlFiles = walkHtml(DIST_DIR).sort();
const seenTitles = new Map();
const seenDescs = new Map();
const auditRows = [];
let errors = 0;
let warnings = 0;

for (const file of htmlFiles) {
  const rel = path.relative(DIST_DIR, file).replace(/\\/g, '/');
  if (rel === '404.html' || rel === '404/index.html') continue;

  const urlPath = rel === 'index.html' ? '/' : `/${rel.replace(/index\.html$/, '')}`;
  const fullUrl = `${SITE_ORIGIN}${urlPath}`;
  const html = fs.readFileSync(file, 'utf8');

  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeHtml(titleMatch[1]) : '';

  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
  const description = descMatch ? decodeHtml(descMatch[1]) : '';

  const canonMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i);
  const canonical = canonMatch ? canonMatch[1].trim() : '';

  const h1Matches = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => decodeHtml(m[1]));
  const h1 = h1Matches[0] || '';

  const pageErrors = [];

  if (!title) pageErrors.push('Missing <title>');
  if (!description) pageErrors.push('Missing meta description');
  if (h1Matches.length !== 1) pageErrors.push(`Expected 1 H1, found ${h1Matches.length}`);
  if (!canonical.startsWith(SITE_ORIGIN)) pageErrors.push(`Invalid canonical: ${canonical}`);
  if (canonical !== fullUrl) pageErrors.push(`Canonical mismatch (${canonical} != ${fullUrl})`);

  if (seenTitles.has(title)) {
    pageErrors.push(`Duplicate title with ${seenTitles.get(title)}`);
  } else if (title) {
    seenTitles.set(title, urlPath);
  }

  if (seenDescs.has(description)) {
    pageErrors.push(`Duplicate description with ${seenDescs.get(description)}`);
  } else if (description) {
    seenDescs.set(description, urlPath);
  }

  // Check JSON-LD validity
  const jsonLdMatches = [...html.matchAll(/<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  if (jsonLdMatches.length === 0) {
    pageErrors.push('Missing JSON-LD');
  } else {
    for (const m of jsonLdMatches) {
      try {
        JSON.parse(m[1]);
      } catch (e) {
        pageErrors.push(`Invalid JSON-LD: ${e.message}`);
      }
    }
  }

  // Check img alt attributes
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)];
  for (const im of imgs) {
    if (!/\balt="[^"]+"/i.test(im[0])) {
      pageErrors.push('Image missing non-empty alt');
    }
  }

  if (pageErrors.length > 0) {
    console.error(`[SEO ERROR] ${urlPath}: ${pageErrors.join('; ')}`);
    errors += pageErrors.length;
  }

  const kws = kwMap.get(fullUrl) || [];
  const primaryKw = kws[0] || (urlPath === '/' ? '2026机场推荐' : '');
  const secondaryKws = kws.slice(1, 6).join(' | ');

  auditRows.push([
    fullUrl,
    title,
    h1,
    description,
    canonical,
    primaryKw,
    secondaryKws,
    pageErrors.length === 0 ? 'PASS' : `FAIL: ${pageErrors.join('; ')}`,
  ]);
}

// Check robots.txt and sitemap-index.xml
const robotsPath = path.join(DIST_DIR, 'robots.txt');
const sitemapIndexPath = path.join(DIST_DIR, 'sitemap-index.xml');
const sitemapZeroPath = path.join(DIST_DIR, 'sitemap-0.xml');

if (!fs.existsSync(robotsPath)) {
  console.error('[SEO ERROR] Missing dist/robots.txt');
  errors++;
}
if (!fs.existsSync(sitemapIndexPath) || !fs.existsSync(sitemapZeroPath)) {
  console.error('[SEO ERROR] Missing sitemap-index.xml or sitemap-0.xml');
  errors++;
}

// Write docs/seo/title-audit.csv
const outCsvPath = path.join(ROOT, 'docs', 'seo', 'title-audit.csv');
fs.mkdirSync(path.dirname(outCsvPath), { recursive: true });
const header = ['URL', 'HTML Title', 'H1', 'Meta Description', 'Canonical', 'Primary Keyword', 'Secondary Keywords', 'Status'];
const csvLines = [header.map(csvCell).join(','), ...auditRows.map((r) => r.map(csvCell).join(','))];
fs.writeFileSync(outCsvPath, '\uFEFF' + csvLines.join('\n') + '\n', 'utf8');

console.log(`SEO audit summary: ${auditRows.length} pages audited, ${errors} error(s), ${warnings} warning(s).`);
console.log(`Wrote ${path.relative(ROOT, outCsvPath)}`);
if (errors > 0) process.exit(1);
