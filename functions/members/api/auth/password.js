// POST /members/api/auth/password  (form on /members/password)
// Signed-in member changes their password. Signs out their other devices.

import { ready, currentMember, checkPassword, hashPassword, passwordProblem, putUser, startSession,
  tooMany, bump, sleep, sameOrigin, redirect } from "../../../_lib/auth.js";

export async function onRequestPost({ request, env }) {
  if (ready(env)) return redirect("/members/password?e=setup");
  if (!sameOrigin(request)) return new Response("Bad request", { status: 400 });
  const m = await currentMember(request, env);
  if (!m) return redirect("/members/login?next=%2Fmembers%2Fpassword");
  const user = m.user;

  const form = await request.formData();
  const current = String(form.get("current") || ""), pw = String(form.get("password") || ""), pw2 = String(form.get("confirm") || "");

  if (await tooMany(env, "login", user.email, 5)) return redirect("/members/password?e=locked");
  if (!(await checkPassword(user, current, env))) {
    await bump(env, "login", user.email, 900);
    await sleep(800);
    return redirect("/members/password?e=current");
  }
  if (pw !== pw2) return redirect("/members/password?e=match");
  if (pw === current) return redirect("/members/password?e=same");
  if (passwordProblem(pw, user.email)) return redirect("/members/password?e=weak");

  Object.assign(user, await hashPassword(pw, env), { mustChange: false, v: (user.v || 0) + 1 });
  await putUser(env, user);
  const cookie = await startSession(env, user);
  return redirect("/members/?pw=1", cookie);
}
