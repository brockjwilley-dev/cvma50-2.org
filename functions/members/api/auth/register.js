// POST /members/api/auth/register  (JSON from /member-access.html)
// Creates a "pending" account. Nothing is unlocked until an officer approves it on /members/admin/.

import { ready, normEmail, validEmail, str, getUser, putUser, hashPassword, passwordProblem,
  tooMany, bump, clientIp, sameOrigin } from "../../../_lib/auth.js";
import { json } from "../../../_lib/access.js";

export async function onRequestPost({ request, env }) {
  const notReady = ready(env);
  if (notReady) return json({ error: notReady }, 503);
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 400);

  let b;
  try { b = await request.json(); } catch (e) { return json({ error: "Bad request." }, 400); }
  if (b.botcheck) return json({ ok: true });

  const ip = clientIp(request);
  if (await tooMany(env, "reg", ip, 5)) return json({ error: "Too many requests from this connection. Try again in an hour." }, 429);

  const email = normEmail(b.email), name = str(b.name, 80), road = str(b.road, 60);
  if (!name) return json({ error: "Enter your name." }, 400);
  if (!validEmail(email)) return json({ error: "Enter a valid email address." }, 400);
  const problem = passwordProblem(b.password, email);
  if (problem) return json({ error: problem }, 400);

  await bump(env, "reg", ip, 3600);
  // Same answer whether or not the email is already on file, so the form can't be used to look up members.
  if (await getUser(env, email)) return json({ ok: true });

  await putUser(env, { email, name, road, status: "pending", created: new Date().toISOString(), v: 0, ...(await hashPassword(b.password, env)) });
  return json({ ok: true });
}
