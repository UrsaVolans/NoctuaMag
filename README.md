# Noctua

![CI](https://github.com/UrsaVolans/NoctuaMag/actions/workflows/ci.yml/badge.svg)
![Bun](https://img.shields.io/badge/runtime-Bun-fbf0df?logo=bun&logoColor=black)
![TanStack Start](https://img.shields.io/badge/TanStack-Start-ff4154?logo=react&logoColor=white)

**Read your own notes as a living magazine.** Open an Obsidian vault in the browser and Noctua lays the notes out as magazine pages: a different layout for every note, a map of links between them, and a little quiet magic in the typography. Notion and Google Docs are planned as further sources.

**Live:** https://noctuamag.sansart.me · **Status:** prototype

![Noctua start page](docs/screenshot-home.webp)

## What it does

- **Your notes never leave your device.** The vault is read directly in the browser, read-only. The server never stores note text: not in a database, not in logs, not in a cache.
- **Magazine layouts.** Each note gets a layout that suits its content (poster, asymmetry, full-page thought, margin notes, photo spreads, dossier list), and consecutive notes use different layouts so pages keep their rhythm. A gallery with fictitious notes is at [`/layouts`](https://noctuamag.sansart.me/layouts).
- **Constellation of links.** Each page prints a map of the note's links, with direct neighbors bright and second-degree neighbors faint.
- **Effects.** Titles appear as spreading ink, photos come alive with drifting fog and depth on tilt, and the paper tone can be switched between Cream, Light and Mist. Demo at [`/wonders`](https://noctuamag.sansart.me/wonders). All motion respects `prefers-reduced-motion`.
- **Safe rendering.** Markdown is rendered with marked and sanitized with DOMPurify; front matter, aliases, wikilinks and markdown links are indexed in memory only.

## How it is built

Noctua is built by AI coding agents working from GitHub issues, with every change reviewed by the author. Contributors, human or agent, follow [AGENTS.md](AGENTS.md): core rules (notes never stored, original visuals only, selected files only for Google), branch per issue, checks before every pull request, and no direct pushes to `main`, which deploys automatically.

**Stack:** TanStack Start and React on Bun, Tailwind, marked and DOMPurify, oxlint and oxfmt, the latest TypeScript. No database.

| Where                     | What it contains                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------ |
| `src/components/`         | Reader, layouts, constellation of links, ink title, living photo, paper switch       |
| `src/lib/`                | Reading the vault (`vault.ts`) and rendering Markdown (`render.ts`)                  |
| `src/routes/`             | Pages, including the `/layouts` and `/wonders` demos and the `/healthz` health check |
| `server.ts`, `Dockerfile` | Production server and image                                                          |

## Run locally

```sh
bun install
bun run dev      # http://localhost:3001
```

Production build: `bun run build && bun run start`. Deployment builds `main` with the `Dockerfile`.

Checks: `bun run lint`, `bun run format --check`, `bun run typecheck`, `bun run build`.

## More

- Contributing: [AGENTS.md](AGENTS.md)
- Security: [SECURITY.md](SECURITY.md)
- License: none yet (all rights reserved); the source is published for reading.
