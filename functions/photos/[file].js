// GET /photos/<file> — public. Serves images uploaded via the /members/admin/ photo
// upload tool (stored in the R2 bucket bound as PHOTOS_R2). Photos added the old way
// still live as static files under /assets/img/photos/ and are served normally by Pages.

const OK = /^[a-z0-9][a-z0-9._-]{1,118}\.(jpg|jpeg|png|webp)$/i;

export async function onRequestGet({ env, params }) {
  const name = params.file;
  if (!OK.test(name || "") || !env.PHOTOS_R2) return new Response("Not found", { status: 404 });
  const obj = await env.PHOTOS_R2.get(name);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, {
    headers: {
      "Content-Type": (obj.httpMetadata && obj.httpMetadata.contentType) || "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
      "ETag": obj.httpEtag
    }
  });
}
