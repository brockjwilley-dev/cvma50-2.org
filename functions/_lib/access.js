// Shared helpers for the Pages Functions (not a route: exports no onRequest).
// (Cloudflare Access is no longer used: members and editors both sign in with site accounts.)

// Editors are listed in the Pages environment variable EDITOR_EMAILS (comma separated), never in the repo.
export function isEditor(email, env) {
  const list = String(env.EDITOR_EMAILS || "").toLowerCase().split(/[\s,;]+/).filter(Boolean);
  return !!email && list.includes(email.toLowerCase());
}

export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "X-Robots-Tag": "noindex", "Cache-Control": "private, no-store", ...headers },
  });
}
