// Two-step sign-in for editors (not a route: exports no onRequest).
// Editors (Pages variable EDITOR_EMAILS) sign in with their normal site password, then need a
// 6-digit code from an authenticator app (TOTP, RFC 6238) to open /members/admin.
//
// Stored on the user record (MEMBERS_KV user:<email>):
//   totp        { s: AES-GCM encrypted secret, last: last used 30-second step, on: ISO date }
//   totpPending { s, exp }   secret shown as a QR code but not confirmed with a code yet
//   backup      [sha256...]  8 one-time backup codes, hashed
//   tv          number bumped when 2FA is reset; ends remembered devices and 2FA'd sessions
// Other KV keys:
//   dev:<sha256 of cookie token>  "remember this device" for 30 days  { email, tv, exp }
// The session record (sess:...) gets mfa: { until, tv } after a good code.

import { putUser } from "./auth.js";

const enc = new TextEncoder();
export const DEVICE_COOKIE = "cvma_d";
export const DEVICE_DAYS = 30;
const MFA_HOURS = 12;          // without "remember", a code lasts 12 hours on this sign-in
const STEP = 30, DIGITS = 6;
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function hex(buf) { return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join(""); }
function unhex(s) { return Uint8Array.from(s.match(/../g).map((h) => parseInt(h, 16))); }
async function sha256(s) { return hex(await crypto.subtle.digest("SHA-256", enc.encode(s))); }
const rand = (n) => crypto.getRandomValues(new Uint8Array(n));

function base32(bytes) {
  let bits = 0, val = 0, out = "";
  for (const b of bytes) {
    val = (val << 8) | b; bits += 8;
    while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  return out;
}

// ---------- secret kept encrypted with a key made from PASSWORD_PEPPER ----------
async function aesKey(env) {
  const raw = await crypto.subtle.digest("SHA-256", enc.encode("cvma-totp\u0000" + env.PASSWORD_PEPPER));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}
async function seal(bytes, env) {
  const iv = rand(12);
  return hex(iv) + ":" + hex(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(env), bytes));
}
async function unseal(s, env) {
  const [iv, ct] = s.split(":");
  return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unhex(iv) }, await aesKey(env), unhex(ct)));
}

// ---------- codes ----------
async function hotp(secret, counter) {
  const msg = new Uint8Array(8);
  let c = counter;
  for (let i = 7; i >= 0; i--) { msg[i] = c & 255; c = Math.floor(c / 256); }
  const key = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const h = new Uint8Array(await crypto.subtle.sign("HMAC", key, msg));
  const o = h[19] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 10 ** DIGITS).padStart(DIGITS, "0");
}

// Returns the matching time step (one step either side allowed for phone clock drift), or -1.
async function matchStep(secret, code, after) {
  const now = Math.floor(Date.now() / 1000 / STEP);
  for (const step of [now - 1, now, now + 1]) {
    if (step > after && (await hotp(secret, step)) === code) return step;
  }
  return -1;
}

const digitsOnly = (v) => String(v || "").replace(/\s+/g, "");
const backupNorm = (v) => String(v || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const backupHash = (code, env) => sha256("cvma-backup\u0000" + env.PASSWORD_PEPPER + "\u0000" + backupNorm(code));

// ---------- setup ----------
// New secret for the QR code; saved as pending until the editor types a code from it.
export async function startSetup(env, user, issuer) {
  const secret = rand(20), b32 = base32(secret);
  user.totpPending = { s: await seal(secret, env), exp: Date.now() + 20 * 60e3 };
  await putUser(env, user);
  const label = encodeURIComponent(issuer) + ":" + encodeURIComponent(user.email);
  return { secret: b32.replace(/(.{4})/g, "$1 ").trim(), uri: `otpauth://totp/${label}?secret=${b32}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30` };
}

// Confirms the pending secret with a code; turns 2FA on and returns 8 backup codes.
export async function confirmSetup(env, user, code) {
  const p = user.totpPending;
  if (!p || p.exp < Date.now()) return { error: "The setup timed out. Start again." };
  const step = await matchStep(await unseal(p.s, env), digitsOnly(code), -1);
  if (step < 0) return { error: "That code doesn't match. Check the app shows CVMA 50-2 and try the newest code." };
  user.totp = { s: p.s, last: step, on: new Date().toISOString() };
  delete user.totpPending;
  const codes = await newBackupCodes(env, user);
  await putUser(env, user);
  return { codes };
}

// Makes 8 fresh one-time codes like "k7mq-3xpw" (old ones stop working). Caller saves the user.
export async function newBackupCodes(env, user) {
  const a = "abcdefghjkmnpqrstuvwxyz23456789", codes = [];
  for (let i = 0; i < 8; i++) {
    const s = [...rand(8)].map((x) => a[x % a.length]).join("");
    codes.push(s.slice(0, 4) + "-" + s.slice(4));
  }
  user.backup = await Promise.all(codes.map((c) => backupHash(c, env)));
  return codes;
}

// Checks an app code or a backup code. Returns "app", "backup" or null. Saves the user on success.
export async function checkCode(env, user, input) {
  if (!user.totp) return null;
  const code = digitsOnly(input);
  if (/^\d{6}$/.test(code)) {
    const step = await matchStep(await unseal(user.totp.s, env), code, user.totp.last ?? -1);
    if (step < 0) return null;
    user.totp.last = step;            // the same code can't be used twice
    await putUser(env, user);
    return "app";
  }
  if (backupNorm(input).length === 8) {
    const h = await backupHash(input, env), i = (user.backup || []).indexOf(h);
    if (i < 0) return null;
    user.backup.splice(i, 1);
    await putUser(env, user);
    return "backup";
  }
  return null;
}

// Another editor turns 2FA off for this account; they set it up again next time they open the editor.
export async function resetTwoStep(env, user) {
  delete user.totp; delete user.totpPending; delete user.backup;
  user.tv = (user.tv || 0) + 1;
  await putUser(env, user);
}

// ---------- this sign-in / this device ----------
function readCookie(request, name) {
  const m = (request.headers.get("Cookie") || "").match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"));
  return m ? m[1] : null;
}

export const sessionHasMfa = (sess, user) => !!(sess && sess.s.mfa && sess.s.mfa.until > Date.now() && sess.s.mfa.tv === (user.tv || 0));

export async function markSession(env, sess, user) {
  sess.s.mfa = { until: Date.now() + MFA_HOURS * 3600e3, tv: user.tv || 0 };
  const ttl = Math.max(60, Math.floor((sess.s.exp - Date.now()) / 1000));
  await env.MEMBERS_KV.put(sess.key, JSON.stringify(sess.s), { expirationTtl: ttl });
}

export async function rememberDevice(env, user) {
  const token = hex(rand(32)), ttl = DEVICE_DAYS * 86400;
  await env.MEMBERS_KV.put("dev:" + (await sha256(token)), JSON.stringify({ email: user.email, tv: user.tv || 0, exp: Date.now() + ttl * 1000 }), { expirationTtl: ttl });
  return `${DEVICE_COOKIE}=${token}; Path=/members; HttpOnly; Secure; SameSite=Strict; Max-Age=${ttl}`;
}

async function deviceKey(request) {
  const t = readCookie(request, DEVICE_COOKIE);
  return t && /^[0-9a-f]{64}$/.test(t) ? "dev:" + (await sha256(t)) : null;
}

export async function deviceRemembered(request, env, user) {
  const key = await deviceKey(request);
  const raw = key ? await env.MEMBERS_KV.get(key) : null;
  if (!raw) return false;
  const d = JSON.parse(raw);
  return d.email === user.email && d.tv === (user.tv || 0) && d.exp > Date.now();
}

export async function forgetDevice(request, env) {
  const key = await deviceKey(request);
  if (key) await env.MEMBERS_KV.delete(key);
  return `${DEVICE_COOKIE}=; Path=/members; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

// True when this signed-in editor has passed 2FA (this sign-in, or a remembered device).
export async function hasTwoStep(request, env, user, sess) {
  if (!user.totp) return false;
  if (sessionHasMfa(sess, user)) return true;
  if (await deviceRemembered(request, env, user)) {
    await markSession(env, sess, user);   // saves a device lookup on the next 12 hours of clicks
    return true;
  }
  return false;
}

