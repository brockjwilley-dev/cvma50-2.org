// GET /members/api/sops
// Chapter SOPs and policies for the /members/sop page. Any signed-in member.

import { json } from "../../_lib/access.js";
import { load } from "../../_lib/content.js";

export async function onRequestGet({ env, data }) {
  if (!data.user) return json({ error: "Not signed in." }, 401);
  if (!env.MEMBERS_KV) return json({ error: "SOPs are not set up yet." }, 503);
  return json({ sops: (await load(env)).sops });
}
