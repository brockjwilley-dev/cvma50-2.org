// GET /members/api/content
// Who is signed in, plus current announcements (expired ones hidden, pinned first, newest first) and member document/links list.

import { isEditor, json } from "../../_lib/access.js";
import { load, today } from "../../_lib/content.js";

export async function onRequestGet({ env, data }) {
  const u = data.user;
  if (!u) return json({ error: "Not signed in." }, 401);
  if (!env.MEMBERS_KV) return json({ error: "Announcements are not set up yet." }, 503);

  const c = await load(env);
  const t = today();
  const announcements = c.announcements
    .filter((a) => !a.expires || a.expires >= t)
    .sort((a, b) => (b.pinned - a.pinned) || b.date.localeCompare(a.date));
  return json({ announcements, links: c.links, editor: isEditor(u.email, env), me: { name: u.name, road: u.road || "", email: u.email } });
}
