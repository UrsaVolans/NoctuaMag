import { createFileRoute } from "@tanstack/react-router";

// Health check for the deployment platform.
export const Route = createFileRoute("/healthz")({
  server: {
    handlers: {
      GET: () => new Response("ok", { headers: { "Cache-Control": "no-store" } }),
    },
  },
});
