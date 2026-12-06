// GET/PUT /members/admin/api/content  (officers only)
// /members/admin* is its own Cloudflare Access application limited to the editors, and this
// function also checks the signed-in email against EDITOR_EMAILS before reading or saving.

import { accessUser, isEditor, json } from "../../../_lib/access.js";
import { load, clean, CATEGORIES, KEY } from "../../../_lib/content.js";

async function editor(request, env) {
  const user = await accessUser(request, env, env.ACCESS_AUD_ADMIN);
  return user && isEditor(user, env) ? user : null;
}

export async function onRequestGet({ request, env }) {
  const user = await editor(request, env);
  if (!user) return json({ error: "Only chapter editors can open this page." }, 403);
  if (!env.MEMBERS_KV) return json({ error: "Storage is not connected yet (MEMBERS_KV)." }, 503);
  return json({ ...(await load(env)), categories: CATEGORIES, user });
}

export async function onRequestPut({ request, env }) {
  const user = await editor(request, env);
  if (!user) return json({ error: "Only chapter editors can save." }, 403);
  if (!env.MEMBERS_KV) return json({ error: "Storage is not connected yet (MEMBERS_KV)." }, 503);

  let body;
  try { body = await request.json(); } catch (e) { return json({ error: "Bad request." }, 400); }

  const current = await load(env);
  if ((body.base || null) !== current.updated) {
    return json({ error: "Someone else saved changes while you were editing. Reload the page and make your change again." }, 409);
  }

  let data;
  try { data = clean(body); } catch (e) { return json({ error: e.message }, 400); }

  const record = { ...data, updated: new Date().toISOString(), updatedBy: user };
  await env.MEMBERS_KV.put(KEY, JSON.stringify(record));
  return json(record);
}
