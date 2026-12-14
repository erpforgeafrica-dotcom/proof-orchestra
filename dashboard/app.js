/* ProofOrchestra Mission Control — DOM-only rendering, no eval, no remote resources. */
'use strict';

const $ = (sel) => document.querySelector(sel);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = String(text);
  return n;
};
let state = null;
let cards = [];

async function load() {
  const res = await fetch('/api/state', { cache: 'no-store' });
  if (!res.ok) throw new Error('state ' + res.status);
  return res.json();
}

function stamp() {
  const d = state ? new Date(state.generatedAt) : new Date();
  $('#refreshed').textContent = 'refreshed ' + d.toLocaleTimeString();
}

function renderDoor() {
  const g = state.gate;
  const pill = $('#door-state');
  pill.className = 'pill ' + (g.open ? 'pill-good' : g.unanimous ? 'pill-warn' : 'pill-bad');
  pill.textContent = g.open ? 'CERTIFIED · OPEN' : g.unanimous ? 'GATES PENDING' : 'LOCKED';

  const seal = $('#seal');
  seal.classList.toggle('open', !!g.open);
  seal.setAttribute('aria-label', g.open ? 'Unanimity seal: open, all gates satisfied' : 'Unanimity seal: locked');
  $('#seal-glyph').textContent = g.open ? '\u{1F513}' : '\u{1F512}';
  $('#seal-caption').textContent = g.open ? 'CERTIFIED' : 'LOCKED';
  $('#seal-note').textContent = g.open
    ? 'Four signatures verified. Sweep clean. Residue zero. Baseline restored.'
    : 'Four auditors. One verdict. No shortcuts.';

  const labels = { orchestrator: 'Orchestrator', chief: 'Chief Auditor', solo: 'Solo', wiz: 'Wiz', goldie: 'Goldie', nova: 'Nova (optional)' };
  const sig = $('#signatures'); sig.replaceChildren();
  for (const [key, label] of Object.entries(labels)) {
    const signed = !!state.signatures[key];
    const row = el('div', 'sig' + (signed ? ' signed' : ''));
    row.append(el('span', 'mark'), el('span', '', label));
    row.setAttribute('aria-label', label + ': ' + (signed ? 'signed' : 'missing'));
    sig.append(row);
  }

  const gates = [
    ['Unanimous signatures', g.unanimous],
    ['Full-route sweep clean (' + state.sweep.flagged + ' flagged)', g.sweepClean],
    ['Zero test-data residue', g.residueZero],
    ['Baseline restored', g.baselineRestored],
  ];
  const list = $('#gate-list'); list.replaceChildren();
  for (const [label, ok] of gates) {
    const li = el('li', ok ? 'ok' : '');
    li.append(el('span', '', label), el('span', 'pill ' + (ok ? 'pill-good' : 'pill-bad'), ok ? 'PASS' : 'FAIL'));
    list.append(li);
  }
}

function renderGraph() {
  const graph = $('#graph'); graph.replaceChildren();
  for (const role of state.roles) {
    const cls = 'node' + (role.status === 'signed' ? ' signed' : role.status === 'active' ? ' active' : '') +
      (/^(solo|wiz|goldie|nova)$/.test(role.id) ? ' auditor' : '');
    const node = el('div', cls);
    node.append(el('b', '', role.label), el('small', '', role.status));
    node.setAttribute('title', role.id + ' — ' + role.status);
    graph.append(node);
  }
}

function renderHeatmap() {
  const table = $('#heatmap'); table.replaceChildren();
  const thead = el('thead'); const hr = el('tr');
  hr.append(el('th', '', 'Wave'));
  const ids = [...new Set(state.waves.flatMap(w => w.auditors.map(a => a.id)))].sort();
  for (const id of ids) hr.append(el('th', '', id));
  thead.append(hr); table.append(thead);

  const tbody = el('tbody');
  for (const wave of state.waves) {
    const tr = el('tr'); tr.append(el('td', '', wave.name));
    const byId = Object.fromEntries(wave.auditors.map(a => [a.id, a]));
    for (const id of ids) {
      const td = el('td'); const a = byId[id];
      if (!a || (!a.report && !a.manifest)) { td.append(el('span', 'missing', '—')); }
      else {
        const box = el('span', 'cell');
        for (const [key, cls] of [['PASS', 't-pass'], ['FAIL', 't-fail'], ['BLOCKED', 't-block'], ['NOT TESTED', 't-none']]) {
          if (a.verdicts[key]) box.append(el('span', 'tag ' + cls, key + ' ' + a.verdicts[key]));
        }
        if (!box.childNodes.length) box.append(el('span', 'tag t-none', 'no counts'));
        td.append(box);
      }
      tr.append(td);
    }
    tbody.append(tr);
  }
  table.append(tbody);
}

function renderWall() {
  const wall = $('#wall'); wall.replaceChildren(); cards = [];
  for (const item of state.evidence) {
    const card = el('article', 'card'); card.dataset.status = 'checking';
    const thumb = el('div', 'thumb');
    if (item.kind === 'png' || item.kind === 'jpg' || item.kind === 'jpeg' || item.kind === 'gif') {
      const img = el('img'); img.alt = item.file; img.loading = 'lazy';
      img.src = '/api/evidence?file=' + encodeURIComponent(item.file);
      thumb.append(img);
    } else {
      thumb.append(el('span', 'ext', '.' + item.kind));
    }
    const meta = el('div', 'meta');
    meta.append(el('span', 'name', item.file.split('/').pop()));
    meta.append(el('span', 'sub', item.wave + ' · ' + item.lane));
    meta.append(el('span', 'sub', item.hash.slice(0, 16) + '…'));
    const status = el('span', 'status checking', 'CHECKING');
    card.append(thumb, meta, status, el('div', 'chain'));
    card.setAttribute('aria-label', item.file + ' — awaiting hash verification');
    wall.append(card);
    cards.push({ node: card, status, item });
  }
  updateCounter();
}

async function sha256(blob) {
  const buf = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function setCard(entry, cls, text) {
  entry.status.className = 'status ' + cls;
  entry.status.textContent = text;
  entry.node.dataset.status = cls === 'verified' ? 'verified' : cls === 'secret' ? 'secret' : 'broken';
  entry.node.classList.toggle('broken', cls === 'broken');
  entry.node.setAttribute('aria-label', entry.item.file + ' — ' + text);
}

function updateCounter() {
  const verified = cards.filter(c => c.node.dataset.status === 'verified' || c.node.dataset.status === 'secret').length;
  $('#chain-counter').textContent = verified + ' / ' + cards.length + ' verified';
  $('#chain-counter').className = 'pill ' + (verified === cards.length && cards.length ? 'pill-good' : 'pill-bad');
}

async function verifyWall() {
  const btn = $('#reverify'); btn.setAttribute('aria-busy', 'true');
  for (const entry of cards) {
    const { node, status, item } = entry;
    status.className = 'status checking'; status.textContent = 'CHECKING'; node.dataset.status = 'checking';
    try {
      const res = await fetch('/api/evidence?file=' + encodeURIComponent(item.file) + '&v=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) throw new Error('fetch ' + res.status);
      const got = await sha256(await res.blob());
      if (got !== item.hash) setCard(entry, 'broken', 'BROKEN');
      else if (item.secret) setCard(entry, 'secret', 'SCRUB HIT');
      else setCard(entry, 'verified', 'VERIFIED');
    } catch (e) {
      setCard(entry, 'broken', 'MISSING');
    }
  }
  btn.removeAttribute('aria-busy');
  updateCounter();
  applyFilter();
}

let activeFilter = 'all';
function applyFilter() {
  for (const { node } of cards) {
    const s = node.dataset.status;
    node.classList.toggle('hidden', activeFilter !== 'all' && s !== activeFilter);
  }
}

function renderSecurity() {
  const box = $('#security'); box.replaceChildren();
  const labels = { csrf: 'CSRF / tokens', role: 'Role / denial', injection: 'Injection', notFound: '404 surface', exports: 'Exports' };
  for (const [key, label] of Object.entries(labels)) {
    const v = state.security[key] || { PASS: 0, FAIL: 0 };
    const m = el('div', 'metric' + (v.FAIL ? ' fail' : ''));
    m.append(el('b', '', String(v.PASS)), el('span', '', label + ' · ' + v.FAIL + ' fail'));
    box.append(m);
  }
}

function renderFixes() {
  const list = $('#fixes'); list.replaceChildren();
  if (!state.fixes.length) { list.append(el('li', '', 'No FIX bundles found')); return; }
  for (const f of state.fixes) {
    const li = el('li');
    li.append(el('b', '', f.name), el('small', '', f.files + ' artifacts · deploy ' + (f.hasDeploy ? 'recorded' : 'missing')));
    list.append(li);
  }
}

function renderCleanup() {
  const box = $('#cleanup'); box.replaceChildren();
  const badge = el('div', 'badge ' + (state.cleanup.residueZero ? '' : 'fail'),
    state.cleanup.residueZero ? '✓ Zero test-data residue' : '✗ Residue found');
  box.append(badge);
  if (state.cleanup.baseline.length) {
    const ul = el('ul');
    for (const line of state.cleanup.baseline) ul.append(el('li', '', line));
    box.append(ul);
  }
}

async function refresh() {
  try {
    state = await load();
    stamp(); renderDoor(); renderGraph(); renderHeatmap(); renderWall();
    renderSecurity(); renderFixes(); renderCleanup();
    await verifyWall();
  } catch (e) {
    $('#refreshed').textContent = 'offline: ' + e.message;
    $('#live-dot').style.background = 'var(--red)';
  }
}

$('#reverify').addEventListener('click', refresh);
for (const chip of document.querySelectorAll('.chip')) {
  chip.addEventListener('click', () => {
    for (const c of document.querySelectorAll('.chip')) c.classList.remove('active');
    chip.classList.add('active');
    activeFilter = chip.dataset.filter;
    applyFilter();
  });
}
document.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'r' && !/input|textarea/i.test(document.activeElement.tagName)) refresh();
});

refresh();
