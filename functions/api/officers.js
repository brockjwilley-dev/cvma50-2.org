// GET /api/officers — public, read-only. Backs the officer roster on about.html.
// Returns the same officer names/roles/emails already shown on the public About page,
// so no auth needed. Officers edit the list at /members/admin/.

import { load } from "../_lib/content.js";

export async function onRequestGet({ env }) {
  const headers = { "Content-Type": "application/json", "Cache-Control": "public, max-age=120" };
  if (!env.MEMBERS_KV) return new Response(JSON.stringify({ officers: [] }), { headers });
  const { officers } = await load(env);
  return new Response(JSON.stringify({ officers }), { headers });
}
