// GET  /members/api/feed -> { url } the member's private calendar-subscription link (made on first use)
// POST /members/api/feed -> { url } a new link; the old one stops working

import { json } from "../../_lib/access.js";
import { sameOrigin } from "../../_lib/auth.js";
import { feedKey, feedUrl } from "../../_lib/feed.js";

export async function onRequestGet({ request, env, data }) {
  if (!data.user) return json({ error: "Not signed in." }, 401);
  return json({ url: feedUrl(request, await feedKey(env, data.user, false)) });
}

export async function onRequestPost({ request, env, data }) {
  if (!data.user) return json({ error: "Not signed in." }, 401);
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 400);
  return json({ url: feedUrl(request, await feedKey(env, data.user, true)) });
}
