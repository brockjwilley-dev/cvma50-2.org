// Shared Cloudflare Access helpers for the Pages Functions (not a route: exports no onRequest).
// Verifies the signed Access token (header or CF_Authorization cookie) against the team's public keys.

const TEAM = "https://throbbing-grass-1dc6.cloudflareaccess.com";
let certCache = null;

// Returns the signed-in email, or null. `aud` (optional) is the Access application audience tag to require.
export async function accessUser(request, env, aud) {
  const team = env.ACCESS_TEAM_DOMAIN || TEAM;
  let token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token) {
    const m = (request.headers.get("Cookie") || "").match(/(?:^|;\s*)CF_Authorization=([^;]+)/);
    token = m && m[1];
  }
  if (!token) return null;
  try {
    const [h, p, sig] = token.split(".");
    const dec = (x) => JSON.parse(new TextDecoder().decode(b64(x)));
    const header = dec(h), payload = dec(p);
    if (payload.iss !== team) return null;
    if (!payload.exp || payload.exp * 1000 < Date.now()) return null;
    if (aud && ![].concat(payload.aud).includes(aud)) return null;
    if (!certCache || certCache.t < Date.now() - 3600e3) {
      const r = await fetch(team + "/cdn-cgi/access/certs");
      certCache = { t: Date.now(), keys: (await r.json()).keys };
    }
    const jwk = certCache.keys.find((k) => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64(sig), new TextEncoder().encode(h + "." + p));
    return ok ? String(payload.email || "member").toLowerCase() : null;
  } catch (e) {
    return null;
  }
}

// Editors are listed in the Pages environment variable EDITOR_EMAILS (comma separated), never in the repo.
export function isEditor(email, env) {
  const list = String(env.EDITOR_EMAILS || "").toLowerCase().split(/[\s,;]+/).filter(Boolean);
  return !!email && list.includes(email.toLowerCase());
}

function b64(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(s + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "X-Robots-Tag": "noindex", "Cache-Control": "private, no-store", ...headers },
  });
}
