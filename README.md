# Noctua

**A magic lens for your notes.** You look at an ordinary note and see a magazine page.

![A note opened in Noctua as a magazine page](docs/screenshot-article.webp)

<sub>A fictitious note. Photo: Pascal Debrunner, Unsplash.</sub>

Noctua opens a folder of Markdown notes, such as an Obsidian vault, right in the browser. It is a small personal project, made for one reader who loves writing notes and wants to love rereading them too.

**Try it:** https://noctuamag.sansart.me

## What it does today

- **Turns notes into pages.** Large headlines, drop caps, columns and pull quotes, with pages that turn.
- **Draws the links.** A constellation shows the notes around the one you are reading. Every star opens a note.
- **Brings pictures to life.** The opening photo has drifting fog, moving light and a little depth.
- **Finds its way around.** Contents by folder, search by title, and three paper tones.
- **Keeps notes at home.** The browser reads them on your own device.

## How to read

1. Open the site and choose **Open vault**.
2. Pick the folder with your notes.
3. Choose any note and turn the pages with the arrows, a swipe or the keyboard.

## What comes next

Each note will get a page design that suits it: a poster for a photo, a full page for a single thought, a dossier for a list. You can see these designs in the [layout gallery](https://noctuamag.sansart.me/layouts). After that come a cover for every issue, a night paper, and comfortable reading on a tablet and phone.

The whole path is in the [plan](docs/PLAN.md).

## Run it yourself

With [Bun](https://bun.sh) installed:

```sh
bun install
bun run dev
```

Then open http://localhost:3001.

Noctua is built with TanStack Start, React, Bun and Tailwind, by AI coding agents together with the author. The [contributor guide](AGENTS.md) describes how the work is organised, and the [security page](SECURITY.md) explains how to report a problem.

The source is open for reading. All rights belong to the author.
