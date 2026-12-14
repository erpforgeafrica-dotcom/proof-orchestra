#!/usr/bin/env node
/* Minimal dependency-free CDP client for browser-first UI proof. Node >= 22.
   Port comes from CDP_PORT (or AUDIT_CDP_LEAD). Target URL comes from AUDIT_BASE_URL. */
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.CDP_PORT || process.env.AUDIT_CDP_LEAD || 9222);
const CDP_HTTP = `http://127.0.0.1:${PORT}`;
const BASE_URL = (process.env.AUDIT_BASE_URL || '').replace(/\/$/, '');

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.events = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', () => resolve());
      this.ws.addEventListener('error', () => reject(new Error('CDP websocket error')));
    });
    this.ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id != null && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id);
        this.pending.delete(m.id);
        m.error ? reject(new Error(m.error.message)) : resolve(m.result);
      } else if (m.method) {
        for (const fn of this.events.get(m.method) || []) fn(m.params);
      }
    });
  }
  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    const p = new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
    this.ws.send(JSON.stringify({ id, method, params }));
    return p;
  }
  on(method, fn) {
    if (!this.events.has(method)) this.events.set(method, []);
    this.events.get(method).push(fn);
  }
  close() { try { this.ws.close(); } catch {} }
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function attach() {
  const targets = await (await fetch(`${CDP_HTTP}/json/list`)).json();
  const page = targets.find(t => t.type === 'page');
  if (!page) throw new Error('no page target on port ' + PORT);
  const cdp = new CDP(page.webSocketDebuggerUrl);
  await cdp.ready;
  for (const d of ['Page', 'Runtime', 'Network', 'Log']) await cdp.send(`${d}.enable`);
  return { cdp, target: page };
}

async function evalIn(cdp, expression) {
  const r = await cdp.send('Runtime.evaluate', {
    expression, awaitPromise: true, returnByValue: true, userGesture: true,
  });
  if (r.exceptionDetails) throw new Error('JS exception: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result ? r.result.value : undefined;
}

async function waitReady(cdp, timeout = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try { if (await evalIn(cdp, 'document.readyState') === 'complete') return true; } catch {}
    await sleep(200);
  }
  return false;
}

async function navigate(cdp, url, settle = 1200) {
  await cdp.send('Page.navigate', { url });
  await sleep(600);
  await waitReady(cdp);
  await sleep(settle);
}

/* Convenience: navigate to BASE_URL + path */
const go = (cdp, route, settle) => navigate(cdp, BASE_URL + route, settle);

async function shot(cdp, file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  fs.writeFileSync(file, Buffer.from(data, 'base64'));
  const crypto = require('crypto');
  return { file, bytes: fs.statSync(file).size, sha256: crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') };
}

async function setFile(cdp, selector, file) {
  const { root } = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
  if (!nodeId) throw new Error('file input not found: ' + selector);
  await cdp.send('DOM.setFileInputFiles', { nodeId, files: [file] });
  return true;
}

/* Capture a network + console error budget for the current page. */
function watchErrors(cdp) {
  const state = { badRequests: [], exceptions: [], consoleErrors: [] };
  cdp.on('Network.responseReceived', ({ response }) => {
    if (response.status >= 400) state.badRequests.push({ url: response.url, status: response.status });
  });
  cdp.on('Runtime.exceptionThrown', ({ exceptionDetails }) => {
    state.exceptions.push(String(exceptionDetails.exception?.description || exceptionDetails.text));
  });
  cdp.on('Log.entryAdded', ({ entry }) => {
    if (entry.level === 'error') state.consoleErrors.push(entry.text);
  });
  return state;
}

const text = (cdp, max = 4000) => evalIn(cdp, `document.body ? document.body.innerText.slice(0, ${max}) : ''`);

async function setViewport(cdp, width, height, dpr = 1, mobile = false) {
  await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile });
}

module.exports = { CDP, PORT, BASE_URL, attach, evalIn, waitReady, navigate, go, shot, setFile, watchErrors, text, setViewport, sleep };
