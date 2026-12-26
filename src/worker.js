/* =====================================================================
   BoardPlus realtime server — Cloudflare Worker + Durable Objects (SQLite)
   ---------------------------------------------------------------------
   Rooms (one Durable Object each):
     s:<6 digits>  a class session (board, quiz, leaderboard)
     g:<4 digits>  a QuizRagab game
     b:<uid>       a teacher's private question bank
     d             the teachers directory (profiles, settings, stats)
   Each room is a small JSON tree with Firebase-like set/update/subscribe,
   access rules per room kind, and debounced persistence to SQLite.
   ===================================================================== */
import { DurableObject } from 'cloudflare:workers';

const FLUSH_MS = 8000;                // how long writes wait before being saved
const EXPIRE_MS = 12 * 3600 * 1000;   // sessions and games are deleted 12h after they start
const CHUNK_MAX = 1500000;            // max characters stored in one row

/* ---------------- helpers ---------------- */
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const segsOf = p => String(p || '').split('/').filter(Boolean);
function getIn(o, s) { for (const k of s) { if (o == null || typeof o !== 'object') return null; o = o[k] } return o === undefined ? null : o }
function setIn(root, s, v) {
  if (!s.length) return v == null ? null : v;
  const top = (root && typeof root === 'object') ? root : {};
  let o = top; const stack = [];
  for (let i = 0; i < s.length - 1; i++) { const k = s[i]; if (o[k] == null || typeof o[k] !== 'object') o[k] = {}; stack.push([o, k]); o = o[k] }
  const last = s[s.length - 1];
  if (v == null) {
    delete o[last];
    for (let i = stack.length - 1; i >= 0; i--) { const [p, k] = stack[i]; if (Object.keys(p[k]).length === 0) delete p[k]; else break }
  } else o[last] = v;
  return Object.keys(top).length ? top : null;
}
function clean(v) {                     // drop undefined/empty, keep JSON-safe values
  if (v == null) return null;
  if (typeof v !== 'object') return (typeof v === 'number' && !isFinite(v)) ? null : v;
  if (Array.isArray(v)) return v.map(clean);
  const o = {}; for (const k in v) { if (!k || k.includes('/') || k.startsWith('__')) continue; const c = clean(v[k]); if (c != null) o[k] = c }
  return Object.keys(o).length ? o : null;
}
function stamp(v, now) {                // {".sv":"timestamp"} → server time
  if (v && typeof v === 'object') { if (v['.sv'] === 'timestamp') return now; for (const k in v) v[k] = stamp(v[k], now) }
  return v;
}
const ROOM_RE = /^(s:\d{6}|g:\d{4}|b:[A-Za-z0-9_-]{1,128}|d)$/;

/* ---------------- Firebase ID token verification ---------------- */
let JWKS = null, JWKS_EXP = 0;
async function jwks() {
  if (JWKS && Date.now() < JWKS_EXP) return JWKS;
  const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
  if (!r.ok) throw new Error('jwks ' + r.status);
  const j = await r.json(), m = (r.headers.get('cache-control') || '').match(/max-age=(\d+)/);
  JWKS = j.keys || []; JWKS_EXP = Date.now() + (m ? +m[1] * 1000 : 3600e3);
  return JWKS;
}
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const dec = s => JSON.parse(new TextDecoder().decode(b64u(s)));
async function verify(token, env) {
  if (!token) return null;
  if (env.DEV_AUTH === '1' && token.startsWith('devsq:')) {         // local testing only: a Saqr teacher
    const [, uid, email, ...n] = token.split(':'), id = { uid: 'sq_' + uid, email: (email || '').toLowerCase(), name: decodeURIComponent(n.join(':') || uid), picture: '', verified: true, saqr: true };
    id.uid = await linkByEmail(id, env); return id;
  }
  if (env.DEV_AUTH === '1' && token.startsWith('dev:')) {           // local testing only
    const [, uid, email, ...n] = token.split(':');
    return { uid, email: (email || '').toLowerCase(), name: decodeURIComponent(n.join(':') || uid), picture: '', verified: true };
  }
  const parts = token.split('.'); if (parts.length !== 3) return null;
  const [h, p, s] = parts; let head, pay;
  try { head = dec(h); pay = dec(p) } catch (e) { return null }
  const now = Math.floor(Date.now() / 1000);
  // BoardPlus accounts, and teachers signed in to صقر (Saqr) who open BoardPlus from inside Saqr
  const saqr = !!env.SAQR_PROJECT_ID && pay.aud === env.SAQR_PROJECT_ID, proj = saqr ? env.SAQR_PROJECT_ID : env.FIREBASE_PROJECT_ID;
  if (head.alg !== 'RS256' || pay.aud !== proj || pay.iss !== 'https://securetoken.google.com/' + proj) return null;
  if (saqr && (pay.firebase || {}).sign_in_provider === 'anonymous') return null;      // Saqr students/parents can't be teachers here
  if (!pay.sub || pay.exp < now || pay.iat > now + 300) return null;
  const jwk = (await jwks()).find(k => k.kid === head.kid); if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(s), new TextEncoder().encode(h + '.' + p));
  if (!ok) return null;
  const id = { uid: pay.sub, email: String(pay.email || '').toLowerCase(), name: pay.name || '', picture: pay.picture || '', verified: !!pay.email_verified };
  if (saqr) { id.uid = 'sq_' + pay.sub; id.saqr = true; if (id.verified && id.email) id.uid = await linkByEmail(id, env) }
  return id;
}
// a Saqr teacher whose verified email already has a BoardPlus account gets that same account (same boards, banks and classes)
const LINKS = new Map();
async function linkByEmail(id, env) {
  const c = LINKS.get(id.email); if (c && Date.now() - c.at < 600e3) return c.uid || id.uid;
  let uid = '';
  try { const r = await roomStub(env, 'd').fetch(new Request('https://room/byemail?e=' + encodeURIComponent(id.email), { headers: new Headers({ 'X-Room': 'd' }) })); uid = ((await r.json()) || {}).uid || '' } catch (e) {}
  LINKS.set(id.email, { uid, at: Date.now() });
  return uid || id.uid;
}
function isAdmin(id, env) {
  if (!id || !id.email || !id.verified) return false;
  return String(env.ADMIN_EMAILS || '').toLowerCase().split(/[\s,;]+/).filter(Boolean).includes(id.email);
}
const bearer = req => (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
function identHeaders(base, room, id, env) {
  const h = new Headers(base || {});
  h.set('X-Room', room); h.set('X-Uid', id ? id.uid : ''); h.set('X-Admin', isAdmin(id, env) ? '1' : '');
  return h;
}
function wsReject(code, reason) {       // close the socket with a clear code the client understands
  const pair = new WebSocketPair(); const [client, server] = Object.values(pair);
  server.accept(); server.close(code, reason);
  return new Response(null, { status: 101, webSocket: client });
}
const roomStub = (env, name) => env.ROOM.get(env.ROOM.idFromName(name));
function gate(room, id, env) {          // who may open a room at all
  if (!ROOM_RE.test(room)) return 'bad room';
  if (room === 'd' && !id) return 'login';
  if (room.startsWith('b:') && !(id && (id.uid === room.slice(2) || isAdmin(id, env)))) return 'forbidden';
  return '';
}

function attReport(att, classes, sh) {  // who was absent in each class: names only, no points, no other data
  const now = Date.now(), out = [], str = (x, n) => String(x == null ? '' : x).trim().slice(0, n);
  for (const r of Object.values(att || {})) {
    if (!r || typeof r !== 'object' || !(+r.d) || now - r.d > 200 * 864e5) continue;
    const m = (r.man && typeof r.man === 'object') ? r.man : {}, pres = new Set();
    (Array.isArray(r.s) ? r.s : []).forEach(x => { const n = str(x && x.n, 40); if (n && m[n] !== 0) pres.add(n) });
    Object.keys(m).forEach(n => { if (m[n] === 1) pres.add(str(n, 40)) });
    const cid = str(r.cls && r.cls.id, 60), def = cid && classes && classes[cid];
    const roster = (def && Array.isArray(def.names) && def.names) || (r.cls && Array.isArray(r.cls.names) && r.cls.names) || null;
    const names = roster ? [...new Set(roster.map(n => str(n, 40)).filter(Boolean))] : null;
    const per = +r.per; out.push({ d: +r.d, p: per >= 1 && per <= 12 ? Math.floor(per) : null, c: cid, cn: str((def && def.name) || (r.cls && r.cls.name), 60), ab: names ? names.filter(n => !pres.has(n)) : null, np: names ? names.filter(n => pres.has(n)).length : pres.size, nt: names ? names.length : null });
  }
  out.sort((a, b) => b.d - a.d);
  return { t: str(sh.name, 60), at: now, r: out.slice(0, 1500) };
}

const FILE_MAX = 40 * 1024 * 1024, ROOM_FILES_MAX = 150 * 1024 * 1024, FILE_CHUNK = 1024 * 1024;   // files teachers show to students

/* ---------------- live voice (BoardPro): a thin proxy to Cloudflare Realtime (SFU) ----------------
   Works only where the RTC_APP_ID / RTC_APP_SECRET secrets are set; the app secret never reaches the browser. */
const RTC_API = 'https://rtc.live.cloudflare.com/v1/apps/';
const roomGet = async (env, room, path, adm) => (await (await roomStub(env, room).fetch(new Request('https://room/get?path=' + encodeURIComponent(path), { headers: new Headers({ 'X-Room': room, 'X-Admin': adm ? '1' : '' }) }))).json().catch(() => ({}))).v;
const vMonth = () => new Date().toISOString().slice(0, 7);
// BoardPlus (VOICE_GATE): live voice only for the teachers the admin switched on, and only under the monthly cap (GB, default 800)
async function voiceGate(env, code) {
  if (!env.VOICE_GATE) return { ok: true };
  if (!/^\d{6}$/.test(code || '')) return { ok: false, why: 'off' };
  const owner = await roomGet(env, 's:' + code, 'meta/owner'); if (!owner) return { ok: false, why: 'off' };
  if ((await roomGet(env, 'd', `teachers/${owner}/voice`, true)) !== true) return { ok: false, why: 'off' };
  const cap = +(await roomGet(env, 'd', 'settings/voiceCap', true)) || 800, used = +(await roomGet(env, 'd', `stats/voice/${vMonth()}/b`, true)) || 0;
  if (used >= cap * 1e9) return { ok: false, why: 'cap' };
  return { ok: true, owner };
}
async function voice(req, url, env) {
  const on = !!(env.RTC_APP_ID && env.RTC_APP_SECRET), op = url.pathname.slice('/api/voice/'.length);
  if (op === 'cfg') { if (!on) return json({ on }); const g = env.VOICE_GATE ? await voiceGate(env, url.searchParams.get('code')) : { ok: true }; return json({ on: g.ok, why: g.why || '', gate: !!env.VOICE_GATE }) }
  if (!on) return json({ error: 'off' }, 404);
  const call = async (method, p, body) => {
    const r = await fetch(RTC_API + env.RTC_APP_ID + p, { method, headers: { authorization: 'Bearer ' + env.RTC_APP_SECRET, 'content-type': 'application/json' }, body: body == null ? undefined : JSON.stringify(body) });
    return json(await r.json().catch(() => ({})), r.status);
  };
  if (op === 'new' && req.method === 'POST') {                        // a voice connection for someone in an open class
    const code = url.searchParams.get('code') || ''; if (!/^\d{6}$/.test(code)) return json({ error: 'bad' }, 400);
    { const g = await voiceGate(env, code); if (!g.ok) return json({ error: g.why === 'cap' ? 'cap' : 'not allowed' }, 403) }
    const g = await (await roomStub(env, 's:' + code).fetch(new Request('https://room/get?path=meta/active', { headers: new Headers({ 'X-Room': 's:' + code }) }))).json().catch(() => ({}));
    if (g.v !== true) return json({ error: 'no session' }, 404);
    const r = await fetch(RTC_API + env.RTC_APP_ID + '/sessions/new', { method: 'POST', headers: { authorization: 'Bearer ' + env.RTC_APP_SECRET } });
    const out = await r.json().catch(() => ({})); if (!r.ok) return json(out, r.status);
    out.iceServers = [{ urls: 'stun:stun.cloudflare.com:3478' }];
    if (env.TURN_KEY_ID && env.TURN_KEY_TOKEN) {                       // relay over TCP/TLS 443 for networks that block UDP
      try {
        const t = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, { method: 'POST', headers: { authorization: 'Bearer ' + env.TURN_KEY_TOKEN, 'content-type': 'application/json' }, body: JSON.stringify({ ttl: 14400 }) });
        const j = await t.json(); const list = Array.isArray(j.iceServers) ? j.iceServers : j.iceServers ? [j.iceServers] : [];
        const ice = list.map(x => ({ ...x, urls: [].concat(x.urls || []).filter(u => !/:53(\?|$)/.test(u)) })).filter(x => x.urls.length);
        if (ice.length) out.iceServers = ice; else console.warn('turn', t.status);   // keep the STUN server when the relay key fails
      } catch (e) {}
    }
    return json(out);
  }
  if (op === 'use' && req.method === 'POST') {
    const code = url.searchParams.get('code') || ''; if (!/^\d{6}$/.test(code)) return json({ error: 'bad' }, 400);
    const b = Math.max(0, Math.min(30e6, Math.floor(+((await req.json().catch(() => ({}))).b) || 0))); if (!b) return json({ ok: true });
    const owner = await roomGet(env, 's:' + code, 'meta/owner'); if (!owner) return json({ ok: true });
    await roomStub(env, 'd').fetch(new Request('https://room/vuse', { method: 'POST', headers: new Headers({ 'X-Room': 'd' }), body: JSON.stringify({ uid: owner, b, m: vMonth() }) }));
    return json({ ok: true });
  }
  const sid = url.searchParams.get('sid') || ''; if (!/^[A-Za-z0-9_-]{8,100}$/.test(sid)) return json({ error: 'bad' }, 400);
  const txt = await req.text(); if (txt.length > 200000) return json({ error: 'big' }, 413);
  let body; try { body = JSON.parse(txt) } catch (e) { return json({ error: 'bad' }, 400) }
  if (op === 'tracks' && req.method === 'POST') return call('POST', `/sessions/${sid}/tracks/new`, body);
  if (op === 'reneg' && req.method === 'PUT') return call('PUT', `/sessions/${sid}/renegotiate`, body);
  if (op === 'close' && req.method === 'PUT') return call('PUT', `/sessions/${sid}/tracks/close`, body);
  return json({ error: 'not found' }, 404);
}

/* ---------------- handwriting → text (the board's handwriting pen) ---------------- */
async function handwriting(req) {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const t = await req.text(); if (t.length > 200000) return json({ error: 'big' }, 413);
  let b; try { b = JSON.parse(t) } catch (e) { return json({ error: 'bad' }, 400) }
  const lang = ['ar', 'en', 'fr'].includes(b.lang) ? b.lang : 'ar', ink = Array.isArray(b.ink) ? b.ink.slice(0, 200) : [];
  if (!ink.length) return json({ c: [] });
  const body = { options: 'enable_pre_space', requests: [{ writing_guide: { writing_area_width: Math.max(1, +b.w || 400), writing_area_height: Math.max(1, +b.h || 200) }, ink, language: lang }] };
  try {
    const r = await fetch('https://inputtools.google.com/request?ime=handwriting&app=mobilesearch&cs=1&oe=UTF-8', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json(); return json({ c: j && j[0] === 'SUCCESS' && j[1] && j[1][0] ? (j[1][0][1] || []).slice(0, 8) : [] });
  } catch (e) { return json({ c: [] }) }
}

/* ---------------- Worker entry ---------------- */
/* ---------------- Zoom App (BoardPlus inside Zoom meetings) ----------------
   /zoom/app      the page Zoom opens in a meeting (static, public/zoom/app.html)
   /zoom/auth     where Zoom sends the browser after someone adds the app: exchange the code, then open the app in Zoom
   /api/zoom/link a meeting's current class code: the teacher sets it, the students' Zoom app reads it and joins
   Optional secrets (Cloudflare): ZOOM_CLIENT_ID / ZOOM_CLIENT_SECRET (production) and ZOOM_DEV_CLIENT_ID / ZOOM_DEV_CLIENT_SECRET (development).
   Without them the app still works; after adding it, people see a short "open it from Zoom" page. Zoom tokens are never stored. */
const zoomCreds = env => [[env.ZOOM_CLIENT_ID, env.ZOOM_CLIENT_SECRET], [env.ZOOM_DEV_CLIENT_ID, env.ZOOM_DEV_CLIENT_SECRET]].filter(([i, s]) => i && s);
async function zoomAuth(url, env) {
  const done = new URL('/zoom/installed', url.origin), code = url.searchParams.get('code') || '';
  if (!code || !/^[A-Za-z0-9._~-]{4,400}$/.test(code)) return Response.redirect(done.href, 302);
  for (const [id, sec] of zoomCreds(env)) {
    try {
      const t = await fetch('https://zoom.us/oauth/token', { method: 'POST', headers: { authorization: 'Basic ' + btoa(id + ':' + sec), 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: url.origin + '/zoom/auth' }) });
      if (!t.ok) continue;
      const tok = (await t.json()).access_token; if (!tok) continue;
      const d = await fetch('https://api.zoom.us/v2/zoomapp/deeplink', { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ action: 'go' }) });
      const link = d.ok ? (await d.json()).deeplink : '';
      if (link && (/^zoom(us|mtg)?:\/\//i.test(link) || /^https:\/\/([a-z0-9-]+\.)*zoom\.us\//i.test(link))) return new Response(null, { status: 302, headers: { location: link, 'cache-control': 'no-store' } });
      break;
    } catch (e) {}
  }
  return Response.redirect(done.href, 302);
}
// the Zoom App context (zoomSdk.getAppContext): AES-256-GCM with a key made from the app's client secret
async function zoomContext(ctx, env) {
  const raw = b64u(String(ctx || ''));
  for (const [, sec] of zoomCreds(env)) {
    try {
      let o = 0; const ivl = raw[o]; o += 1; const iv = raw.slice(o, o + ivl); o += ivl;
      const al = raw[o] | (raw[o + 1] << 8); o += 2; const aad = raw.slice(o, o + al); o += al;
      const cl = raw[o] | (raw[o + 1] << 8) | (raw[o + 2] << 16) | (raw[o + 3] << 24); o += 4;
      const ct = raw.slice(o, o + cl); o += cl; const tag = raw.slice(o, o + 16);
      const kraw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sec));
      const key = await crypto.subtle.importKey('raw', kraw, 'AES-GCM', false, ['decrypt']);
      const body = new Uint8Array(ct.length + tag.length); body.set(ct); body.set(tag, ct.length);
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: aad, tagLength: 128 }, key, body);
      const c = JSON.parse(new TextDecoder().decode(pt));
      const exp = +c.exp || 0; if (exp && (exp > 1e12 ? exp : exp * 1000) < Date.now()) return null;
      return c;
    } catch (e) {}
  }
  return null;
}
const ZM_RE = /^[A-Za-z0-9+/=_-]{6,128}$/;
async function zoomRoom(env, m) {
  const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('bp-zoom:' + m)))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 40);
  return { name: 'z:' + h, stub: roomStub(env, 'z:' + h) };
}
async function classActive(env, code) {
  const r = await roomStub(env, 's:' + code).fetch(new Request('https://room/get?path=meta/active', { headers: new Headers({ 'X-Room': 's:' + code }) }));
  return ((await r.json().catch(() => ({}))) || {}).v === true;
}
async function zoomLink(req, url, env) {
  if (req.method === 'POST') {
    const b = await req.json().catch(() => ({})); let m = String(b.m || ''); const code = String(b.code || '');
    if (!/^\d{6}$/.test(code)) return json({ error: 'bad' }, 400);
    if (zoomCreds(env).length) {                       // with the secrets set, only the meeting's host or co-host (as Zoom says) can link a class
      const c = await zoomContext(b.ctx, env); if (!c) return json({ error: 'context' }, 403);
      const role = String(c.attendrole || '').toLowerCase(); if (role && !['host', 'co-host', 'cohost'].includes(role)) return json({ error: 'role' }, 403);
      if (c.mid) m = String(c.mid);
    }
    if (!ZM_RE.test(m)) return json({ error: 'bad' }, 400);
    if (!(await classActive(env, code))) return json({ error: 'no session' }, 404);
    const z = await zoomRoom(env, m);
    return z.stub.fetch(new Request('https://room/zlink', { method: 'POST', headers: new Headers({ 'X-Room': z.name }), body: JSON.stringify({ code }) }));
  }
  const m = url.searchParams.get('m') || ''; if (!ZM_RE.test(m)) return json({ error: 'bad' }, 400);
  const z = await zoomRoom(env, m);
  const code = (((await (await z.stub.fetch(new Request('https://room/zlink', { headers: new Headers({ 'X-Room': z.name }) }))).json().catch(() => ({}))) || {}).code) || '';
  return json({ code: /^\d{6}$/.test(code) && await classActive(env, code) ? code : '' });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/zoom/auth') return zoomAuth(url, env);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      if (url.pathname === '/api/zoom/link') return await zoomLink(req, url, env);
      if (url.pathname.startsWith('/api/voice/')) return await voice(req, url, env);
      if (url.pathname === '/api/hw') return await handwriting(req);
      if (url.pathname === '/api/ws') {
        if ((req.headers.get('upgrade') || '').toLowerCase() !== 'websocket') return json({ error: 'expected websocket' }, 426);
        const room = url.searchParams.get('room') || '', id = await verify(url.searchParams.get('t') || '', env);
        const bad = gate(room, id, env); if (bad) return wsReject(4403, bad);
        return roomStub(env, room).fetch(new Request('https://room/ws', { headers: identHeaders(req.headers, room, id, env) }));
      }
      if (url.pathname === '/api/get') {
        const room = url.searchParams.get('room') || '', id = await verify(bearer(req), env);
        const bad = gate(room, id, env); if (bad) return json({ error: bad }, 403);
        return roomStub(env, room).fetch(new Request('https://room/get?path=' + encodeURIComponent(url.searchParams.get('path') || ''), { headers: identHeaders(null, room, id, env) }));
      }
      if (url.pathname === '/api/me' && req.method === 'POST') {
        const id = await verify(bearer(req), env); if (!id) return json({ error: 'login' }, 401);
        return roomStub(env, 'd').fetch(new Request('https://room/register', { method: 'POST', headers: identHeaders(null, 'd', id, env), body: JSON.stringify({ email: id.email, name: id.name, picture: id.picture }) }));
      }
      if (url.pathname === '/api/session' && req.method === 'POST') {
        const id = await verify(bearer(req), env); if (!id) return json({ error: 'login' }, 401);
        const body = await req.json().catch(() => ({}));
        const dir = roomStub(env, 'd'), h = identHeaders(null, 'd', id, env);
        const prof = await (await dir.fetch(new Request('https://room/register', { method: 'POST', headers: h, body: JSON.stringify({ email: id.email, name: id.name, picture: id.picture }) }))).json();
        if (!prof.active) return json({ error: prof.pending ? 'pending' : 'inactive' }, 403);
        const tinfo = { name: String(prof.name || id.name || '').slice(0, 60), photo: String(prof.photo || '').slice(0, 400000), lang: body.lang === 'en' ? 'en' : 'ar' };
        for (let i = 0; i < 12; i++) {
          const code = String(100000 + Math.floor(Math.random() * 900000)), name = 's:' + code;
          const r = await roomStub(env, name).fetch(new Request('https://room/init', { method: 'POST', headers: identHeaders(null, name, id, env), body: JSON.stringify({ owner: id.uid, tinfo }) }));
          if (r.status === 200) { await dir.fetch(new Request('https://room/stat', { method: 'POST', headers: h, body: JSON.stringify({ stu: body.stu }) })); return json({ code }) }
        }
        return json({ error: 'busy' }, 503);
      }
      if (url.pathname === '/api/joins' && req.method === 'POST') {      // a teacher's class gained students: count every join to a board
        const id = await verify(bearer(req), env); if (!id) return json({ error: 'login' }, 401);
        const n = Math.max(0, Math.min(200, Math.floor(+((await req.json().catch(() => ({}))).n) || 0))); if (!n) return json({ ok: true });
        return roomStub(env, 'd').fetch(new Request('https://room/joins', { method: 'POST', headers: identHeaders(null, 'd', id, env), body: JSON.stringify({ n }) }));
      }
      if (url.pathname === '/api/upload' && req.method === 'POST') {     // teacher uploads a file to show students
        const room = url.searchParams.get('room') || '', id = await verify(bearer(req), env);
        if (!/^s:\d{6}$/.test(room) || !id) return json({ error: 'login' }, 401);
        const len = +(req.headers.get('content-length') || 0); if (len > FILE_MAX) return json({ error: 'big' }, 413);
        const h = identHeaders(null, room, id, env); h.set('X-Name', (url.searchParams.get('name') || 'file').slice(0, 120)); h.set('X-Type', (url.searchParams.get('type') || 'application/octet-stream').slice(0, 100));
        return roomStub(env, room).fetch(new Request('https://room/upload', { method: 'POST', headers: h, body: await req.arrayBuffer() }));
      }
      if (url.pathname === '/api/att') {                                   // read-only absence report the teacher shares with the school (by secret link)
        const u = url.searchParams.get('u') || '', k = url.searchParams.get('k') || '';
        if (!/^[A-Za-z0-9_-]{1,128}$/.test(u) || !/^[a-z0-9]{24,48}$/.test(k)) return json({ error: 'not found' }, 404);
        const st = roomStub(env, 'b:' + u), h = new Headers({ 'X-Room': 'b:' + u });
        const g = async p => ((await (await st.fetch(new Request('https://room/get?path=' + p, { headers: h }))).json()) || {}).v;
        const sh = await g('share/att'); if (!sh || sh.k !== k) return json({ error: 'not found' }, 404);
        const [att, classes] = await Promise.all([g('att'), g('classes')]);
        return json(attReport(att, classes, sh));
      }
      if (url.pathname.startsWith('/api/file/')) {                         // /api/file/<code>/<id>/<name>  (public by unguessable id)
        const [code, fid] = url.pathname.split('/').slice(3);
        if (!/^\d{6}$/.test(code || '') || !/^[a-z0-9]{10,40}$/.test(fid || '')) return json({ error: 'not found' }, 404);
        const h = new Headers({ 'X-Room': 's:' + code }); const rg = req.headers.get('range'); if (rg) h.set('range', rg);
        return roomStub(env, 's:' + code).fetch(new Request('https://room/file?id=' + fid, { headers: h }));
      }
      return json({ error: 'not found' }, 404);
    } catch (e) { return json({ error: String(e && e.message || e) }, 500) }
  }
};

/* ---------------- the Room Durable Object ---------------- */
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.tree = null; this.name = ''; this.subs = new Map(); this.dirty = new Set(); this.dirtyTop = new Set(); this.dirtyAll = false;
    this.flushT = null; this.alarmSet = false;
    try { ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')) } catch (e) {}
    ctx.blockConcurrencyWhile(async () => {
      this.initKv();
      this.load();
      for (const ws of ctx.getWebSockets()) { try { ws.send('{"t":"resync"}') } catch (e) {} }   // woke from hibernation: ask clients to resubscribe
    });
  }
  fileTables() {
    if (this.ft) return; this.ft = true;
    this.sql.exec('CREATE TABLE IF NOT EXISTS fmeta (id TEXT PRIMARY KEY, name TEXT, type TEXT, size INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS fdata (id TEXT, i INTEGER, d BLOB, PRIMARY KEY (id, i))');
  }
  get kind() { return this.name ? (this.name === 'd' ? 'd' : this.name[0]) : '' }

  /* ----- storage -----
     Rows are written only when their text really changed, deletes go by exact key (no table scans), and the table has
     no separate key index — so every saved change costs one row written instead of up to four. */
  initKv() {
    const t = this.sql.exec("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'kv'").toArray()[0];
    if (!t) { this.sql.exec('CREATE TABLE kv (k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID'); return }
    if (/WITHOUT\s+ROWID/i.test(t.sql)) return;
    this.sql.exec('CREATE TABLE kv2 (k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID');           // one-time move of older rooms
    this.sql.exec('INSERT INTO kv2 (k, v) SELECT k, v FROM kv');
    this.sql.exec('DROP TABLE kv'); this.sql.exec('ALTER TABLE kv2 RENAME TO kv');
  }
  load() {
    let t = null; this.rows = new Map();
    for (const r of this.sql.exec('SELECT k, v FROM kv').toArray()) {
      if (r.k === '__name') { this.name = r.v; continue }
      if (r.k.startsWith('__')) continue;
      this.rows.set(r.k, r.v);
      try { t = setIn(t, r.k.split(/[\/\u0000]/), JSON.parse(r.v)) } catch (e) {}
    }
    this.tree = t;
  }
  setName(n) { if (!this.name && n) { this.name = n; this.sql.exec('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', '__name', n) } }
  markDirty(segs) {
    if (!segs.length) this.dirtyAll = true;
    else if (segs.length === 1) this.dirtyTop.add(segs[0]);
    else this.dirty.add(segs[0] + '/' + segs[1]);
    if (!this.flushT) this.flushT = setTimeout(() => { this.flushT = null; this.flush() }, FLUSH_MS);
    if (!this.alarmSet && (this.kind === 's' || this.kind === 'g')) { this.alarmSet = true; this.ctx.storage.setAlarm(Date.now() + EXPIRE_MS) }
  }
  put(out, k, v) {               // the rows a value is stored as
    if (v == null) return;
    const s = JSON.stringify(v);
    if (s.length <= CHUNK_MAX || typeof v !== 'object') { out.set(k, s); return }
    for (const g in v) this.put(out, k + '\u0000' + g, v[g]);       // big branches (e.g. recordings) are split further, row by row
  }
  topRows(out, n) { const v = this.tree ? this.tree[n] : null; if (v == null) return; if (typeof v !== 'object') this.put(out, n, v); else for (const c in v) this.put(out, n + '/' + c, v[c]) }
  flush() {
    if (this.flushT) { clearTimeout(this.flushT); this.flushT = null }
    if (!this.rows) this.rows = new Map();
    const want = new Map(), old = new Set(), under = (k, u) => k === u || k.startsWith(u + '/') || k.startsWith(u + '\u0000');
    if (this.dirtyAll) { for (const k of this.rows.keys()) old.add(k); for (const n in (this.tree || {})) this.topRows(want, n) }
    else {
      for (const n of this.dirtyTop) this.topRows(want, n);
      for (const key of this.dirty) { const [n, c] = key.split('/'); if (!this.dirtyTop.has(n)) this.put(want, key, getIn(this.tree, [n, c])) }
      for (const k of this.rows.keys()) {
        const n = k.split(/[\/\u0000]/)[0];
        if (this.dirtyTop.has(n)) { if (under(k, n)) old.add(k); continue }
        if (k === n) { if ([...this.dirty].some(d => d.startsWith(n + '/'))) old.add(k); continue }
        for (const d of this.dirty) if (under(k, d)) { old.add(k); break }
      }
    }
    for (const k of old) if (!want.has(k)) { this.sql.exec('DELETE FROM kv WHERE k = ?', k); this.rows.delete(k) }
    for (const [k, v] of want) if (this.rows.get(k) !== v) { this.sql.exec('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, v); this.rows.set(k, v) }
    this.dirty.clear(); this.dirtyTop.clear(); this.dirtyAll = false;
  }
  async alarm() {
    if (this.ctx.getWebSockets().length) { await this.ctx.storage.setAlarm(Date.now() + 2 * 3600e3); return }
    this.tree = null; this.dirty.clear(); this.dirtyTop.clear(); this.dirtyAll = false;
    if (this.flushT) { clearTimeout(this.flushT); this.flushT = null }
    await this.ctx.storage.deleteAll(); this.ft = false; this.rows = new Map(); this.initKv();
    this.name = ''; this.alarmSet = false;
  }

  /* ----- access rules ----- */
  withTeacher(sid) { const g = getIn(this.tree, ['grp']) || {}; return g.on === true && !!(g.g || {})[g.to] && ((g.m || {})[sid] || {}).g === g.to }     // the teacher is talking to this student's group
  isT(a) { return a.role === 't' || !!a.adm || (!!a.uid && a.uid === getIn(this.tree, ['meta', 'owner'])) }
  canRead(a, s) {
    if (this.kind === 's') return this.isT(a) || (s.length > 0 && s[0] !== 'sqk');    // race-quiz answer key is for the teacher only
    if (this.kind !== 'd') return true;
    return !!a.adm || (s[0] === 'teachers' && s[1] === a.uid && !!a.uid);
  }
  canWrite(a, s, v) {
    const k = this.kind;
    if (k === 'g' || k === 'b') return true;           // games are open; banks are gated when the socket opens
    if (k === 'd') return !!a.adm || (s[0] === 'teachers' && s[1] === a.uid && s.length === 3 && ((['name', 'live', 'lang', 'uihide'].includes(s[2]) && JSON.stringify(v || '').length < 2000) || (s[2] === 'photo' && (v == null || (typeof v === 'string' && v.length < 150000 && /^(data:image\/(jpeg|png|webp);base64,|https:\/\/)/.test(v)))) || (s[2] === 'photoSet' && (v == null || v === true))));
    if (a.role === 't') return true;                   // the session's teacher
    if (getIn(this.tree, ['meta', 'active']) !== true) return false;
    if (s[0] === 'roster' && s.length >= 2) {
      if (s.length === 2) return !!(v && typeof v === 'object' && typeof v.name === 'string' && v.name.trim() && v.name.length <= 30);
      if (!['name', 'online', 'hand', 'joined', 'renamed', 'feel'].includes(s[2]) || s.length > 3) return false;
      if (s[2] === 'feel') return v == null || (typeof v === 'object' && ['g', 'y', 'r'].includes(v.v) && typeof v.id === 'string' && v.id.length <= 24 && Object.keys(v).length === 2);   // check for understanding
      return s[2] !== 'name' || (typeof v === 'string' && v.trim().length > 0 && v.length <= 30);
    }
    if (s[0] === 'voice' && s.length >= 2 && s.length <= 3) {          // live voice: each student announces their own microphone
      if (getIn(this.tree, ['roster', s[1]]) == null) return false;
      if (v == null || (s.length === 3 && s[2] === 'm' && v === true)) return true;     // leaving or muting is always fine
      if (getIn(this.tree, ['meta', 'vmic']) !== true && !this.withTeacher(s[1])) return false;      // talking needs the teacher's permission, or the teacher being with this student's group
      if (getIn(this.tree, ['vblock', s[1]]) === true) return false;     // a student the teacher silenced stays silent until unblocked
      if (s.length === 3) return s[2] === 'm' && typeof v === 'boolean';
      return typeof v === 'object' && JSON.stringify(v).length < 300 && Object.keys(v).every(k => ['s', 'tr', 'm', 'n'].includes(k));
    }
    if (s[0] === 'mxr' && s.length === 2) {                          // math challenge: a student reports his own progress in the running set
      const q = getIn(this.tree, ['mxq']) || {};
      return q.st === 'run' && getIn(this.tree, ['roster', s[1]]) != null && !!v && typeof v === 'object' && v.id === q.id && typeof v.r === 'string' && /^[1h0]{0,20}$/.test(v.r) && v.r.length <= (+q.n || 0) && Object.keys(v).every(k => ['id', 'r', 't'].includes(k)) && (v.t == null || typeof v.t === 'number');
    }
    if (s[0] === 'sb' && s.length >= 2) return getIn(this.tree, ['roster', s[1]]) != null && JSON.stringify(v || '').length < 400000;
    if (s[0] === 'gs' && s.length === 3) {                           // groups: the members of a group write on one shared board (gs/<group>/<stroke>)
      const g = getIn(this.tree, ['grp']) || {}; if (g.on !== true || !(g.g || {})[s[1]]) return false;
      if (v == null) return true;
      return typeof v === 'object' && typeof v.u === 'string' && getIn(this.tree, ['roster', v.u]) != null && ((g.m || {})[v.u] || {}).g === s[1] && JSON.stringify(v).length < 400000;
    }
    if (s[0] === 'media' && s.length >= 2 && s.length <= 4) {          // student voice / video notes: media/<sid>/<mid>/<c0..c9|m|n|d>
      if (getIn(this.tree, ['roster', s[1]]) == null) return false;
      if (v == null) return true;                                      // a student may delete their own recordings
      const mine = getIn(this.tree, ['media', s[1]]) || {};
      if (s.length >= 3 && !mine[s[2]] && Object.keys(mine).length >= 12) return false;   // at most 12 recordings per student
      if (s.length === 4) return /^(c\d|m|n|d)$/.test(s[3]) && JSON.stringify(v).length <= 210000;
      if (s.length === 3) return typeof v === 'object' && Object.keys(v).every(k => /^(m|n|d)$/.test(k)) && JSON.stringify(v).length < 400;
      return false;
    }
    if (s[0] === 'sqa' && s.length === 3) {                          // race quiz: each student answers in order, once
      const [, sid, k] = s, sq = getIn(this.tree, ['sq']);
      if (!sq || sq.st !== 'run' || getIn(this.tree, ['roster', sid]) == null) return false;
      const mine = getIn(this.tree, ['sqa', sid]) || {};
      if (k === 'go') return !mine.go;
      if (!/^\d+$/.test(k)) return false; const i = +k;
      return !!mine.go && i < (+sq.n || 0) && mine[k] == null && (i === 0 || mine[i - 1] != null) && !!v && typeof v.c === 'string' && /^[ABCD]?$/.test(v.c);
    }
    if (s[0] === 'qa' && s.length === 3) {
      const [, qid, sid] = s;
      if (v == null) {                                                 // take an answer back while more than 7 s remain (answers are hidden until the reveal)
        const q = getIn(this.tree, ['quiz']) || {};
        return q.st === 'q' && q.qid === qid && getIn(this.tree, ['roster', sid]) != null && (+q.lim || 0) - (Date.now() - (+q.start || 0)) / 1000 > 6.5;
      }
      return getIn(this.tree, ['quiz', 'st']) === 'q' && getIn(this.tree, ['quiz', 'qid']) === qid && getIn(this.tree, ['qa', qid, sid]) == null
        && getIn(this.tree, ['roster', sid]) != null && !!v && typeof v.c === 'string' && /^[ABCD]$/.test(v.c);
    }
    return false;
  }

  sqMark(s, v, now) {            // the room scores race-quiz answers so students never see the key in advance
    const [, sid, k] = s, sq = getIn(this.tree, ['sq']) || {};
    if (k === 'go') return { at: now };
    const i = +k, mine = getIn(this.tree, ['sqa', sid]) || {};
    const start = i === 0 ? ((mine.go && mine.go.at) || sq.at || now) : ((mine[i - 1] && mine[i - 1].at) || now);
    const lim = +((sq.lim || [])[i]) || 30, dt = Math.max(0, (now - start) / 1000), key = getIn(this.tree, ['sqk', String(i)]) || '';
    const ok = !!v.c && v.c === key && dt <= lim + 4;
    let streak = 0; for (let j = i - 1; j >= 0 && mine[j] && mine[j].ok; j--) streak++;
    const pts = ok ? Math.round(500 + 500 * Math.max(0, 1 - dt / lim)) + Math.min(streak, 5) * 50 : 0;
    return { c: v.c || '', at: now, ok, k: key, dt: Math.round(dt * 10) / 10, pts, p: ok ? (dt <= lim / 4 ? 2 : 1) : 0, s: ok ? streak + 1 : 0 };
  }

  /* ----- applying writes + fan-out ----- */
  apply(a, writes) {             // writes: [[segs, value]] — all checked first, then applied together
    const now = Date.now();
    for (const w of writes) {
      w[1] = clean(stamp(w[1], now));
      if (this.kind === 's' && a.role !== 't' && w[0][0] === 'qa' && w[1]) w[1].at = now;
      if (a.internal) continue;
      if (!this.canWrite(a, w[0], w[1])) return false;
      if (this.kind === 's' && a.role !== 't' && w[0][0] === 'sqa' && w[1]) w[1] = this.sqMark(w[0], w[1], now);
    }
    for (const [s, v] of writes) { this.tree = setIn(this.tree, s, v == null ? null : JSON.parse(JSON.stringify(v))); this.markDirty(s) }
    this.broadcast(writes);
    return true;
  }
  broadcast(writes) {
    for (const ws of this.ctx.getWebSockets()) {
      const subs = this.subs.get(ws); if (!subs || !subs.size) continue;
      for (const [i, S] of subs) {
        const ops = [];
        for (const [P, v] of writes) {
          if (S.length <= P.length && S.every((x, j) => x === P[j])) ops.push([P.slice(S.length).join('/'), v]);
          else if (P.length < S.length && P.every((x, j) => x === S[j])) ops.push(['', getIn(this.tree, S)]);
        }
        if (ops.length) { try { ws.send(JSON.stringify({ t: 'w', i, ops })) } catch (e) {} }
      }
    }
  }
  att(ws) { try { return ws.deserializeAttachment() || {} } catch (e) { return {} } }

  /* ----- HTTP (from the Worker only) ----- */
  async fetch(req) {
    const url = new URL(req.url), h = req.headers;
    this.setName(h.get('X-Room') || '');
    const who = { uid: h.get('X-Uid') || '', adm: h.get('X-Admin') === '1' };
    if (url.pathname === '/ws') {
      const pair = new WebSocketPair(); const [client, server] = Object.values(pair);
      let role = 'g';
      if (this.kind === 's') role = (who.adm || (who.uid && who.uid === getIn(this.tree, ['meta', 'owner']))) ? 't' : 's';
      else if (this.kind === 'b') role = 'o';
      else if (this.kind === 'd') role = who.adm ? 'a' : 'u';
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ uid: who.uid, adm: who.adm, role, od: {} });
      server.send(JSON.stringify({ t: 'hi', now: Date.now(), role }));
      return new Response(null, { status: 101, webSocket: client });
    }
    if (url.pathname === '/get') {
      const s = segsOf(url.searchParams.get('path'));
      if (!this.canRead(who, s)) return json({ error: 'PERMISSION_DENIED' }, 403);
      return json({ v: getIn(this.tree, s) });
    }
    if (url.pathname === '/upload' && req.method === 'POST') {
      if (this.kind !== 's' || !getIn(this.tree, ['meta', 'active'])) return json({ error: 'no session' }, 404);
      if (!(who.adm || (who.uid && who.uid === getIn(this.tree, ['meta', 'owner'])))) return json({ error: 'forbidden' }, 403);
      const buf = new Uint8Array(await req.arrayBuffer()); if (!buf.length) return json({ error: 'empty' }, 400);
      if (buf.length > FILE_MAX) return json({ error: 'big' }, 413);
      this.fileTables();
      const used = this.sql.exec('SELECT COALESCE(SUM(size),0) AS n FROM fmeta').one().n;
      if (used + buf.length > ROOM_FILES_MAX) return json({ error: 'big' }, 413);
      const fid = crypto.randomUUID().replace(/-/g, '').slice(0, 24), name = h.get('X-Name') || 'file', type = h.get('X-Type') || 'application/octet-stream';
      for (let i = 0, k = 0; i < buf.length; i += FILE_CHUNK, k++) this.sql.exec('INSERT INTO fdata (id, i, d) VALUES (?, ?, ?)', fid, k, buf.slice(i, i + FILE_CHUNK).buffer);
      this.sql.exec('INSERT INTO fmeta (id, name, type, size) VALUES (?, ?, ?, ?)', fid, name, type, buf.length);
      const code = this.name.slice(2), safe = encodeURIComponent(name.replace(/[\/\\?#]/g, '_'));
      return json({ id: fid, url: `/api/file/${code}/${fid}/${safe}` });
    }
    if (url.pathname === '/file') {
      this.fileTables();
      const fid = url.searchParams.get('id') || '', m = this.sql.exec('SELECT type, size FROM fmeta WHERE id = ?', fid).toArray()[0];
      if (!m) return json({ error: 'not found' }, 404);
      let a = 0, b = m.size - 1, st = 200; const rg = /bytes=(\d*)-(\d*)/.exec(h.get('range') || '');
      if (rg) { if (rg[1]) { a = +rg[1]; if (rg[2]) b = Math.min(+rg[2], m.size - 1) } else if (rg[2]) a = Math.max(0, m.size - +rg[2]); if (a > b || a >= m.size) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${m.size}` } }); st = 206 }
      const out = new Uint8Array(b - a + 1), c0 = Math.floor(a / FILE_CHUNK), c1 = Math.floor(b / FILE_CHUNK);
      for (const r of this.sql.exec('SELECT i, d FROM fdata WHERE id = ? AND i BETWEEN ? AND ? ORDER BY i', fid, c0, c1).toArray()) {
        const d = new Uint8Array(r.d), off = r.i * FILE_CHUNK, s0 = Math.max(a, off), s1 = Math.min(b + 1, off + d.length);
        if (s1 > s0) out.set(d.subarray(s0 - off, s1 - off), s0 - a);
      }
      const hd = { 'content-type': m.type, 'content-length': String(out.length), 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' };
      if (st === 206) hd['content-range'] = `bytes ${a}-${b}/${m.size}`;
      return new Response(out, { status: st, headers: hd });
    }
    if (url.pathname === '/init' && req.method === 'POST') {            // new class session (s rooms)
      if (getIn(this.tree, ['meta', 'active'])) return json({ error: 'exists' }, 409);
      const b = await req.json();
      this.tree = { meta: { active: true, created: Date.now(), locked: false, bgType: 'plain', timerEnd: 0, owner: b.owner }, tinfo: clean(b.tinfo) || {} };
      this.markDirty([]); this.flush();
      return json({ ok: true });
    }
    if (url.pathname === '/zlink' && this.kind === 'z') {              // a Zoom meeting's class code (internal; deleted 12h after it was last set)
      if (req.method === 'POST') {
        const b = await req.json().catch(() => ({})); if (!/^\d{6}$/.test(String(b.code || ''))) return json({ error: 'bad' }, 400);
        this.apply({ internal: true }, [[['code'], String(b.code)], [['at'], Date.now()]]); this.flush();
        await this.ctx.storage.setAlarm(Date.now() + EXPIRE_MS);
        return json({ ok: true });
      }
      return json({ code: getIn(this.tree, ['code']) || '' });
    }
    if (url.pathname === '/byemail' && this.kind === 'd') {              // directory: the BoardPlus account of a verified email (internal, used to link Saqr teachers)
      const e = (url.searchParams.get('e') || '').toLowerCase(), all = getIn(this.tree, ['teachers']) || {};
      let found = '';
      for (const [k, t] of Object.entries(all)) { if (t && String(t.email || '').toLowerCase() === e && !k.startsWith('sq_')) { found = k; break } }
      return json({ uid: found });
    }
    if (url.pathname === '/register' && req.method === 'POST') {        // directory: create or refresh a teacher profile
      const b = await req.json(), uid = who.uid; if (!uid) return json({ error: 'login' }, 401);
      const cur = getIn(this.tree, ['teachers', uid]), now = Date.now();
      let p;
      if (!cur) {
        const approve = getIn(this.tree, ['settings', 'approve']) === true;
        p = { name: String(b.name || (b.email || '').split('@')[0] || 'Teacher').slice(0, 60), email: b.email || '', photo: b.picture || '', created: now, last: now, active: who.adm || !approve, sessions: 0 };
      } else {
        p = { ...cur, email: b.email || cur.email || '', last: now };
        if (b.picture && !cur.photoSet) p.photo = b.picture;
        if (who.adm) p.active = true;
      }
      this.apply({ internal: true }, [[['teachers', uid], p]]);
      if (!cur) this.apply({ internal: true }, [[['stats', 'teachers'], (getIn(this.tree, ['stats', 'teachers']) || 0) + 1]]);
      return json({ uid, ...p, admin: who.adm, pending: !p.active && !cur?.suspended && getIn(this.tree, ['settings', 'approve']) === true });
    }
    if (url.pathname === '/joins' && req.method === 'POST' && this.kind === 'd') {   // directory: every student who joins a class board counts
      const uid = who.uid; if (!uid || !getIn(this.tree, ['teachers', uid])) return json({ error: 'login' }, 401);
      const n = Math.max(0, Math.min(200, Math.floor(+((await req.json().catch(() => ({}))).n) || 0))), day = new Date().toISOString().slice(0, 10);
      const tj = getIn(this.tree, ['teachers', uid, 'joins']), base = tj == null ? (+getIn(this.tree, ['teachers', uid, 'students']) || 0) : tj;
      let sj = getIn(this.tree, ['stats', 'joins']); if (sj == null) sj = Object.values(getIn(this.tree, ['teachers']) || {}).reduce((a, t) => a + (+(t && t.students) || 0), 0);
      this.apply({ internal: true }, [[['teachers', uid, 'joins'], base + n], [['stats', 'joins'], sj + n], [['stats', 'jdays', day], (getIn(this.tree, ['stats', 'jdays', day]) || 0) + n]]);
      return json({ ok: true });
    }
    if (url.pathname === '/vuse' && req.method === 'POST' && this.kind === 'd') {   // directory: live-voice bytes this month (total and per teacher)
      const q = await req.json().catch(() => ({})), b = Math.max(0, Math.min(30e6, Math.floor(+q.b) || 0)), m = /^\d{4}-\d{2}$/.test(q.m) ? q.m : '', uid = String(q.uid || '').slice(0, 128);
      if (b && m && uid && !/[.#$\[\]/]/.test(uid)) this.apply({ internal: true }, [[['stats', 'voice', m, 'b'], (+getIn(this.tree, ['stats', 'voice', m, 'b']) || 0) + b], [['stats', 'voice', m, 't', uid], (+getIn(this.tree, ['stats', 'voice', m, 't', uid]) || 0) + b]]);
      return json({ ok: true });
    }
    if (url.pathname === '/stat' && req.method === 'POST') {            // directory: count a new session
      const uid = who.uid, day = new Date().toISOString().slice(0, 10), mon = day.slice(0, 7);
      const sb = await req.json().catch(() => ({})), stu = Math.floor(+sb.stu);         // how many students the teacher has in his classes
      if (Number.isFinite(stu) && stu >= 0) this.apply({ internal: true }, [[['teachers', uid, 'students'], Math.min(stu, 5000)]]);
      this.apply({ internal: true }, [
        [['teachers', uid, 'sessions'], (getIn(this.tree, ['teachers', uid, 'sessions']) || 0) + 1],
        [['stats', 'days', day], (getIn(this.tree, ['stats', 'days', day]) || 0) + 1],
        [['stats', 'months', mon], (getIn(this.tree, ['stats', 'months', mon]) || 0) + 1],
        [['stats', 'sessions'], (getIn(this.tree, ['stats', 'sessions']) || 0) + 1]
      ]);
      return json({ ok: true });
    }
    return json({ error: 'not found' }, 404);
  }

  /* ----- WebSocket messages ----- */
  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw === 'ping') return;
    let m; try { m = JSON.parse(raw) } catch (e) { return }
    const a = this.att(ws), s = segsOf(m.p);
    const reply = o => { try { ws.send(JSON.stringify(o)) } catch (e) {} };
    switch (m.o) {
      case 'sub': {
        if (!this.canRead(a, s)) return reply({ t: 'err', i: m.i, e: 'PERMISSION_DENIED' });
        if (!this.subs.has(ws)) this.subs.set(ws, new Map());
        this.subs.get(ws).set(m.i, s);
        return reply({ t: 'snap', i: m.i, v: getIn(this.tree, s) });
      }
      case 'uns': { const m2 = this.subs.get(ws); if (m2) m2.delete(m.i); return }
      case 'g': return reply(this.canRead(a, s) ? { t: 'ok', r: m.r, v: getIn(this.tree, s) } : { t: 'err', r: m.r, e: 'PERMISSION_DENIED' });
      case 's': return reply(this.apply(a, [[s, m.v]]) ? { t: 'ok', r: m.r } : { t: 'err', r: m.r, e: 'PERMISSION_DENIED' });
      case 'u': {
        const w = Object.entries(m.v && typeof m.v === 'object' ? m.v : {}).map(([k, v]) => [s.concat(segsOf(k)), v]);
        return reply(this.apply(a, w) ? { t: 'ok', r: m.r } : { t: 'err', r: m.r, e: 'PERMISSION_DENIED' });
      }
      case 'od': { a.od = a.od || {}; a.od[s.join('/')] = m.v; if (JSON.stringify(a).length < 1900) ws.serializeAttachment(a); return }
      case 'odc': { if (a.od) { delete a.od[s.join('/')]; ws.serializeAttachment(a) } return }
    }
  }
  closed(ws) {
    const a = this.att(ws); this.subs.delete(ws);
    for (const p in (a.od || {})) {
      const v = a.od[p], s = segsOf(p);
      const w = (v && typeof v === 'object') ? Object.entries(v).map(([k, x]) => [s.concat(segsOf(k)), x]) : [[s, v]];
      this.apply(a, w);
    }
  }
  async webSocketClose(ws, code) { this.closed(ws); try { ws.close(code === 1005 ? 1000 : code, 'bye') } catch (e) {} }
  async webSocketError(ws) { this.closed(ws) }
}
