// Production server on Bun: serves built files from dist/client,
// everything else goes to the TanStack Start application (dist/server/server.js).
import { join, normalize } from "node:path";

const CLIENT_DIR = join(import.meta.dir, "dist/client");
const port = Number(process.env.PORT ?? 3000);

// @ts-ignore — the file exists only after the build
const mod = await import("./dist/server/server.js");
const app = (mod.default ?? mod) as { fetch: (req: Request) => Response | Promise<Response> };

Bun.serve({
  port,
  hostname: "0.0.0.0",
  async fetch(req) {
    const { pathname } = new URL(req.url);
    if (pathname !== "/" && (req.method === "GET" || req.method === "HEAD")) {
      const path = normalize(join(CLIENT_DIR, decodeURIComponent(pathname)));
      if (path.startsWith(CLIENT_DIR + "/")) {
        const file = Bun.file(path);
        if (await file.exists()) {
          const immutable = pathname.startsWith("/assets/");
          return new Response(file, {
            headers: immutable ? { "Cache-Control": "public, max-age=31536000, immutable" } : {},
          });
        }
      }
    }
    return app.fetch(req);
  },
});

console.log(`Noctua is listening on port ${port}`);
