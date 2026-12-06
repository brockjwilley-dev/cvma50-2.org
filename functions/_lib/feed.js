// Personal calendar-subscription links (not a route: exports no onRequest).
// Phone and computer calendar apps can't sign in, so each member gets a private link
// /cal/<key>.ics. KV holds feed:<key> -> email, and the member record keeps the same key.
// An officer's reset, disable or remove turns the old link off; a member can also get a new one.

import { putUser } from "./auth.js";

const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
export const validKey = (k) => /^[0-9a-f]{48}$/.test(k);

export function feedUrl(request, key) {
  return new URL("/cal/" + key + ".ics", request.url).toString();
}

// Returns the member's key, making one (or a fresh one when renew is true).
export async function feedKey(env, user, renew) {
  if (user.feed && !renew) return user.feed;
  if (user.feed) await env.MEMBERS_KV.delete("feed:" + user.feed);
  const key = hex(crypto.getRandomValues(new Uint8Array(24)));
  await env.MEMBERS_KV.put("feed:" + key, user.email);
  user.feed = key;
  await putUser(env, user);
  return key;
}

// Turns the link off. The caller saves the user record afterwards.
export async function dropFeed(env, user) {
  if (!user.feed) return;
  await env.MEMBERS_KV.delete("feed:" + user.feed);
  delete user.feed;
}
