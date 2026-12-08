// Barrière HTTP Basic réservée à la préproduction privée, sur HTTPS.
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  PREPROD_USER?: string;
  PREPROD_PASS?: string;
}

async function safeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([a, b].map(async (s) =>
    new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s))),
  ));
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

function challenge(): Response {
  return new Response("Authentification requise.", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="AIME preproduction", charset="UTF-8"',
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (!env.PREPROD_USER || !env.PREPROD_PASS) return challenge();
    const match = /^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(request.headers.get("Authorization") ?? "");
    if (!match) return challenge();
    let decoded: string;
    try {
      decoded = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(match[1]), (c) => c.charCodeAt(0)));
    } catch { return challenge(); }
    const sep = decoded.indexOf(":");
    if (sep < 0) return challenge();
    const [userOk, passOk] = await Promise.all([
      safeEqual(decoded.slice(0, sep), env.PREPROD_USER),
      safeEqual(decoded.slice(sep + 1), env.PREPROD_PASS),
    ]);
    if (!userOk || !passOk) return challenge();
    const { pathname } = new URL(request.url);
    if (pathname === "/api" || pathname.startsWith("/api/")) {
      return Response.json(
        { error: "API indisponible en préproduction", code: "API_NOT_AVAILABLE" },
        { status: 404, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow" } },
      );
    }
    // Ne jamais transmettre les identifiants au service d'assets.
    const headers = new Headers(request.headers);
    headers.delete("Authorization");
    const asset = await env.ASSETS.fetch(new Request(request, { headers }));
    const responseHeaders = new Headers(asset.headers);
    responseHeaders.set("Cache-Control", "private, no-store");
    responseHeaders.set("X-Robots-Tag", "noindex, nofollow");
    return new Response(asset.body, { status: asset.status, statusText: asset.statusText, headers: responseHeaders });
  },
};
