// GET /members/api/auth/logout  - ends this browser's session.

import { endSession, clearCookie, redirect } from "../../../_lib/auth.js";

export async function onRequestGet({ request, env }) {
  if (env.MEMBERS_KV) await endSession(request, env);
  return redirect("/members/login?out=1", clearCookie());
}
