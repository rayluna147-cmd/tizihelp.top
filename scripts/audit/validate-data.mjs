import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const BRANDS_DIR = path.join(ROOT, 'src', 'data', 'brands', 'records');
const CONTENT_DIR = path.join(ROOT, 'src', 'content');

const requiredBrandFields = [
  'brandId',
  'brandName',
  'slug',
  'aliases',
  'description',
  'plans',
  'monthlyPrice',
  'annualPrice',
  'traffic',
  'trafficCycle',
  'routes',
  'protocols',
  'nodeRegions',
  'platforms',
  'ipTypes',
  'streamingSupport',
  'aiCompatibility',
  'performance',
  'affiliateUrl',
  'officialWebsite',
  'sourceRecords',
  'verificationStatus',
  'lastUpdated',
];

let errors = 0;

// 1. Validate brand JSON files
const brandFiles = fs.readdirSync(BRANDS_DIR).filter((f) => f.endsWith('.json'));
const brandSlugs = new Set();
const brandIds = new Set();

for (const file of brandFiles) {
  const full = path.join(BRANDS_DIR, file);
  try {
    const data = JSON.parse(fs.readFileSync(full, 'utf8'));
    for (const field of requiredBrandFields) {
      if (!(field in data)) {
        console.error(`[BRAND ERROR] ${file} missing field: ${field}`);
        errors++;
      }
    }
    if (brandSlugs.has(data.slug)) {
      console.error(`[BRAND ERROR] Duplicate slug: ${data.slug}`);
      errors++;
    }
    brandSlugs.add(data.slug);
    if (brandIds.has(data.brandId)) {
      console.error(`[BRAND ERROR] Duplicate brandId: ${data.brandId}`);
      errors++;
    }
    brandIds.add(data.brandId);
    if (data.verificationStatus === 'pending_verification' && data.editorialRankEligible) {
      console.error(`[BRAND ERROR] ${file} is pending_verification but editorialRankEligible=true`);
      errors++;
    }
  } catch (err) {
    console.error(`[BRAND ERROR] Invalid JSON in ${file}: ${err.message}`);
    errors++;
  }
}

// 2. Validate content markdown files
function walkMd(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkMd(p));
    else if (entry.name.endsWith('.md') || entry.name.endsWith('.mdx')) results.push(p);
  }
  return results;
}

const mdFiles = walkMd(CONTENT_DIR);
const targetUrls = new Map();

for (const file of mdFiles) {
  const raw = fs.readFileSync(file, 'utf8');
  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fmMatch) {
    console.error(`[CONTENT ERROR] Missing frontmatter in ${path.relative(ROOT, file)}`);
    errors++;
    continue;
  }
  const fm = fmMatch[1];
  const urlMatch = fm.match(/^targetUrl:\s*["']?([^"'\r\n]+)["']?/m);
  if (!urlMatch) {
    console.error(`[CONTENT ERROR] Missing targetUrl in ${path.relative(ROOT, file)}`);
    errors++;
  } else {
    const u = urlMatch[1].trim();
    if (targetUrls.has(u)) {
      console.error(`[CONTENT ERROR] Duplicate targetUrl ${u} in ${path.relative(ROOT, file)} and ${targetUrls.get(u)}`);
      errors++;
    }
    targetUrls.set(u, path.relative(ROOT, file));
  }

  // Ensure no "liunx" typo in body
  const body = raw.slice(fmMatch[0].length);
  if (/\bliunx\b/i.test(body)) {
    console.error(`[CONTENT ERROR] Typo "liunx" found in body of ${path.relative(ROOT, file)}`);
    errors++;
  }
}

console.log(`Data validation summary: ${brandFiles.length} brand records, ${mdFiles.length} content articles, ${errors} error(s).`);
if (errors > 0) process.exit(1);
