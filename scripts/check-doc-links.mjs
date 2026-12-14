/* global console, process */
// Checks that every relative markdown link in AGENTS.md and .trinity/docs/
// points at a file that exists. Usage: node scripts/check-doc-links.mjs
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const docsDir = join(root, '.trinity', 'docs');

function markdownFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...markdownFiles(path));
    else if (entry.name.endsWith('.md')) out.push(path);
  }
  return out;
}

function stripCode(text) {
  return text
    .replace(/^(```|~~~)[\s\S]*?^\1.*$/gm, '')
    .replace(/`[^`\n]*`/g, '');
}

const files = [join(root, 'AGENTS.md'), ...markdownFiles(docsDir)];
const missing = [];
let checked = 0;

for (const file of files) {
  let text;
  try {
    text = stripCode(readFileSync(file, 'utf8'));
  } catch (err) {
    missing.push(`${relative(root, file)}: ${err.message}`);
    continue;
  }
  for (const match of text.matchAll(/\[[^\]]*\]\(([^)]*)\)/g)) {
    const written = match[1].trim();
    const target = written.split(/\s/)[0];
    if (target === '' || target.startsWith('#')) continue;
    if (/^(https?:|mailto:)/i.test(target)) continue;
    const path = target.split('#')[0].split('?')[0];
    if (path === '') continue;
    checked += 1;
    let decoded;
    try {
      decoded = decodeURI(path);
    } catch {
      missing.push(`${relative(root, file)} -> ${target}`);
      continue;
    }
    if (!existsSync(resolve(dirname(file), decoded))) {
      missing.push(`${relative(root, file)} -> ${target}`);
    }
  }
}

if (missing.length > 0) {
  console.error(`Broken doc links (${missing.length}):`);
  for (const line of missing) console.error(line);
  process.exit(1);
}
console.log(`OK: ${checked} relative links in ${files.length} files resolve.`);
