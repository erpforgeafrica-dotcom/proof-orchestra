#!/usr/bin/env node
/* Full-route sweep. Reads routes from --routes (one URL path per line, '#' comments allowed)
   or from AUDIT_ROUTES_FILE. Writes index.json + per-route JSON/PNG into --out.
   Exit code 1 if any route has errors (zero-error budget). */
const fs = require('fs');
const path = require('path');
const { attach, evalIn, go, shot, watchErrors, sleep, BASE_URL } = require('./cdp');

const arg = (name, def) => {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 ? process.argv[i + 1] : def;
};
const OUT = arg('out', 'audit/sweep');
const ROUTES_FILE = arg('routes', process.env.AUDIT_ROUTES_FILE || 'routes.txt');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.join(OUT, 'pages'), { recursive: true });

const routes = fs.readFileSync(ROUTES_FILE, 'utf8').split(/\r?\n/)
  .map(l => l.trim()).filter(l => l && !l.startsWith('#'));

(async () => {
  const { cdp } = await attach();
  const index = [];
  for (let i = 0; i < routes.length; i++) {
    const route = routes[i];
    const errors = watchErrors(cdp);
    await go(cdp, route, 700);
    const url = await evalIn(cdp, 'location.href').catch(() => route);
    const counts = await evalIn(cdp, `({
      controls: document.querySelectorAll('button,input,select,a').length,
      forms: document.querySelectorAll('form').length,
      tables: document.querySelectorAll('table').length,
      title: document.title
    })`).catch(() => ({}));
    const slug = route.replace(/[^a-z0-9]/gi, '_').slice(0, 80) || `route_${i}`;
    await shot(cdp, path.join(OUT, 'pages', slug + '.png'));
    const rec = { i: i + 1, route, url, ...counts, ...errors };
    index.push(rec);
    fs.writeFileSync(path.join(OUT, 'pages', slug + '.json'), JSON.stringify(rec, null, 2));
    const bad = errors.badRequests.length + errors.exceptions.length + errors.consoleErrors.length;
    console.log(`${i + 1}/${routes.length} ${route} http=${url} flagged=${bad}`);
  }
  const summary = {
    total: index.length,
    httpErrors: index.filter(r => r.badRequests.length).length,
    withExceptions: index.filter(r => r.exceptions.length).length,
    withConsoleErrors: index.filter(r => r.consoleErrors.length).length,
    flagged: index.filter(r => r.badRequests.length || r.exceptions.length || r.consoleErrors.length).length,
  };
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2));
  fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary, null, 2));
  cdp.close();
  process.exit(summary.flagged ? 1 : 0);
})().catch(e => { console.error(e.stack); process.exit(2); });
