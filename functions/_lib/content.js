// Member announcements and links, stored as one JSON record in the KV namespace bound as MEMBERS_KV.

export const KEY = "members-content";
export const CATEGORIES = ["Minutes", "Bylaws & SOPs", "Forms", "Links"];
const MAX_ANN = 50, MAX_LINKS = 100;

export async function load(env) {
  const raw = await env.MEMBERS_KV.get(KEY);
  const data = raw ? JSON.parse(raw) : {};
  return { announcements: data.announcements || [], links: data.links || [], updated: data.updated || null, updatedBy: data.updatedBy || null };
}

const str = (v, max) => String(v == null ? "" : v).replace(/\r\n?/g, "\n").trim().slice(0, max);
const day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : "");
const id = (v) => (/^[a-z0-9]{6,20}$/.test(v || "") ? v : Math.random().toString(36).slice(2, 12));

// Cleans an editor's submission. Throws an Error with a readable message if something is wrong.
export function clean(input) {
  const ann = (Array.isArray(input.announcements) ? input.announcements : []).slice(0, MAX_ANN).map((a, i) => {
    const out = { id: id(a.id), title: str(a.title, 120), body: str(a.body, 4000), date: day(a.date), expires: day(a.expires), pinned: !!a.pinned };
    if (!out.title) throw new Error("Announcement " + (i + 1) + " needs a title.");
    if (!out.date) throw new Error("Announcement " + (i + 1) + " needs a date.");
    return out;
  });
  const links = (Array.isArray(input.links) ? input.links : []).slice(0, MAX_LINKS).map((l, i) => {
    const out = { id: id(l.id), title: str(l.title, 120), url: str(l.url, 1000), category: CATEGORIES.includes(l.category) ? l.category : "Links", note: str(l.note, 300) };
    if (!out.title) throw new Error("Link " + (i + 1) + " needs a title.");
    let u;
    try { u = new URL(out.url); } catch (e) { throw new Error("Link \"" + out.title + "\" needs a full web address."); }
    if (u.protocol !== "https:") throw new Error("Link \"" + out.title + "\" must start with https://");
    return out;
  });
  return { announcements: ann, links };
}

// Today in Eastern time as YYYY-MM-DD, for hiding expired announcements.
export function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
}
