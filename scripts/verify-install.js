#!/usr/bin/env node
/* Verify install: structure, strict frontmatter, description quality, role
   boundaries, campaign consistency, and secret scan. Zero dependencies. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const problems = [];
const warnings = [];
const ok = [];

function frontmatter(file) {
  const text = fs.readFileSync(file, 'utf8');
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!m) { problems.push(`${file}: missing frontmatter`); return null; }
  // Strict YAML mapping: a key needs a space (or end of line) after the colon.
  // `description:Use ...` is a scalar, not a mapping, and silently loses the key.
  for (const line of m[1].split(/\r?\n/)) {
    if (/^\s/.test(line) || !line.trim() || line.trimStart().startsWith('#')) continue;
    if (!/^[A-Za-z0-9_]+:(?:[ \t].*)?$/.test(line)) {
      problems.push(`${path.relative(root, file)}: invalid YAML mapping line: ${line.slice(0, 60)}`);
    }
  }
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_]+):[ \t]+(.*)$/);
    if (kv) fm[kv[1]] = kv[2].trim();
  }
  fm.__body = text.slice(m[0].length).trim();
  return fm;
}

function checkDescription(label, fm) {
  const d = fm.description || '';
  if (!d) { problems.push(`${label}: no description`); return; }
  if (!/^Use (when|before|during|to|as)\b/.test(d)) {
    problems.push(`${label}: description must start with a trigger ("Use when/before/during/to/as ...")`);
  }
  if (d.length > 320) problems.push(`${label}: description too long (${d.length} chars)`);
  if (/:\s/.test(d)) problems.push(`${label}: description contains ": " which is invalid in an unquoted YAML scalar`);
  if (/\s#/.test(d)) problems.push(`${label}: description contains " #" which YAML treats as a comment`);
  if (/\betc\.?\\b/i.test(d)) problems.push(`${label}: description uses vague "etc."`);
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
  if (!fm.name) problems.push(`skill ${id}: no display name`);
  checkDescription(`skill ${id}`, fm);
  if (fm.__body.length < 200) problems.push(`skill ${id}: body too short to be actionable`);
  ok.push(`skill:${id}`);
}

function permissionRules(raw) {
  const rules = [];
  const re = /- action:\s*([a-z]+)\r?\n\s+resource:\s*"([^"]+)"\r?\n\s+effect:\s*(allow|deny|ask)/g;
  let m;
  while ((m = re.exec(raw))) rules.push({ action: m[1], resource: m[2], effect: m[3], index: m.index });
  return rules;
}

const agentFiles = fs.readdirSync(path.join(root, 'agents')).filter(f => f.endsWith('.md'));
const knownSkills = new Set(skillDirs.map(d => d.name));
const knownAgents = new Set(agentFiles.map(f => f.replace(/\.md$/, '')));
const laneServers = new Set(['playwright-goldie', 'playwright-nova']); // MCP server names, not skill IDs
for (const f of agentFiles) {
  const id = f.replace(/\.md$/, '');
  const fm = frontmatter(path.join(root, 'agents', f));
  if (!fm) continue;
  checkDescription(`agent ${id}`, fm);
  if (!['primary', 'subagent', 'all'].includes(fm.mode)) problems.push(`agent ${id}: invalid mode (${fm.mode})`);
  const raw = fs.readFileSync(path.join(root, 'agents', f), 'utf8');
  const rules = permissionRules(raw);

  // OpenCode uses last-matching-rule-wins. Every exception must come after a
  // broad deny/ask for the same action, or the agent keeps the default access.
  for (const action of ['edit', 'subagent', 'shell']) {
    const broad = rules.find(r => r.action === action && r.resource === '*');
    const narrow = rules.filter(r => r.action === action && r.resource !== '*');
    if (narrow.length && !broad) problems.push(`agent ${id}: ${action} allow without broad rule`);
    if (broad && narrow.some(r => r.index < broad.index)) {
      problems.push(`agent ${id}: ${action} broad rule appears after a narrower rule (deny is overridden)`);
    }
  }
  if (!rules.some(r => r.action === 'edit' && r.resource === '*' && r.effect === 'deny')) {
    problems.push(`agent ${id}: missing broad edit deny`);
  }
  if (!rules.some(r => r.action === 'shell' && r.resource === '*' && ['deny', 'ask'].includes(r.effect))) {
    problems.push(`agent ${id}: missing broad shell deny/ask (shell can bypass edit restrictions)`);
  }
  const subAllows = rules.filter(r => r.action === 'subagent' && r.effect === 'allow');
  if (subAllows.length && !['orchestrator', 'team-coordinator'].includes(id)) {
    problems.push(`agent ${id}: only orchestrator/team-coordinator may launch subagents`);
  }
  if (id === 'orchestrator' && subAllows.length < 9) {
    problems.push(`agent orchestrator: must allow all five control roles and four auditors`);
  }

  // Backticked skill/agent IDs in the body must resolve to a real definition.
  for (const m of fm.__body.matchAll(/`([a-z][a-z0-9-]{4,})`/g)) {
    const token = m[1];
    if (!token.includes('-') || knownSkills.has(token) || knownAgents.has(token) || laneServers.has(token)) continue;
    problems.push(`agent ${id}: unknown referenced id \`${token}\``);
  }
  ok.push(`agent:${id}`);
}

// Campaign-wide consistency after the fourth auditor (Nova) was added.
const markdownFiles = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (p.includes(`${path.sep}.git${path.sep}`)) continue;
    if (e.isDirectory()) walk(p);
    else if (/\.(md|jsonc?|example)$/i.test(e.name)) markdownFiles.push(p);
  }
})(root);
const stale = [
  ['three non-Lead', /three non-Lead/i],
  ['three auditors', /\bthree auditors\b|\bthree independent auditors\b/i],
  ['four signatures', /\bfour signatures\b/i],
  ['four-signature', /\bfour-signature\b/i],
  ['five signatures', /\bfive signatures\b/i],
  ['re-verify (3 lanes)', /re-verify \(3 lanes\)/i],
  ['unverified Playwright MCP URL', /mcp\.playwright\.dev/i],
];
for (const f of markdownFiles) {
  const text = fs.readFileSync(f, 'utf8');
  for (const [label, re] of stale) {
    if (re.test(text)) problems.push(`${path.relative(root, f)}: stale ${label}`);
  }
}
const required = [
  ['skills/browser-cdp-proof/SKILL.md', 'AUDIT_CDP_A/B/C/D'],
  ['agents/team-coordinator.md', 'AUDIT_CDP_D'],
  ['config/env.example', 'AUDIT_CDP_D=9226'],
  ['skills/playwright-mcp-proof/SKILL.md', '@playwright/mcp@latest'],
];
for (const [rel, needle] of required) {
  if (!fs.readFileSync(path.join(root, rel), 'utf8').includes(needle)) {
    problems.push(`${rel}: missing ${needle}`);
  }
}

// Secret scan (repo must be clean).
const secretRe = /(gho_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|ctai_[A-Za-z0-9]{20,}|BEGIN (RSA|OPENSSH|EC) PRIVATE KEY)/;
function allFiles(d) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap(e => {
    const p = path.join(d, e.name);
    if (p.includes(`${path.sep}.git${path.sep}`)) return [];
    return e.isDirectory() ? allFiles(p) : [p];
  });
}
for (const f of allFiles(root)) {
  if (/\.(png|jpg|jpeg|gif|pdf|xlsx|zip)$/i.test(f)) continue;
  if (secretRe.test(fs.readFileSync(f, 'utf8'))) problems.push(`SECRET in ${path.relative(root, f)}`);
}

// Every JavaScript file must parse; a broken harness cannot collect proof.
for (const f of allFiles(root)) {
  if (!/\.js$/i.test(f)) continue;
  try {
    execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
  } catch {
    problems.push(`JS syntax error in ${path.relative(root, f)}`);
  }
}
try {
  execFileSync(process.execPath, [path.join(root, 'scripts', 'selftest.js')], { stdio: 'pipe' });
} catch {
  problems.push('evidence helper self-test failed (node scripts/selftest.js)');
}

// JSONC templates must parse; `#` is a comment in shell/YAML, not in JSONC.
function stripJsonc(text) {
  let out = '', inStr = false, esc = false, comment = false;
  for (const ch of text) {
    if (comment) { if (ch === '\n') { comment = false; out += ch; } continue; }
    if (inStr) { out += ch; if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') { inStr = true; out += ch; continue; }
    if (ch === '/' && out.endsWith('/')) { out = out.slice(0, -1); comment = true; continue; }
    out += ch;
  }
  return out;
}
for (const f of allFiles(root)) {
  if (!/\.jsonc?$/i.test(f)) continue;
  try { JSON.parse(stripJsonc(fs.readFileSync(f, 'utf8'))); }
  catch (e) { problems.push(`${path.relative(root, f)}: invalid JSONC (${e.message})`); }
}

// Optional: verify an installed copy is current and not nested (PROOF_INSTALL_ROOT
// points at the directory containing skills/ and agents/, e.g. ~/.config/opencode).
if (process.env.PROOF_INSTALL_ROOT) {
  const base = path.resolve(process.env.PROOF_INSTALL_ROOT);
  for (const id of skillDirs.map(d => d.name)) {
    const rel = path.join('skills', id, 'SKILL.md');
    const installed = path.join(base, rel);
    if (!fs.existsSync(installed)) { problems.push(`install root missing ${rel}`); continue; }
    if (fs.existsSync(path.join(base, 'skills', id, id, 'SKILL.md'))) {
      problems.push(`install root has nested duplicate ${id}/${id} — reinstall required`);
    }
    if (fs.readFileSync(installed, 'utf8') !== fs.readFileSync(path.join(root, rel), 'utf8')) {
      problems.push(`install root ${rel} is stale — reinstall required`);
    }
  }
  for (const f of agentFiles) {
    const rel = path.join('agents', f);
    const installed = path.join(base, rel);
    if (!fs.existsSync(installed)) { problems.push(`install root missing ${rel}`); continue; }
    if (fs.readFileSync(installed, 'utf8') !== fs.readFileSync(path.join(root, rel), 'utf8')) {
      problems.push(`install root ${rel} is stale — reinstall required`);
    }
  }
  // Installers do not prune removed definitions. Extra entries are warnings,
  // not failures: the global folder is shared with unrelated user skills and
  // agents, and this verifier only owns the ProofOrchestra set.
  const installedSkillsRoot = path.join(base, 'skills');
  if (fs.existsSync(installedSkillsRoot)) {
    for (const e of fs.readdirSync(installedSkillsRoot, { withFileTypes: true })) {
      if (e.isDirectory() && !knownSkills.has(e.name)) {
        warnings.push(`install root has extra skill ${e.name} (not managed by ProofOrchestra)`);
      }
    }
  }
  const installedAgentsRoot = path.join(base, 'agents');
  if (fs.existsSync(installedAgentsRoot)) {
    for (const f of fs.readdirSync(installedAgentsRoot)) {
      if (f.endsWith('.md') && !knownAgents.has(f.replace(/\.md$/, ''))) {
        warnings.push(`install root has extra agent ${f} (not managed by ProofOrchestra)`);
      }
    }
  }
  ok.push(`install root checked: ${base}`);
}

console.log(`OK: ${ok.length} definitions (${skillDirs.length} skills, ${agentFiles.length} agents)`);
if (warnings.length) console.error('WARNINGS:\n' + warnings.join('\n'));
if (problems.length) { console.error('PROBLEMS:\n' + problems.join('\n')); process.exit(1); }
console.log('Verification passed: strict frontmatter, trigger descriptions, role boundaries, and campaign consistency.');
