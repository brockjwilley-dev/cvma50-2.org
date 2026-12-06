// GET /cal/<key>.ics  - a member's private subscription to the member meeting calendar.
// Calendar apps fetch this on their own (no sign-in), so the random key in the address is the pass.
// Passes the Google Calendar feed through with attendee and organizer emails removed.
// The link stops working when the member's account is turned off, reset or removed.

import { getUser } from "../_lib/auth.js";
import { validKey } from "../_lib/feed.js";

const NAME = "CVMA 50-2 Meetings";
const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

export async function onRequestGet({ params, env }) {
  const key = String(params.key || "").replace(/\.ics$/i, "");
  if (!validKey(key) || !env.MEMBERS_KV || !env.MEMBER_CAL_ICS) return notFound();

  const email = await env.MEMBERS_KV.get("feed:" + key);
  const user = email ? await getUser(env, email) : null;
  if (!user || user.status !== "active" || user.feed !== key) return notFound();

  let ics;
  try {
    const res = await fetch(env.MEMBER_CAL_ICS, { cf: { cacheTtl: 300, cacheEverything: true } });
    if (!res.ok) throw new Error("HTTP " + res.status);
    ics = await res.text();
  } catch (e) {
    return new Response("Calendar unavailable", { status: 502, headers: { "Cache-Control": "no-store" } });
  }

  const out = [];
  for (const line of ics.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "").split("\n")) {
    if (!line) continue;
    if (/^(ATTENDEE|ORGANIZER|X-WR-CALNAME|X-PUBLISHED-TTL|REFRESH-INTERVAL)[;:]/i.test(line)) continue;
    out.push(line);
    if (line === "BEGIN:VCALENDAR") out.push("X-WR-CALNAME:" + NAME, "X-PUBLISHED-TTL:PT1H", "REFRESH-INTERVAL;VALUE=DURATION:PT1H");
  }

  return new Response(out.map(fold).join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="cvma50-2-meetings.ics"',
      "Cache-Control": "private, max-age=900",
      "X-Robots-Tag": "noindex",
    },
  });
}

// iCal lines are folded at 75 characters.
function fold(line) {
  if (line.length <= 74) return line;
  const parts = [line.slice(0, 74)];
  for (let i = 74; i < line.length; i += 73) parts.push(" " + line.slice(i, i + 73));
  return parts.join("\r\n");
}
