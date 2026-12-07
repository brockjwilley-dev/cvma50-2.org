// Editor area gate (/members/admin pages and APIs). Runs after functions/members/_middleware.js,
// so the visitor is already a signed-in member. Here they must also be listed in EDITOR_EMAILS
// and have passed 2FA (authenticator-app code on this sign-in, or a remembered device).

import { isEditor, json } from "../../_lib/access.js";
import { hasTwoStep } from "../../_lib/totp.js";

export async function onRequest(context) {
  const { request, env, next, data } = context;
  const url = new URL(request.url);
  const api = url.pathname.startsWith("/members/admin/api/");
  const user = data.user;

  if (!user || !isEditor(user.email, env)) {
    if (api) return json({ error: "Only chapter editors can do this." }, 403);
    return new Response(null, { status: 302, headers: { Location: "/members/?e=editor", "Cache-Control": "no-store" } });
  }
  if (!(await hasTwoStep(request, env, user, data.sess))) {
    if (api) return json({ error: "Enter your 2FA code first. Reload the page.", mfa: true }, 401);
    return new Response(null, { status: 302, headers: { Location: "/members/2fa?next=/members/admin/", "Cache-Control": "no-store" } });
  }
  data.editor = user.email;
  return next();
}
