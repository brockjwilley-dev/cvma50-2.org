// Members area gate: every /members page and API needs a site sign-in, except the sign-in
// page itself and the auth endpoints. /members/admin also needs editor 2FA (admin/_middleware.js).

import { currentMember } from "../_lib/auth.js";
import { json } from "../_lib/access.js";

const OPEN = [/^\/members\/login(\.html)?$/, /^\/members\/api\/auth\//];

export async function onRequest(context) {
  const { request, env, next, data } = context;
  const url = new URL(request.url);
  if (OPEN.some((re) => re.test(url.pathname))) return next();

  const m = await currentMember(request, env);
  if (!m) {
    if (url.pathname.startsWith("/members/api/")) return json({ error: "Not signed in.", signin: true }, 401);
    return new Response(null, { status: 302, headers: { Location: "/members/login?next=" + encodeURIComponent(url.pathname), "Cache-Control": "no-store" } });
  }
  // A temporary password from an officer has to be replaced before anything else.
  if (m.user.mustChange && !/^\/members\/(password(\.html)?|api\/me)$/.test(url.pathname)) {
    if (url.pathname.startsWith("/members/api/")) return json({ error: "Set a new password first.", password: true }, 403);
    return new Response(null, { status: 302, headers: { Location: "/members/password", "Cache-Control": "no-store" } });
  }

  data.user = m.user;
  data.sess = m.sess;
  const res = await next();
  const out = new Response(res.body, res);
  out.headers.set("Cache-Control", "private, no-store");
  out.headers.set("X-Robots-Tag", "noindex");
  if (m.renewCookie) out.headers.append("Set-Cookie", m.renewCookie);
  return out;
}
