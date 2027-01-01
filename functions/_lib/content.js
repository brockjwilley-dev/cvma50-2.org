// Member announcements/links, SOPs/policies (members only), and the public officer roster, stored as one JSON record
// in the KV namespace bound as MEMBERS_KV.

export const KEY = "members-content";
export const CATEGORIES = ["Minutes", "Bylaws & SOPs", "Forms", "Links"];
export const OFFICER_GROUPS = ["Command", "Staff"];
const MAX_ANN = 50, MAX_LINKS = 100, MAX_OFFICERS = 30, MAX_PHOTOS = 60, MAX_SOPS = 40;

export async function load(env) {
  const raw = await env.MEMBERS_KV.get(KEY);
  const data = raw ? JSON.parse(raw) : {};
  return {
    announcements: data.announcements || [],
    links: data.links || [],
    officers: data.officers || [],
    photos: data.photos || [],
    sops: data.sops || [],
    updated: data.updated || null,
    updatedBy: data.updatedBy || null
  };
}

const str = (v, max) => String(v == null ? "" : v).replace(/\r\n?/g, "\n").trim().slice(0, max);
const day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : "");
const id = (v) => (/^[a-z0-9]{6,20}$/.test(v || "") ? v : Math.random().toString(36).slice(2, 12));
const emailOk = (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
// Either a plain file name (served from assets/img/photos/ in the repo, the old way), or
// "/photos/<file>" (served from R2 via the admin upload tool). Blocks path traversal either way.
const fileOk = (v) => /^(\/photos\/)?[a-z0-9][a-z0-9._-]{1,118}\.(jpg|jpeg|png|webp)$/i.test(v || "");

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
  const officers = (Array.isArray(input.officers) ? input.officers : []).slice(0, MAX_OFFICERS).map((o, i) => {
    const out = {
      id: id(o.id),
      group: OFFICER_GROUPS.includes(o.group) ? o.group : "Staff",
      role: str(o.role, 80),
      name: str(o.name, 100),
      email: str(o.email, 200).toLowerCase()
    };
    if (!out.role) throw new Error("Officer " + (i + 1) + " needs a role/title.");
    if (!out.name) throw new Error("Officer " + (i + 1) + " needs a name.");
    if (!emailOk(out.email)) throw new Error("Officer \"" + out.name + "\" has an invalid email address.");
    return out;
  });
  const photos = (Array.isArray(input.photos) ? input.photos : []).slice(0, MAX_PHOTOS).map((p, i) => {
    const out = { id: id(p.id), file: str(p.file, 120), title: str(p.title, 120), caption: str(p.caption, 300), date: day(p.date) };
    if (!out.file) throw new Error("Photo " + (i + 1) + " needs a file name.");
    if (!fileOk(out.file)) throw new Error("Photo \"" + out.file + "\" must be an uploaded photo (use the upload tool above) or a plain jpg/png/webp file name already in assets/img/photos/ — no folders or web addresses.");
    if (!out.title) throw new Error("Photo \"" + out.file + "\" needs a title.");
    return out;
  });
  // SOP text is members-only: it lives in KV, never in this public repo.
  const sops = (Array.isArray(input.sops) ? input.sops : []).slice(0, MAX_SOPS).map((p, i) => {
    const out = { id: id(p.id), title: str(p.title, 120), body: str(p.body, 20000), updated: day(p.updated) };
    if (!out.title) throw new Error("SOP " + (i + 1) + " needs a title.");
    if (!out.body) throw new Error("SOP \"" + out.title + "\" has no text.");
    return out;
  });
  return { announcements: ann, links, officers, photos, sops };
}

// Today in Eastern time as YYYY-MM-DD, for hiding expired announcements.
export function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
}
