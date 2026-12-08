// Préproduction : aucune API métier n'est encore déployée.
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/api" || pathname.startsWith("/api/")) {
      return Response.json(
        { error: "API indisponible en préproduction", code: "API_NOT_AVAILABLE" },
        {
          status: 404,
          headers: {
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
          },
        },
      );
    }
    return env.ASSETS.fetch(request);
  },
};
