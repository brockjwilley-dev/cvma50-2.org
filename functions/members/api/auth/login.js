// POST /members/api/auth/login  (plain form post, so browsers offer to save the password)
// After 5 wrong passwords for one email, or 20 from one address, sign-in pauses for 15 minutes.

import { ready, normEmail, getUser, putUser, checkPassword, needsRehash, hashPassword, startSession,
  tooMany, bump, clearCount, clientIp, sleep, sameOrigin, safeNext, redirect } from "../../../_lib/auth.js";

const WINDOW = 15 * 60;

export async function onRequestPost({ request, env }) {
  const back = (code, next) => redirect("/members/login?e=" + code + (next !== "/members/" ? "&next=" + encodeURIComponent(next) : ""));
  if (ready(env)) return back("setup", "/members/");
  if (!sameOrigin(request)) return new Response("Bad request", { status: 400 });

  const form = await request.formData();
  const email = normEmail(form.get("email")), password = String(form.get("password") || "");
  const next = safeNext(form.get("next"));
  const ip = clientIp(request);
  if (!email || !password) return back("missing", next);

  if ((await tooMany(env, "login", email, 5)) || (await tooMany(env, "ip", ip, 20))) return back("locked", next);

  const user = await getUser(env, email);
  const ok = user && (await checkPassword(user, password, env));
  if (!ok) {
    await Promise.all([bump(env, "login", email, WINDOW), bump(env, "ip", ip, WINDOW)]);
    await sleep(800);
    return back("bad", next);
  }
  if (user.status === "pending") return back("pending", next);
  if (user.status !== "active") return back("disabled", next);

  await clearCount(env, "login", email);
  user.lastLogin = new Date().toISOString();
  if (needsRehash(user, env)) Object.assign(user, await hashPassword(password, env));
  await putUser(env, user);
  const cookie = await startSession(env, user);
  return redirect(user.mustChange ? "/members/password" : next, cookie);
}
