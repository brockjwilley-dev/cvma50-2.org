// /members/api/2fa  - editor 2FA (authenticator app). The member must already be signed in.
// GET  -> { editor, enrolled, verified, remembered, backupLeft }
// POST { action }:
//   start              -> { secret, uri }  new QR secret (only while 2FA is off)
//   confirm {code, remember}  -> { codes }  turns 2FA on, returns 8 backup codes (shown once)
//   verify  {code, remember}  -> { ok, used }  code or backup code for this sign-in
//   codes                -> { codes }  new backup codes (needs 2FA passed on this sign-in)
//   forget               -> { ok }  stop remembering this device
// Wrong codes: 5 per account per 15 minutes, then a 15-minute pause.

import { isEditor, json } from "../../_lib/access.js";
import { ready, putUser, tooMany, bump, clearCount, sameOrigin, sleep } from "../../_lib/auth.js";
import { startSetup, confirmSetup, checkCode, newBackupCodes, sessionHasMfa, markSession,
  rememberDevice, deviceRemembered, forgetDevice } from "../../_lib/totp.js";

const WINDOW = 15 * 60;
const ISSUER = "CVMA 50-2";

export async function onRequestGet({ request, env, data }) {
  const user = data.user;
  if (!isEditor(user.email, env)) return json({ editor: false });
  const remembered = await deviceRemembered(request, env, user);
  return json({
    editor: true,
    email: user.email,
    enrolled: !!user.totp,
    verified: !!user.totp && (sessionHasMfa(data.sess, user) || remembered),
    remembered,
    backupLeft: (user.backup || []).length,
  });
}

export async function onRequestPost({ request, env, data }) {
  const notReady = ready(env);
  if (notReady) return json({ error: notReady }, 503);
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 400);
  const user = data.user;
  if (!isEditor(user.email, env)) return json({ error: "2FA is only for chapter editors." }, 403);

  let b;
  try { b = await request.json(); } catch (e) { return json({ error: "Bad request." }, 400); }

  const withDevice = async (body) => {
    const headers = {};
    if (b.remember) headers["Set-Cookie"] = await rememberDevice(env, user);
    return json(body, 200, headers);
  };

  switch (b.action) {
    case "start":
      if (user.totp) return json({ error: "2FA is already on for this account." }, 409);
      return json(await startSetup(env, user, ISSUER));

    case "confirm":
    case "verify": {
      if (await tooMany(env, "mfa", user.email, 5)) return json({ error: "Too many wrong codes. Wait 15 minutes and try again." }, 429);
      if (b.action === "confirm" && user.totp) return json({ error: "2FA is already on for this account." }, 409);
      if (b.action === "verify" && !user.totp) return json({ error: "2FA isn't set up yet. Reload the page." }, 409);
      const res = b.action === "confirm" ? await confirmSetup(env, user, b.code) : await checkCode(env, user, b.code);
      if (!res || res.error) {
        await bump(env, "mfa", user.email, WINDOW);
        await sleep(600);
        return json({ error: (res && res.error) || "That code doesn't match. Use the newest 6-digit code from your app, or a backup code." }, 400);
      }
      await clearCount(env, "mfa", user.email);
      await markSession(env, data.sess, user);
      return withDevice(b.action === "confirm" ? { codes: res.codes } : { ok: true, used: res, backupLeft: (user.backup || []).length });
    }

    case "codes": {
      if (!user.totp || !(sessionHasMfa(data.sess, user) || (await deviceRemembered(request, env, user)))) return json({ error: "Enter a 2FA code first." }, 401);
      const codes = await newBackupCodes(env, user);
      await putUser(env, user);
      return json({ codes });
    }

    case "forget":
      return json({ ok: true }, 200, { "Set-Cookie": await forgetDevice(request, env) });

    default:
      return json({ error: "Unknown action." }, 400);
  }
}
