#!/usr/bin/env node
/* ProofOrchestra Mission Control — read-only local server.
   Zero dependencies. Binds 127.0.0.1 only. No writes, no secrets, no external resources. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(process.env.PROOF_ROOT || process.argv[2] || path.join(__dirname, '..', 'audit', 'proof-campaign'));
const UI = __dirname;
const PORT = Number(process.env.PROOF_DASH_PORT || 8787);
const TOKEN = process.env.PROOF_DASH_TOKEN || '';

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
  '.pdf': 'application/pdf', '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.sha256': 'text/plain; charset=utf-8' };
const ALLOWED = new Set(Object.keys(MIME));

function guard(base, rel) {
  const p = path.resolve(base, rel || '.');
  if (p !== base && !p.startsWith(base + path.sep)) throw new Error('path escape denied');
  return p;
}
const readText = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return ''; } };
const readJson = (p) => { try { return JSON.parse(readText(p)); } catch { return null; } };
const exists = (p) => { try { fs.accessSync(p); return true; } catch { return false; } };

function walk(dir, maxDepth = 3, depth = 0, out = []) {
  if (depth > maxDepth || !exists(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, maxDepth, depth + 1, out);
    else out.push(p);
  }
  return out;
}

const SECRET_RE = /(csrf[_-]?token|csrf[_-]?hash)["':=\s]+[A-Za-z0-9]{16,}|password["':=\s]+[^\s,"']{4,}|(api[_-]?key|secret|bearer)["':=\s]+[A-Za-z0-9_\-]{12,}/i;

function asCases(report) {
  if (Array.isArray(report)) return report;
  const c = report?.cases ?? report?.results;
  if (Array.isArray(c)) return c;
  if (c && typeof c === 'object') return Object.values(c);
  return [];
}

function verdictsOf(report) {
  const v = { PASS: 0, FAIL: 0, BLOCKED: 0, 'NOT TESTED': 0 };
  const cases = asCases(report);
  for (const c of cases) {
    const verdict = String(c.verdict || c.status || '').toUpperCase();
    if (verdict in v) v[verdict] += 1;
  }
  return v;
}

function buildState() {
  // Targeted discovery only — never walk evidence/ directories (keeps state fast).
  const manifestFiles = [], reportFiles = [], sweepFiles = [];
  const waves = [];
  for (const d of fs.readdirSync(ROOT, { withFileTypes: true })) {
    if (!d.isDirectory() || !/^wave-\d+(?:-fix)?$/.test(d.name)) continue;
    const waveDir = path.join(ROOT, d.name);
    const auditors = [];
    for (const a of fs.readdirSync(waveDir, { withFileTypes: true })) {
      if (!a.isDirectory()) continue;
      const lane = path.join(waveDir, a.name);
      const reportFile = path.join(lane, 'report.json');
      const manifestFile = path.join(lane, 'manifest.sha256');
      if (exists(reportFile)) reportFiles.push(reportFile);
      if (exists(manifestFile)) manifestFiles.push(manifestFile);
      for (const sub of fs.readdirSync(lane, { withFileTypes: true })) {
        if (sub.isDirectory() && /sweep/i.test(sub.name)) {
          const summary = path.join(lane, sub.name, 'summary.json');
          if (exists(summary)) sweepFiles.push(summary);
        }
      }
      const report = exists(reportFile) ? readJson(reportFile) : null;
      auditors.push({
        id: a.name,
        report: exists(reportFile) || exists(path.join(lane, 'report.md')),
        manifest: exists(path.join(lane, 'manifest.sha256')),
        verdicts: verdictsOf(report),
      });
    }
    waves.push({ name: d.name, auditors });
  }
  waves.sort((a, b) => a.name.localeCompare(b.name));

  // signatures from final report
  const finalText = readText(path.join(ROOT, 'final', 'FINAL-REPORT.md'));
  const certified = /CERTIFIED LIVE-READY/i.test(finalText);
  const sigNames = [...finalText.matchAll(/\*\*([^*]+):\s*CERTIFIED\*\*/gi)].map(m => m[1].trim().toLowerCase());
  const has = (needle) => sigNames.some(n => n.includes(needle));
  const signatures = {
    orchestrator: /lead/i.test(finalText) && certified,
    chief: /chief/i.test(finalText) && certified,
    solo: has('solo'),
    wiz: has('wiz'),
    goldie: has('goldie'),
    nova: has('nova') || /nova/i.test(finalText), // optional HCI lane
  };
  const unanimous = ['orchestrator', 'chief', 'solo', 'wiz', 'goldie'].every(k => signatures[k]);

  // sweep
  const sweepRaw = sweepFiles.map(readJson).filter(Boolean).pop();
  const sweep = { total: sweepRaw?.total ?? 0, flagged: sweepRaw?.flagged ?? 0, source: sweepFiles.length ? path.basename(path.dirname(sweepFiles[sweepFiles.length - 1])) : null };

  // cleanup / baseline
  const cleanupText = readText(path.join(ROOT, 'final', 'cleanup-report.md'));
  const residueZero = /0 residue|zero residue|0 hits|SCAN_DONE/i.test(cleanupText) && !/residue:\s*[1-9]/i.test(cleanupText);
  const baseline = readText(path.join(ROOT, 'final', 'evidence', 'baseline-counts.txt')).split(/\r?\n/).filter(Boolean).slice(0, 12);

  // evidence wall from manifests
  const evidence = [];
  for (const m of manifestFiles) {
    if (evidence.length >= 120) break;
    const lane = path.basename(path.dirname(m));
    const wave = path.basename(path.dirname(path.dirname(m)));
    // Cap rows per manifest: the wall only renders 80, and per-row stat calls dominate latency.
    for (const line of readText(m).split(/\r?\n/).slice(0, 30)) {
      const hit = line.match(/^([a-f0-9]{64})\s{2}(.+)$/);
      if (!hit) continue;
      const [, hash, rel] = hit;
      const ext = path.extname(rel).toLowerCase();
      if (!ALLOWED.has(ext) || !/\.(png|jpg|jpeg|json|txt|md|pdf)$/i.test(rel)) continue;
      let full;
      try { full = guard(path.dirname(m), rel); } catch { continue; }
      if (!exists(full)) continue;
      const body = /\.(json|txt|md)$/i.test(rel) ? readText(full) : '';
      evidence.push({ file: path.relative(ROOT, full).replace(/\\/g, '/'), hash, wave, lane, kind: ext.slice(1), secret: SECRET_RE.test(body) });
    }
  }
  // de-duplicate and prioritise screenshots
  const seen = new Set();
  const unique = evidence.filter(e => !seen.has(e.file) && seen.add(e.file));
  unique.sort((a, b) => (a.kind === 'png' ? -1 : 1) - (b.kind === 'png' ? -1 : 1));

  // security proof counts from all reports
  const security = { csrf: { PASS: 0, FAIL: 0 }, role: { PASS: 0, FAIL: 0 }, injection: { PASS: 0, FAIL: 0 }, notFound: { PASS: 0, FAIL: 0 }, exports: { PASS: 0, FAIL: 0 } };
  for (const f of reportFiles) {
    const rep = readJson(f) || {};
    for (const c of asCases(rep)) {
      const text = JSON.stringify(c).toLowerCase();
      const key = /csrf|token/.test(text) ? 'csrf' : /role|permission|denial|denied/.test(text) ? 'role'
        : /inject|sql|xss/.test(text) ? 'injection' : /404|not.found/.test(text) ? 'notFound'
        : /export|csv|xlsx|pdf|download/.test(text) ? 'exports' : null;
      if (!key) continue;
      const verdict = String(c.verdict || c.status || '').toUpperCase();
      if (verdict === 'PASS') security[key].PASS += 1;
      if (verdict === 'FAIL') security[key].FAIL += 1;
    }
  }

  // fixes
  const fixes = [];
  const fixRoot = path.join(ROOT, 'fixes');
  if (exists(fixRoot)) for (const d of fs.readdirSync(fixRoot, { withFileTypes: true })) {
    if (d.isDirectory() && /^FIX-\d+/.test(d.name)) {
      const fx = path.join(fixRoot, d.name);
      fixes.push({ name: d.name, files: walk(fx, 2).length, hasDeploy: walk(fx, 2).some(f => /deploy/i.test(path.basename(f))) });
    }
  }
  fixes.sort((a, b) => a.name.localeCompare(b.name));

  const gate = {
    unanimous,
    sweepClean: sweep.flagged === 0,
    residueZero,
    baselineRestored: baseline.length > 0,
  };
  gate.open = Object.values(gate).every(Boolean);

  return {
    generatedAt: new Date().toISOString(),
    root: path.basename(ROOT),
    brand: 'ProofOrchestra',
    tagline: 'Browser proof or it didn’t happen.',
    certified,
    signatures,
    gate,
    roles: [
      { id: 'orchestrator', label: 'Orchestrator', status: signatures.orchestrator ? 'signed' : 'missing' },
      { id: 'chief-auditor', label: 'Chief Auditor', status: signatures.chief ? 'signed' : 'missing' },
      { id: 'project-monitor', label: 'Project Monitor', status: waves.length ? 'active' : 'idle' },
      { id: 'coordinator-manager', label: 'Coordinator', status: fixes.length ? 'active' : 'idle' },
      { id: 'rule-enforcer', label: 'Rule Enforcer', status: gate.residueZero ? 'active' : 'idle' },
      { id: 'team-coordinator', label: 'Team Coordinator', status: waves.length ? 'active' : 'idle' },
      { id: 'solo', label: 'Solo · Functional', status: signatures.solo ? 'signed' : waves.length ? 'active' : 'idle' },
      { id: 'wiz', label: 'Wiz · Adversarial', status: signatures.wiz ? 'signed' : waves.length ? 'active' : 'idle' },
      { id: 'goldie', label: 'Goldie · Evidence', status: signatures.goldie ? 'signed' : waves.length ? 'active' : 'idle' },
      { id: 'nova', label: 'Nova · HCI', status: signatures.nova ? 'signed' : 'idle' },
    ],
    waves,
    evidence: unique.slice(0, 80),
    sweep,
    cleanup: { residueZero, baseline },
    security,
    fixes,
  };
}

const CSP = "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const p = url.pathname;
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') { res.writeHead(405).end('read-only'); return; }
  if (TOKEN && req.headers['x-proof-token'] !== TOKEN) { res.writeHead(401).end('unauthorized'); return; }

  try {
    if (p === '/api/state') {
      const payload = JSON.stringify(buildState());
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      res.end(payload);
      return;
    }
    if (p === '/api/evidence') {
      const target = guard(ROOT, url.searchParams.get('file') || '');
      const ext = path.extname(target).toLowerCase();
      if (!ALLOWED.has(ext)) { res.writeHead(400).end('extension denied'); return; }
      res.writeHead(200, { 'content-type': MIME[ext] });
      fs.createReadStream(target).pipe(res);
      return;
    }
    const rel = p === '/' ? 'index.html' : decodeURIComponent(p).replace(/^\//, '');
    const target = guard(UI, rel);
    const ext = path.extname(target).toLowerCase();
    if (!ALLOWED.has(ext)) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[ext] });
    fs.createReadStream(target).pipe(res);
  } catch (e) {
    res.writeHead(403, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: String(e.message) }));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`ProofOrchestra Mission Control → http://127.0.0.1:${PORT}`);
  console.log(`Campaign root: ${ROOT}`);
  console.log(`Token gate: ${TOKEN ? 'on' : 'off (loopback only)'}`);
});
