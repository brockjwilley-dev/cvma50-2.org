// GET /members/api/calendar
// Reads the PRIVATE "50-2 Member Meetings" Google Calendar through its secret iCal address
// (stored as the encrypted environment variable MEMBER_CAL_ICS in Cloudflare Pages) and
// returns upcoming events as JSON. /members/* is protected by Cloudflare Access, and this
// function also refuses any request that did not come through Access.

const TZ = "America/New_York";
const MAX_EVENTS = 40;
const HORIZON_DAYS = 400;

export async function onRequestGet({ request, env }) {
  const user = await accessUser(request, env);
  if (!user) return json({ error: "Not signed in." }, 403);
  if (!env.MEMBER_CAL_ICS) return json({ error: "Calendar is not connected yet." }, 503);

  let ics;
  try {
    const res = await fetch(env.MEMBER_CAL_ICS, { cf: { cacheTtl: 300, cacheEverything: true } });
    if (!res.ok) throw new Error("HTTP " + res.status);
    ics = await res.text();
  } catch (e) {
    return json({ error: "Could not load the calendar right now." }, 502);
  }

  const now = new Date();
  const from = new Date(now.getTime() - 24 * 3600e3);
  const to = new Date(now.getTime() + HORIZON_DAYS * 24 * 3600e3);
  const events = expand(parse(ics), from, to)
    .sort((a, b) => a.sort - b.sort)
    .slice(0, MAX_EVENTS)
    .map(({ sort, ...e }) => e);

  return json({ events, updated: now.toISOString() }, 200, { "Cache-Control": "private, max-age=120" });
}

// ---------- Cloudflare Access check ----------
// Verifies the signed Access token (header or CF_Authorization cookie) against the team's public keys.
const TEAM = "https://throbbing-grass-1dc6.cloudflareaccess.com";
let certCache = null;

async function accessUser(request, env) {
  const team = env.ACCESS_TEAM_DOMAIN || TEAM;
  let token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token) {
    const m = (request.headers.get("Cookie") || "").match(/(?:^|;\s*)CF_Authorization=([^;]+)/);
    token = m && m[1];
  }
  if (!token) return null;
  try {
    const [h, p, sig] = token.split(".");
    const dec = (x) => JSON.parse(new TextDecoder().decode(b64(x)));
    const header = dec(h), payload = dec(p);
    if (payload.iss !== team) return null;
    if (!payload.exp || payload.exp * 1000 < Date.now()) return null;
    if (env.ACCESS_AUD && ![].concat(payload.aud).includes(env.ACCESS_AUD)) return null;
    if (!certCache || certCache.t < Date.now() - 3600e3) {
      const r = await fetch(team + "/cdn-cgi/access/certs");
      certCache = { t: Date.now(), keys: (await r.json()).keys };
    }
    const jwk = certCache.keys.find((k) => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64(sig), new TextEncoder().encode(h + "." + p));
    return ok ? payload.email || "member" : null;
  } catch (e) {
    return null;
  }
}

function b64(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(s + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "X-Robots-Tag": "noindex", ...headers },
  });
}

// ---------- iCal parsing ----------
function unfold(text) {
  return text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "");
}

function unescapeText(v) {
  return v.replace(/\\n/gi, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\");
}

function parse(ics) {
  const lines = unfold(ics).split("\n");
  const out = [];
  let ev = null;
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") { ev = { exdates: [] }; continue; }
    if (line === "END:VEVENT") { if (ev && ev.start) out.push(ev); ev = null; continue; }
    if (!ev) continue;
    const i = line.indexOf(":");
    if (i < 0) continue;
    const left = line.slice(0, i), value = line.slice(i + 1);
    const [name, ...params] = left.split(";");
    const p = Object.fromEntries(params.map((x) => x.split("=")));
    switch (name) {
      case "SUMMARY": ev.title = unescapeText(value); break;
      case "LOCATION": ev.location = unescapeText(value); break;
      case "DESCRIPTION": ev.description = unescapeText(value); break;
      case "STATUS": ev.status = value; break;
      case "UID": ev.uid = value; break;
      case "RECURRENCE-ID": ev.recurrenceId = toDate(value, p); break;
      case "DTSTART": ev.start = toDate(value, p); break;
      case "DTEND": ev.end = toDate(value, p); break;
      case "RRULE": ev.rrule = Object.fromEntries(value.split(";").map((x) => x.split("="))); break;
      case "EXDATE": value.split(",").forEach((v) => ev.exdates.push(toDate(v, p).key)); break;
    }
  }
  return out;
}

// Dates are handled as "wall clock" values in the chapter's time zone.
// { y, m, d, hh, mm, allDay, utc, key }
function toDate(v, p) {
  const allDay = p.VALUE === "DATE" || /^\d{8}$/.test(v);
  const y = +v.slice(0, 4), m = +v.slice(4, 6), d = +v.slice(6, 8);
  let hh = 0, mm = 0;
  if (!allDay) { hh = +v.slice(9, 11); mm = +v.slice(11, 13); }
  let w = { y, m, d, hh, mm, allDay };
  if (!allDay && v.endsWith("Z")) w = fromUtc(Date.UTC(y, m - 1, d, hh, mm));
  w.key = `${w.y}${pad(w.m)}${pad(w.d)}`;
  return w;
}

function fromUtc(ms) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(ms));
  const g = (t) => +parts.find((x) => x.type === t).value;
  return { y: g("year"), m: g("month"), d: g("day"), hh: g("hour"), mm: g("minute"), allDay: false };
}

const pad = (n) => String(n).padStart(2, "0");
const wallMs = (w) => Date.UTC(w.y, w.m - 1, w.d, w.hh, w.mm);
function fromWallMs(ms, allDay) {
  const t = new Date(ms);
  const w = { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), hh: t.getUTCHours(), mm: t.getUTCMinutes(), allDay };
  w.key = `${w.y}${pad(w.m)}${pad(w.d)}`;
  return w;
}

// ---------- recurrence ----------
const DAYS = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };

function expand(list, from, to) {
  const fromMs = wallMs(fromUtc(from.getTime()));
  const toMs = wallMs(fromUtc(to.getTime()));
  const overrides = new Map();
  for (const e of list) if (e.recurrenceId && e.uid) overrides.set(e.uid + "|" + e.recurrenceId.key, e);

  const out = [];
  const push = (e, s) => {
    if (e.status === "CANCELLED") return;
    const dur = e.end ? wallMs(e.end) - wallMs(e.start) : (e.start.allDay ? 864e5 : 0);
    const endMs = wallMs(s) + dur;
    if (endMs < fromMs || wallMs(s) > toMs) return;
    out.push({
      title: e.title || "Chapter event",
      location: e.location || "",
      description: e.description || "",
      allDay: !!s.allDay,
      start: iso(s),
      end: dur ? iso(fromWallMs(endMs, s.allDay)) : null,
      sort: wallMs(s),
    });
  };

  for (const e of list) {
    if (e.recurrenceId) { push(e, e.start); continue; }
    if (!e.rrule) { push(e, e.start); continue; }
    for (const s of occurrences(e, toMs)) {
      if (e.exdates.includes(s.key)) continue;
      if (overrides.has(e.uid + "|" + s.key)) continue;
      push(e, s);
    }
  }
  return out;
}

function occurrences(e, toMs) {
  const r = e.rrule, start = e.start, res = [];
  const freq = r.FREQ, interval = +(r.INTERVAL || 1);
  const count = r.COUNT ? +r.COUNT : Infinity;
  const until = r.UNTIL ? wallMs(toDate(r.UNTIL, {})) : Infinity;
  const limit = Math.min(until, toMs);
  const add = (w) => { if (res.length < count && wallMs(w) >= wallMs(start) && wallMs(w) <= limit) res.push(w); };
  const at = (y, m, d) => fromWallMs(Date.UTC(y, m - 1, d, start.hh, start.mm), start.allDay);

  if (freq === "DAILY") {
    for (let ms = wallMs(start); ms <= limit && res.length < count; ms += interval * 864e5) add(fromWallMs(ms, start.allDay));
  } else if (freq === "WEEKLY") {
    const byday = r.BYDAY ? r.BYDAY.split(",").map((x) => DAYS[x.slice(-2)]) : [new Date(wallMs(start)).getUTCDay()];
    const weekStart = wallMs(start) - new Date(wallMs(start)).getUTCDay() * 864e5;
    for (let w = weekStart; w <= limit && res.length < count; w += interval * 7 * 864e5) {
      for (const dow of byday.sort()) {
        const day = new Date(w + dow * 864e5);
        add(at(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate()));
      }
    }
  } else if (freq === "MONTHLY") {
    for (let i = 0; res.length < count; i += interval) {
      const y = start.y + Math.floor((start.m - 1 + i) / 12), m = ((start.m - 1 + i) % 12) + 1;
      if (Date.UTC(y, m - 1, 1) > limit) break;
      if (r.BYDAY) {
        for (const tok of r.BYDAY.split(",")) {
          const n = parseInt(tok, 10) || +(r.BYSETPOS || 1), dow = DAYS[tok.slice(-2)];
          const d = nthWeekday(y, m, dow, n);
          if (d) add(at(y, m, d));
        }
      } else {
        const d = r.BYMONTHDAY ? +r.BYMONTHDAY : start.d;
        if (d <= new Date(Date.UTC(y, m, 0)).getUTCDate()) add(at(y, m, d));
      }
    }
  } else if (freq === "YEARLY") {
    for (let y = start.y; Date.UTC(y, 0, 1) <= limit && res.length < count; y += interval) add(at(y, start.m, start.d));
  } else {
    res.push(start);
  }
  return res;
}

function nthWeekday(y, m, dow, n) {
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  if (n > 0) {
    const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    const d = 1 + ((dow - first + 7) % 7) + (n - 1) * 7;
    return d <= last ? d : null;
  }
  const lastDow = new Date(Date.UTC(y, m - 1, last)).getUTCDay();
  const d = last - ((lastDow - dow + 7) % 7) + (n + 1) * 7;
  return d >= 1 ? d : null;
}

function iso(w) {
  return w.allDay ? `${w.y}-${pad(w.m)}-${pad(w.d)}` : `${w.y}-${pad(w.m)}-${pad(w.d)}T${pad(w.hh)}:${pad(w.mm)}`;
}
