#!/usr/bin/env node
/* Verify install: file tree, frontmatter, IDs, and secret scan. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const problems = [];
const ok = [];

function frontmatter(file) {
  const text = fs.readFileSync(file, 'utf8');
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!m) { problems.push(`${file}: missing frontmatter`); return null; }
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (kv) fm[kv[1]] = kv[2].trim();
  }
  return fm;
}

const skillDirs = fs.readdirSync(path.join(root, 'skills'), { withFileTypes: true })
  .filter(e => e.isDirectory());
for (const d of skillDirs) {
  const id = d.name;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) problems.push(`skill id not kebab-case: ${id}`);
  const f = path.join(root, 'skills', id, 'SKILL.md');
  if (!fs.existsSync(f)) { problems.push(`missing ${f}`); continue; }
  const fm = frontmatter(f);
  if (!fm) continue;
  if (!fm.name) problems.push(`${id}: no name`);
  if (!fm.description) problems.push(`${id}: no description`);
  ok.push(`skill:${id}`);
}

const agentFiles = fs.readdirSync(path.join(root, 'agents')).filter(f => f.endsWith('.md'));
for (const f of agentFiles) {
  const fm = frontmatter(path.join(root, 'agents', f));
  if (!fm) continue;
  if (!fm.description) problems.push(`agent ${f}: no description`);
  if (!fm.mode) problems.push(`agent ${f}: no mode`);
  ok.push(`agent:${f.replace(/\.md$/, '')}`);
}

// secret scan (repo must be clean)
const secretRe = /(gho_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|ctai_[A-Za-z0-9]{20,}|BEGIN (RSA|OPENSSH|EC) PRIVATE KEY)/;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => {
  const p = path.join(d, e.name);
  return e.isDirectory() ? walk(p) : [p];
});
for (const f of walk(root)) {
  if (f.includes(`${path.sep}.git${path.sep}`)) continue;
  if (/\.(png|jpg|jpeg|gif|pdf|xlsx|zip)$/i.test(f)) continue;
  if (secretRe.test(fs.readFileSync(f, 'utf8'))) problems.push(`SECRET in ${path.relative(root, f)}`);
}

console.log(`OK: ${ok.length} definitions (${skillDirs.length} skills, ${agentFiles.length} agents)`);
if (problems.length) { console.error('PROBLEMS:\n' + problems.join('\n')); process.exit(1); }
console.log('Verification passed: no missing frontmatter, no secrets.');
