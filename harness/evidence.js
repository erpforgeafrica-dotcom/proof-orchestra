#!/usr/bin/env node
/* Evidence helpers: manifest generation/verification, secret scrub, export byte-check. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const allFiles = (dir) => {
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else out.push(p);
    }
  };
  walk(dir);
  return out.sort();
};

function writeManifest(dir) {
  const lines = allFiles(dir)
    .filter(f => path.basename(f) !== 'manifest.sha256')
    .map(f => `${sha(f)}  ${path.relative(dir, f).replace(/\\/g, '/')}`);
  const file = path.join(dir, 'manifest.sha256');
  fs.writeFileSync(file, lines.join('\n') + '\n');
  return { entries: lines.length, file };
}

function verifyManifest(dir) {
  const file = path.join(dir, 'manifest.sha256');
  if (!fs.existsSync(file)) return { ok: false, reason: 'missing manifest' };
  const rows = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean);
  const bad = [];
  for (const row of rows) {
    const m = row.match(/^([a-f0-9]{64})  (.+)$/);
    if (!m) { bad.push({ row, reason: 'malformed' }); continue; }
    const f = path.join(dir, m[2]);
    if (!fs.existsSync(f) || sha(f) !== m[1]) bad.push({ row, reason: 'hash mismatch or missing' });
  }
  const actual = allFiles(dir).filter(f => path.basename(f) !== 'manifest.sha256').length;
  if (actual !== rows.length) bad.push({ reason: `count mismatch: manifest=${rows.length} files=${actual}` });
  return { ok: bad.length === 0, entries: rows.length, bad };
}

const SECRET_PATTERNS = [
  /(csrf[_-]?token|csrf[_-]?hash)["':=\s]+[A-Za-z0-9]{16,}/i,
  /password["':=\s]+[^\s,"']{4,}/i,
  /(api[_-]?key|secret|bearer)["':=\s]+[A-Za-z0-9_\-]{12,}/i,
  /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/, // scrub emails from evidence
];

function scanSecrets(dir) {
  const hits = [];
  for (const f of allFiles(dir)) {
    if (/\.(png|jpg|jpeg|gif|pdf|xlsx|zip)$/i.test(f)) continue;
    const text = fs.readFileSync(f, 'utf8');
    SECRET_PATTERNS.forEach((re, i) => { if (re.test(text)) hits.push({ file: path.relative(dir, f), pattern: i }); });
  }
  return hits;
}

function byteCheck(file) {
  const b = fs.readFileSync(file);
  const head = b.slice(0, 4).toString('latin1');
  let type = 'unknown';
  if (head.startsWith('%PDF')) type = 'pdf';
  else if (head.startsWith('PK')) type = 'xlsx/zip';
  else if (/^[\x09\x0a\x0d\x20-\x7e]/.test(head)) type = 'text/csv';
  return { file, bytes: b.length, type, sha256: sha(file), ok: b.length > 0 && type !== 'unknown' };
}

module.exports = { sha, allFiles, writeManifest, verifyManifest, scanSecrets, byteCheck };
