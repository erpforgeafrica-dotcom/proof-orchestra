#!/usr/bin/env node
/* Browser self-test for Mission Control. Uses the bundled CDP harness.
   Env: CDP_PORT, PROOF_DASH_URL (default http://127.0.0.1:8791). */
const fs = require('fs');
const path = require('path');
const { attach, evalIn, navigate, shot, setViewport, sleep } = require('../harness/cdp');
const URL = process.env.PROOF_DASH_URL || 'http://127.0.0.1:8791';
const OUT = process.env.PROOF_DASH_SHOTS || path.join(__dirname, 'self-test-shots');
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const { cdp } = await attach();
  const out = { url: URL, checks: {} };
  const errors = [];
  cdp.on('Runtime.exceptionThrown', p => errors.push(String(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text)));
  cdp.on('Log.entryAdded', p => { if (p.entry.level === 'error') errors.push(p.entry.text); });

  await navigate(cdp, URL, 1200);
  await sleep(3500); // allow Web Crypto hashing of all cards
  out.checks.title = await evalIn(cdp, 'document.title');
  out.checks.brand = await evalIn(cdp, `document.querySelector('h1')?.textContent`);
  out.checks.door = await evalIn(cdp, `document.querySelector('#door-state')?.textContent`);
  out.checks.chain = await evalIn(cdp, `document.querySelector('#chain-counter')?.textContent`);
  out.checks.cards = await evalIn(cdp, `document.querySelectorAll('#wall .card').length`);
  out.checks.desktopOverflow = await evalIn(cdp, `document.documentElement.scrollWidth > document.documentElement.clientWidth`);
  out.desktopShot = await shot(cdp, path.join(OUT, 'desktop.png'));

  await setViewport(cdp, 390, 844, 2, true);
  await sleep(900);
  out.checks.mobileOverflow = await evalIn(cdp, `({scrollW:document.documentElement.scrollWidth,clientW:document.documentElement.clientWidth,overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth})`);
  out.checks.mobilePrimaryVisible = await evalIn(cdp, `(()=>{const b=document.querySelector('#reverify'); return !!b && b.getBoundingClientRect().width>0;})()`);
  out.mobileShot = await shot(cdp, path.join(OUT, 'mobile-390.png'));
  out.errors = errors;
  fs.writeFileSync(path.join(OUT, 'self-test.json'), JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  cdp.close();
})().catch(e => { console.error(e.stack); process.exit(1); });
