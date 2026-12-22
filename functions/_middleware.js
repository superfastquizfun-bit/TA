// Cloudflare Pages middleware — guarantees the branded 404.
//
// Why this exists: `404.html` at the deploy root is supposed to be served automatically
// for unmatched routes, but on some Pages projects (and on Workers static-asset
// deployments) that fallback is off, so visitors get a bare browser "HTTP ERROR 404".
// This wraps every response: if Cloudflare produced a 404, we swap in /404.html and
// keep the real 404 status code (so search engines still see "this URL is gone").

export async function onRequest(context) {
  const response = await context.next();
  if (response.status !== 404) return response;

  const asset = await context.env.ASSETS.fetch(
    new URL("/404.html", context.request.url)
  );
  if (!asset.ok) return response;

  return new Response(asset.body, {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
