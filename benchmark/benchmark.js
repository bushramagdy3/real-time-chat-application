#!/usr/bin/env node
/**
 * Performance benchmark for the design document (section 6).
 *
 * Measures, for HTTP polling and for WebSocket, in a DIRECT chat (2 members)
 * and in a GROUP chat (4 members):
 *   1. End-to-end latency: time from the sender starting the send until the
 *      LAST recipient has the message (ms).
 *   2. Recipient HTTP requests per delivered message (network overhead).
 *   3. Delivery correctness: lost / duplicated messages (should be 0 / 0).
 * It also cross-checks the server's own GET /metrics counters.
 *
 * Usage (server must be running, DB set up):
 *   node benchmark/benchmark.js --base http://<server-ip>:3000 --samples 30
 *
 * Run it from a machine on the same Wi-Fi/hotspot as the server (or on the
 * server laptop itself; the setup is recorded in results.json either way).
 * Output: benchmark/results.json  (read by benchmark/build_report.py)
 *
 * It creates throw-away users and chats (bench_<random>_a..d).
 */
const os = require('os');
const fs = require('fs');
const path = require('path');
const WebSocket = require('../server/node_modules/ws');

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1]]);
  return acc;
}, []));
const BASE = (args.base || 'http://localhost:3000').replace(/\/$/, '');
const SAMPLES = Number(args.samples || 30);
const POLL_MS = 500; // same interval as the web UI
const WS_URL = BASE.replace(/^http/, 'ws') + '/ws';
const tag = Math.random().toString(36).slice(2, 7);
const PASSWORD = 'bench-pass-123';
const sentSizes = []; // byte length of every message body sent
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const now = () => performance.now();

class Api {
  constructor(username) { this.username = username; this.cookie = ''; this.requests = 0; }
  async call(method, url, body, countIt = true) {
    if (countIt) this.requests += 1;
    const res = await fetch(BASE + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(this.cookie ? { Cookie: this.cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.getSetCookie?.() || [];
    if (set.length) this.cookie = set.map((c) => c.split(';')[0]).join('; ');
    let data = null;
    try { data = await res.json(); } catch { /* no body */ }
    return { status: res.status, data };
  }
  async setup() {
    await this.call('POST', '/auth/register', { username: this.username, password: PASSWORD }, false);
    const r = await this.call('POST', '/auth/login', { username: this.username, password: PASSWORD }, false);
    if (r.status !== 200) throw new Error(`login failed for ${this.username}: ${r.status}`);
  }
}

function stats(values) {
  const v = [...values].sort((a, b) => a - b);
  const n = v.length;
  if (!n) return { n: 0 };
  const mean = v.reduce((s, x) => s + x, 0) / n;
  const sd = Math.sqrt(v.reduce((s, x) => s + (x - mean) ** 2, 0) / Math.max(1, n - 1));
  const q = (p) => v[Math.min(n - 1, Math.ceil(p * n) - 1)];
  const r = (x) => Math.round(x * 10) / 10;
  return { n, mean: r(mean), median: r(q(0.5)), min: r(v[0]), p95: r(q(0.95)), max: r(v[n - 1]), stdev: r(sd) };
}

/** HTTP receiver: polls GET /chats/:id every 500 ms like ChatPage.jsx does. */
function startPoller(api, chatId, onSeen) {
  let inFlight = false;
  const timer = setInterval(async () => {
    if (inFlight) return;
    inFlight = true;
    try {
      const r = await api.call('GET', `/chats/${chatId}`);
      const t = now();
      for (const m of r.data?.chat?.messages || []) onSeen(m.Content, t);
    } finally { inFlight = false; }
  }, POLL_MS);
  return () => clearInterval(timer);
}

/** WebSocket client joined to a chat; resolves once chat:history arrived. */
function openSocket(api, chatId, onMessage) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(WS_URL, { headers: { Cookie: api.cookie } });
    const waiters = new Map();
    ws.on('open', () => ws.send(JSON.stringify({ type: 'chat:join', chatId })));
    ws.on('message', (raw) => {
      const t = now();
      const ev = JSON.parse(raw.toString());
      if (ev.type === 'chat:history') resolve({ ws, waiters });
      else if (ev.type === 'message:new') onMessage(ev.content, t);
      else if (ev.type === 'message:sent') waiters.get(ev.clientMessageId)?.(t);
      else if (ev.type === 'error') reject(new Error(ev.message));
    });
    ws.on('error', reject);
  });
}

async function runCase(name, protocol, chat, sender, recipients) {
  console.log(`\n== ${name}: ${SAMPLES} messages ==`);
  const seen = new Map(); // content -> Map(recipientIndex -> [times])
  const record = (idx) => (content, t) => {
    if (!content.startsWith(`bench-${tag}-${name}-`)) return;
    if (!seen.has(content)) seen.set(content, new Map());
    const m = seen.get(content);
    if (!m.has(idx)) m.set(idx, []);
    if (protocol === 'http') { // a poll returns the same message repeatedly; keep the first sighting
      if (m.get(idx).length === 0) m.get(idx).push(t);
    } else m.get(idx).push(t);
  };

  let stops = [];
  let sockets = [];
  let senderSocket = null;
  const reqBefore = recipients.map((r) => r.requests);
  if (protocol === 'http') {
    stops = recipients.map((api, i) => startPoller(api, chat, record(i)));
  } else {
    sockets = await Promise.all(recipients.map((api, i) => openSocket(api, chat, record(i))));
    senderSocket = await openSocket(sender, chat, () => {});
  }
  await sleep(700);

  const latencies = [];
  const ackLatencies = [];
  const starts = new Map();
  for (let i = 0; i < SAMPLES; i += 1) {
    const content = `bench-${tag}-${name}-${i}`;
    sentSizes.push(Buffer.byteLength(content));
    // Random gap so the send lands at a random phase of the 500 ms poll cycle.
    await sleep(300 + Math.random() * 500);
    const t0 = now();
    starts.set(content, t0);
    if (protocol === 'http') {
      const r = await sender.call('POST', `/chats/${chat}/messages`, { content });
      if (r.status !== 201) throw new Error(`send failed: ${r.status}`);
      ackLatencies.push(now() - t0);
    } else {
      const clientMessageId = `${tag}-${name}-${i}`;
      const acked = new Promise((res) => senderSocket.waiters.set(clientMessageId, res));
      senderSocket.ws.send(JSON.stringify({ type: 'message:send', chatId: chat, clientMessageId, content }));
      ackLatencies.push((await Promise.race([acked, sleep(10000).then(() => NaN)])) - t0);
    }
    // wait (max 10 s) until every recipient has seen it
    const deadline = now() + 10000;
    while (now() < deadline && (seen.get(content)?.size || 0) < recipients.length) await sleep(5);
  }
  await sleep(1500); // let stragglers/duplicates arrive
  stops.forEach((s) => s());
  sockets.forEach((s) => s.ws.close());
  senderSocket?.ws.close();

  let lost = 0; let duplicated = 0;
  for (let i = 0; i < SAMPLES; i += 1) {
    const content = `bench-${tag}-${name}-${i}`;
    const per = seen.get(content);
    let last = 0;
    for (let r = 0; r < recipients.length; r += 1) {
      const times = per?.get(r) || [];
      if (times.length === 0) lost += 1;
      if (times.length > 1) duplicated += 1;
      if (times.length) last = Math.max(last, times[0]);
    }
    if (per && per.size === recipients.length) latencies.push(last - starts.get(content));
  }
  const reqs = recipients.map((r, i) => r.requests - reqBefore[i]).reduce((a, b) => a + b, 0);
  const result = {
    protocol,
    chatType: name.endsWith('direct') ? 'direct' : 'group',
    recipients: recipients.length,
    latencyMs: stats(latencies),
    senderAckMs: stats(ackLatencies.filter(Number.isFinite)),
    recipientHttpRequestsPerMessage: Math.round((reqs / SAMPLES) * 10) / 10,
    lostDeliveries: lost,
    duplicatedDeliveries: duplicated,
  };
  console.log(JSON.stringify(result, null, 1));
  return result;
}

async function serverMetrics() {
  try { return await (await fetch(BASE + '/metrics')).json(); } catch { return null; }
}

(async () => {
  console.log(`Benchmark against ${BASE}  samples=${SAMPLES}  run=${tag}`);
  const users = ['a', 'b', 'c', 'd'].map((s) => new Api(`bench_${tag}_${s}`));
  for (const u of users) await u.setup();
  const [A, B, C, D] = users;

  const direct = (await A.call('POST', '/chats', { username: B.username, chatName: `bench-${tag}-direct` })).data?.chat;
  const group = (await A.call('POST', '/chats/groups', {
    usernames: [B.username, C.username, D.username], chatName: `bench-${tag}-group`,
  })).data?.chat;
  if (!direct || !group) throw new Error('could not create benchmark chats');

  const metricsBefore = await serverMetrics();
  const cases = {};
  cases.httpDirect = await runCase('http-direct', 'http', direct.ChatId, A, [B]);
  cases.httpGroup = await runCase('http-group', 'http', group.ChatId, A, [B, C, D]);
  cases.wsDirect = await runCase('ws-direct', 'websocket', direct.ChatId, A, [B]);
  cases.wsGroup = await runCase('ws-group', 'websocket', group.ChatId, A, [B, C, D]);
  const metricsAfter = await serverMetrics();

  const sentByBench = SAMPLES * 4;
  const out = {
    meta: {
      date: new Date().toISOString(),
      base: BASE,
      runFromServerHost: /localhost|127\.0\.0\.1/.test(BASE),
      clientHost: `${os.platform()} ${os.release()}, Node ${process.version}`,
      samplesPerCase: SAMPLES,
      pollIntervalMs: POLL_MS,
      messageBytes: { min: Math.min(...sentSizes), max: Math.max(...sentSizes) },
      serverMetricsDelta: metricsBefore && metricsAfter ? {
        expectedMessages: sentByBench,
        observedMessages: metricsAfter.messagesSentTotal - metricsBefore.messagesSentTotal,
      } : null,
    },
    cases,
  };
  fs.writeFileSync(path.join(__dirname, 'results.json'), JSON.stringify(out, null, 2));
  console.log('\nSaved benchmark/results.json');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
