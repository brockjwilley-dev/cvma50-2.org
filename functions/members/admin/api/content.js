// GET/PUT /members/admin/api/content  (officers only)
// functions/members/admin/_middleware.js lets only signed-in editors who passed 2FA reach this,
// and puts their email in data.editor.

import { json } from "../../../_lib/access.js";
import { load, clean, CATEGORIES, OFFICER_GROUPS, KEY } from "../../../_lib/content.js";

export async function onRequestGet({ env, data }) {
  const user = data.editor;
  if (!user) return json({ error: "Only chapter editors can open this page." }, 403);
  if (!env.MEMBERS_KV) return json({ error: "Storage is not connected yet (MEMBERS_KV)." }, 503);
  return json({ ...(await load(env)), categories: CATEGORIES, officerGroups: OFFICER_GROUPS, user });
}

export async function onRequestPut({ request, env, data: ctx }) {
  const user = ctx.editor;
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
