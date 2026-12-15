// POST /members/admin/api/photo-upload
// Stores an already-resized/blurred JPEG (processed client-side in the admin page's upload
// tool) in the R2 bucket bound as PHOTOS_R2. functions/members/admin/_middleware.js gates
// this to signed-in editors who passed 2FA.

import { json } from "../../../_lib/access.js";

const MAX_BYTES = 8 * 1024 * 1024;
const TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function onRequestPost({ request, env, data }) {
  if (!data.editor) return json({ error: "Only chapter editors can upload." }, 403);
  if (!env.PHOTOS_R2) return json({ error: "Photo storage isn't connected yet (PHOTOS_R2 binding missing). See BUILD-NOTES.md." }, 503);

  let form;
  try { form = await request.formData(); } catch (e) { return json({ error: "Bad upload." }, 400); }
  const file = form.get("photo");
  if (!file || typeof file === "string") return json({ error: "No photo received." }, 400);
  if (file.size > MAX_BYTES) return json({ error: "That photo is too large (8MB max)." }, 400);
  const ext = TYPES[file.type];
  if (!ext) return json({ error: "Photo must be JPEG, PNG or WEBP." }, 400);

  const key = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
  await env.PHOTOS_R2.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
  return json({ file: "/photos/" + key });
}
