import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');

function walkHtml(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkHtml(p));
    else if (entry.name.endsWith('.html')) results.push(p);
  }
  return results;
}

if (!fs.existsSync(DIST_DIR)) {
  console.error('dist/ directory not found. Run npm run build first.');
  process.exit(1);
}

const htmlFiles = walkHtml(DIST_DIR);
let checkedLinks = 0;
let brokenLinks = 0;
const brokenList = [];

for (const file of htmlFiles) {
  const rel = path.relative(DIST_DIR, file).replace(/\\/g, '/');
  const html = fs.readFileSync(file, 'utf8');
  const hrefs = [...html.matchAll(/href="([^"]+)"/gi)].map((m) => m[1]);

  for (const rawHref of hrefs) {
    if (
      !rawHref.startsWith('/') ||
      rawHref.startsWith('//') ||
      rawHref.startsWith('/_astro/')
    ) {
      continue;
    }
    const cleanPath = rawHref.split('#')[0].split('?')[0];
    if (!cleanPath) continue;
    checkedLinks++;

    const asFile = path.join(DIST_DIR, cleanPath.slice(1));
    const asIndex = path.join(DIST_DIR, cleanPath.slice(1), 'index.html');
    const exists =
      (fs.existsSync(asFile) && fs.statSync(asFile).isFile()) ||
      fs.existsSync(asIndex);

    if (!exists) {
      brokenLinks++;
      brokenList.push(`${rel} -> ${rawHref}`);
    }
  }
}

if (brokenLinks > 0) {
  console.error(`Found ${brokenLinks} broken internal link(s):`);
  for (const item of brokenList.slice(0, 40)) {
    console.error(`  - ${item}`);
  }
  process.exit(1);
}

console.log(`Internal link check passed: ${checkedLinks} internal links verified across ${htmlFiles.length} HTML files, 0 broken.`);
