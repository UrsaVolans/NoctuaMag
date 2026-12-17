# Noctua

Read your own notes (Obsidian, later Notion and Google Docs) as a living magazine. Notes are read in the browser and never stored on the server.

Status: prototype. Production: https://noctuamag.sansart.me

## Run locally

```sh
bun install
bun run dev      # http://localhost:3001
```

Production build: `bun run build && bun run start`. Deployment builds `main` with the `Dockerfile`.

Contributing: see [AGENTS.md](AGENTS.md). Security: see [SECURITY.md](SECURITY.md).
