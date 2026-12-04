// Keep repo-only files (build notes, README) off the public site.
export async function onRequest({ request, next }) {
  const path = new URL(request.url).pathname;
  if (path.startsWith("/.github") || path.startsWith("/functions") || /^\/README\.md$/i.test(path)) {
    return new Response("Not found", { status: 404 });
  }
  return next();
}
