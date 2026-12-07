// GET/POST /members/admin/api/users  (editors with 2FA only, see admin/_middleware.js)
// GET  -> all member accounts (summary only, never password or 2FA data)
// POST {action, email, ...}:
//   approve | decline | disable | enable | remove | reset (returns a temporary password)
//   disable, remove and reset also turn off the member's calendar-subscription link
//   add {name, road, email}  -> active account with a temporary password (moving members over)
//   reset2fa  -> turns another editor's 2FA off (lost phone); they set it up again next visit

import { isEditor, json } from "../../../_lib/access.js";
import { resetTwoStep } from "../../../_lib/totp.js";
import { dropFeed } from "../../../_lib/feed.js";
import { ready, normEmail, validEmail, str, getUser, putUser, listUsers, hashPassword, tempPassword, clearCount, sameOrigin } from "../../../_lib/auth.js";

export async function onRequestGet({ env, data }) {
  const who = data.editor;
  if (!who) return json({ error: "Only chapter editors can open this page." }, 403);
  const notReady = ready(env);
  if (notReady) return json({ error: notReady }, 503);
  const users = (await listUsers(env)).sort((a, b) => (a.status === "pending" ? -1 : 0) - (b.status === "pending" ? -1 : 0) || a.name.localeCompare(b.name));
  for (const u of users) u.editor = isEditor(u.email, env);
  return json({ users, me: who });
}

export async function onRequestPost({ request, env, data }) {
  const who = data.editor;
  if (!who) return json({ error: "Only chapter editors can change accounts." }, 403);
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 400);
  const notReady = ready(env);
  if (notReady) return json({ error: notReady }, 503);

  let b;
  try { b = await request.json(); } catch (e) { return json({ error: "Bad request." }, 400); }
  const email = normEmail(b.email), now = new Date().toISOString();

  if (b.action === "add") {
    const name = str(b.name, 80), road = str(b.road, 60);
    if (!name) return json({ error: "Enter the member's name." }, 400);
    if (!validEmail(email)) return json({ error: "Enter a valid email address." }, 400);
    if (await getUser(env, email)) return json({ error: "That email already has an account. Use Reset password instead." }, 409);
    const temp = tempPassword();
    await putUser(env, { email, name, road, status: "active", created: now, approvedBy: who, approvedAt: now, mustChange: true, v: 0, ...(await hashPassword(temp, env)) });
    return json({ ok: true, temp });
  }

  const user = await getUser(env, email);
  if (!user) return json({ error: "No account for that email." }, 404);

  switch (b.action) {
    case "approve":
    case "enable":
      Object.assign(user, { status: "active", approvedBy: who, approvedAt: now });
      break;
    case "disable":
      Object.assign(user, { status: "disabled", v: (user.v || 0) + 1 });
      await dropFeed(env, user);
      break;
    case "decline":
    case "remove":
      await dropFeed(env, user);
      await env.MEMBERS_KV.delete("user:" + email);
      return json({ ok: true, removed: true });
    case "reset2fa":
      if (email === who) return json({ error: "Another editor has to reset your 2FA." }, 400);
      if (!user.totp) return json({ error: "2FA is already off for that account." }, 409);
      await resetTwoStep(env, user);
      return json({ ok: true });
    case "reset": {
      const temp = tempPassword();
      Object.assign(user, await hashPassword(temp, env), { mustChange: true, v: (user.v || 0) + 1, resetBy: who, resetAt: now });
      await dropFeed(env, user);
      await putUser(env, user);
      await clearCount(env, "login", email);
      return json({ ok: true, temp });
    }
    default:
      return json({ error: "Unknown action." }, 400);
  }
  await putUser(env, user);
  return json({ ok: true });
}
