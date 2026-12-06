// GET /members/api/content
// Current announcements (expired ones hidden, pinned first, newest first) and member document/links list.

import { accessUser, isEditor, json } from "../../_lib/access.js";
import { load, today } from "../../_lib/content.js";

export async function onRequestGet({ request, env }) {
  const user = await accessUser(request, env, env.ACCESS_AUD);
  if (!user) return json({ error: "Not signed in." }, 403);
  if (!env.MEMBERS_KV) return json({ error: "Announcements are not set up yet." }, 503);

  const data = await load(env);
  const t = today();
  const announcements = data.announcements
    .filter((a) => !a.expires || a.expires >= t)
    .sort((a, b) => (b.pinned - a.pinned) || b.date.localeCompare(a.date));
  return json({ announcements, links: data.links, editor: isEditor(user, env) });
}
