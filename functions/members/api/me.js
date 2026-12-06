// GET /members/api/me  - who is signed in (used by the change-password page).

import { json } from "../../_lib/access.js";

export async function onRequestGet({ data }) {
  const u = data.user;
  if (!u) return json({ error: "Not signed in." }, 401);
  return json({ name: u.name, road: u.road || "", email: u.email, mustChange: !!u.mustChange });
}
