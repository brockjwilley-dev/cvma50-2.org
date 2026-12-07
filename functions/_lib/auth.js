// Site-run member accounts (not a route: exports no onRequest).
// Everything lives in the KV namespace bound as MEMBERS_KV:
//   user:<email>     account record; KV metadata holds the summary the officer list shows
//   sess:<sha256>    sign-in session (the cookie holds the random token, KV only its hash)
//   rl:<kind>:<id>   failed-attempt counters that expire on their own
// Passwords: PBKDF2-SHA256 with a per-user salt and the Pages secret PASSWORD_PEPPER.

const enc = new TextEncoder();
export const COOKIE = "cvma_s";
const SESSION_DAYS = 180;          // stay signed in about six months
const RENEW_AFTER_DAYS = 30;       // push the expiry out again once a month of use
const DEFAULT_ITERATIONS = 20000;  // raise with the Pages variable PASSWORD_ITERATIONS (Workers caps it at 100000)
export const MIN_PASSWORD = 10;

export const normEmail = (v) => String(v || "").trim().toLowerCase().slice(0, 200);
export const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
export const str = (v, max) => String(v == null ? "" : v).replace(/[\r\n\t]+/g, " ").trim().slice(0, max);

function hex(buf) { return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join(""); }
function unhex(s) { return Uint8Array.from(s.match(/../g).map((h) => parseInt(h, 16))); }
async function sha256(s) { return hex(await crypto.subtle.digest("SHA-256", enc.encode(s))); }
function randomHex(bytes) { return hex(crypto.getRandomValues(new Uint8Array(bytes))); }

export function ready(env) {
  if (!env.MEMBERS_KV) return "Member sign-in is not set up yet (MEMBERS_KV).";
  if (!env.PASSWORD_PEPPER) return "Member sign-in is not set up yet (PASSWORD_PEPPER).";
  return null;
}

// ---------- passwords ----------
function iterations(env) {
  const n = parseInt(env.PASSWORD_ITERATIONS, 10);
  return n >= 10000 && n <= 100000 ? n : DEFAULT_ITERATIONS;
}

async function derive(password, saltHex, iters, env) {
  const key = await crypto.subtle.importKey("raw", enc.encode(String(password) + "\u0000" + env.PASSWORD_PEPPER), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unhex(saltHex), iterations: iters }, key, 256));
}

export async function hashPassword(password, env) {
  const salt = randomHex(16), iters = iterations(env);
  return { hash: await derive(password, salt, iters, env), salt, iters };
}

export async function checkPassword(user, password, env) {
  if (!user || !user.hash) return false;
  const got = await derive(password, user.salt, user.iters, env);
  let diff = got.length ^ user.hash.length;
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ user.hash.charCodeAt(i);
  return diff === 0;
}

export const needsRehash = (user, env) => user.iters !== iterations(env);

export function passwordProblem(pw, email) {
  pw = String(pw || "");
  if (pw.length < MIN_PASSWORD) return "Use at least " + MIN_PASSWORD + " characters for your password.";
  if (pw.length > 200) return "That password is too long.";
  if (email && pw.toLowerCase().includes(email.split("@")[0])) return "Don't use your email name in your password.";
  return null;
}

// Temporary password an officer hands out, e.g. "rk7m-q3xp-9hwt" (easy to read aloud, no 0/o/1/l).
export function tempPassword() {
  const a = "abcdefghjkmnpqrstuvwxyz23456789", b = crypto.getRandomValues(new Uint8Array(12));
  const s = [...b].map((x) => a[x % a.length]).join("");
  return s.slice(0, 4) + "-" + s.slice(4, 8) + "-" + s.slice(8);
}

// ---------- accounts ----------
// status: "pending" (asked, waiting on an officer) | "active" | "disabled"
export async function getUser(env, email) {
  const raw = email ? await env.MEMBERS_KV.get("user:" + email) : null;
  return raw ? JSON.parse(raw) : null;
}

export async function putUser(env, u) {
  const meta = { n: u.name.slice(0, 80), r: (u.road || "").slice(0, 60), s: u.status, c: u.created, l: u.lastLogin || null, m: !!u.mustChange, t: !!u.totp };
  await env.MEMBERS_KV.put("user:" + u.email, JSON.stringify(u), { metadata: meta });
}

export async function listUsers(env) {
  const out = [];
  let cursor;
  do {
    const page = await env.MEMBERS_KV.list({ prefix: "user:", cursor });
    for (const k of page.keys) {
      const m = k.metadata || {};
      out.push({ email: k.name.slice(5), name: m.n || "", road: m.r || "", status: m.s || "pending", created: m.c || null, lastLogin: m.l || null, mustChange: !!m.m, has2fa: !!m.t });
    }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  return out;
}

// ---------- sessions ----------
function readCookie(request, name) {
  const m = (request.headers.get("Cookie") || "").match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"));
  return m ? m[1] : null;
}

export function sessionCookie(token, maxAge) {
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
export const clearCookie = () => sessionCookie("", 0);

// Creates a session; returns the Set-Cookie header value.
export async function startSession(env, user) {
  const token = randomHex(32), ttl = SESSION_DAYS * 86400;
  await env.MEMBERS_KV.put("sess:" + (await sha256(token)), JSON.stringify({ email: user.email, v: user.v || 0, exp: Date.now() + ttl * 1000 }), { expirationTtl: ttl });
  return sessionCookie(token, ttl);
}

export async function endSession(request, env) {
  const token = readCookie(request, COOKIE);
  if (token && /^[0-9a-f]{64}$/.test(token)) await env.MEMBERS_KV.delete("sess:" + (await sha256(token)));
}

// Returns { user, renewCookie, sess: { key, s } } for a signed-in active member, or null.
export async function currentMember(request, env) {
  if (!env.MEMBERS_KV) return null;
  const token = readCookie(request, COOKIE);
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  const key = "sess:" + (await sha256(token));
  const raw = await env.MEMBERS_KV.get(key);
  if (!raw) return null;
  const s = JSON.parse(raw);
  const user = await getUser(env, s.email);
  // A password reset, password change or disable bumps user.v, which ends older sessions.
  if (!user || user.status !== "active" || (user.v || 0) !== s.v) {
    await env.MEMBERS_KV.delete(key);
    return null;
  }
  let renewCookie = null;
  const ttl = SESSION_DAYS * 86400;
  if (s.exp - Date.now() < (SESSION_DAYS - RENEW_AFTER_DAYS) * 86400e3) {
    s.exp = Date.now() + ttl * 1000;
    await env.MEMBERS_KV.put(key, JSON.stringify(s), { expirationTtl: ttl });
    renewCookie = sessionCookie(token, ttl);
  }
  return { user, renewCookie, sess: { key, s } };
}

// ---------- slowing down repeated failures ----------
// KV counters are approximate (eventually consistent), which is fine for slowing guessing down.
export async function tooMany(env, kind, id, limit) {
  const n = parseInt((await env.MEMBERS_KV.get("rl:" + kind + ":" + id)) || "0", 10);
  return n >= limit;
}

export async function bump(env, kind, id, windowSec) {
  const key = "rl:" + kind + ":" + id;
  const n = parseInt((await env.MEMBERS_KV.get(key)) || "0", 10) + 1;
  await env.MEMBERS_KV.put(key, String(n), { expirationTtl: Math.max(60, windowSec) });
}

export const clearCount = (env, kind, id) => env.MEMBERS_KV.delete("rl:" + kind + ":" + id);
export const clientIp = (request) => request.headers.get("CF-Connecting-IP") || "unknown";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Blocks form posts from other sites.
export function sameOrigin(request) {
  const o = request.headers.get("Origin");
  return !o || o === new URL(request.url).origin;
}

// Only allow redirects back into the members area (the editor area checks 2FA itself).
export function safeNext(v) {
  v = String(v || "");
  return /^\/members\/[A-Za-z0-9\-_/.]*$/.test(v) && !v.includes("..") && !v.startsWith("/members/api/") ? v : "/members/";
}

export function redirect(location, cookie) {
  const h = new Headers({ Location: location, "Cache-Control": "no-store" });
  if (cookie) h.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers: h });
}
