// GET /api/gallery — public, read-only. Backs the photo grid on gallery.html.
// Returns the same photos already shown publicly, so no auth needed.
// Editors manage the list (and upload the actual image files via PR) at /members/admin/.

import { load } from "../_lib/content.js";

export async function onRequestGet({ env }) {
  const headers = { "Content-Type": "application/json", "Cache-Control": "public, max-age=120" };
  if (!env.MEMBERS_KV) return new Response(JSON.stringify({ photos: [] }), { headers });
  const { photos } = await load(env);
  return new Response(JSON.stringify({ photos }), { headers });
}
