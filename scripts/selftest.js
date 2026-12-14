#!/usr/bin/env node
/* Self-test the evidence helpers against a throwaway fixture. No dependencies. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { sha, allFiles, writeManifest, verifyManifest, scanSecrets, byteCheck } = require('../harness/evidence');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'proof-orchestra-evidence-'));
try {
  fs.mkdirSync(path.join(dir, 'nested'));
  fs.writeFileSync(path.join(dir, 'a.txt'), 'alpha\n');
  fs.writeFileSync(path.join(dir, 'nested', 'b.csv'), 'id,name\n1,test\n');
  fs.writeFileSync(path.join(dir, 'clean.txt'), 'no credentials here\n');
  fs.writeFileSync(path.join(dir, 'sample.pdf'), '%PDF-1.4\n%%EOF\n');
  fs.writeFileSync(path.join(dir, 'secret.txt'), 'password = "hunter2"\n');

  const files = allFiles(dir);
  assert.strictEqual(files.length, 5, 'allFiles should find every file');
  assert.strictEqual(sha(path.join(dir, 'a.txt')).length, 64, 'sha should be 64 hex chars');

  const manifest = writeManifest(dir);
  assert.strictEqual(manifest.entries, 5, 'manifest should include every non-manifest file');
  assert.deepStrictEqual(verifyManifest(dir), { ok: true, entries: 5, bad: [] }, 'clean manifest must verify');

  fs.appendFileSync(path.join(dir, 'a.txt'), 'tampered\n');
  const broken = verifyManifest(dir);
  assert.strictEqual(broken.ok, false, 'tampered file must fail verification');
  assert.ok(broken.bad.some(b => b.reason === 'hash mismatch or missing'), 'tamper reason must be explicit');

  const hits = scanSecrets(dir);
  assert.ok(hits.some(h => h.file === 'secret.txt'), 'secret scan must catch a password');
  assert.ok(!hits.some(h => h.file === 'clean.txt'), 'secret scan must not flag a clean file');

  const csv = byteCheck(path.join(dir, 'nested', 'b.csv'));
  assert.strictEqual(csv.type, 'text/csv');
  assert.strictEqual(csv.ok, true);
  const pdf = byteCheck(path.join(dir, 'sample.pdf'));
  assert.strictEqual(pdf.type, 'pdf');
  assert.strictEqual(pdf.ok, true);

  console.log(`OK: evidence helpers passed manifest, tamper, secret-scan, and byte-check tests (${dir}).`);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
