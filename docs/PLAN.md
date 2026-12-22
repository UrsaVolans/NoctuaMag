# Plan: from prototype to a magazine for every evening

Status: proposal, December 22, 2026. Each numbered task is sized to become one issue.

## 1. The goal

One reader opens their own notes on a computer, a tablet or a phone and enjoys reading them as a magazine.

**Version 1.0 is ready when:**

- [ ] every note opens with a page design that suits its content, and all of its text is there;
- [ ] a vault opens on a cover with something worth reading;
- [ ] the magazine is still there after a reload, on all three devices, and also offline;
- [ ] English and Russian notes both read well;
- [ ] day and night papers are comfortable for long reading;
- [ ] automated checks cover the path from opening a vault to turning the last page;
- [ ] the reader has used it for two weeks and wants to continue.

## 2. Principles

| Principle            | What it means in the work                                                      |
| -------------------- | ------------------------------------------------------------------------------ |
| **A magic lens**     | Notes stay where they live; Noctua changes how they look                       |
| **Measure**          | One wonder at a time, so that each one stays a surprise                        |
| **Magic of our own** | Stars, ink, paper, the moon and the little owl                                 |
| **Reading first**    | Text is complete, large enough and high in contrast; the design serves it      |
| **One good source**  | Markdown folders become a pleasure first; other sources join a working product |

## 3. Where the project stands

| Area             | Ready                                                     | Next step                                                   |
| ---------------- | --------------------------------------------------------- | ----------------------------------------------------------- |
| Opening a vault  | Folder picker, fast contents, links indexed in background | Remember the magazine between visits                        |
| Page designs     | Eight designs in the `/layouts` gallery                   | Use them in the reader, which has one general design        |
| Links            | Two-level constellation                                   | Scale it to the number of links                             |
| Look             | Prata and Literata, three papers, system dark mode        | Night paper as a choice, stronger contrast for small text   |
| Tablet and phone | Pages adapt to narrow screens                             | Check folder opening on real devices; install as an app     |
| Quality          | Lint, format, types and build in CI                       | Tests for reading, rendering and screens                    |
| Production       | Docker image, health check, automatic deployment          | Security headers, robust error handling, pinned Bun version |

## 4. Technical stack

[Ursa App](https://github.com/UrsaVolans/Ursa-app) is the reference. The core is already the same: TanStack Start, React, Bun, Tailwind, TypeScript, oxlint, oxfmt, Docker.

**Bring over from Ursa**

| What                                 | Where to look in Ursa                          | Used in |
| ------------------------------------ | ---------------------------------------------- | ------- |
| `bun run check` and unit tests       | `platform/package.json`, `platform/src/lib/`   | 0.3     |
| Screen tests in Playwright WebKit    | `platform/e2e/run.ts`                          | 0.4     |
| Design tokens guarded by a test      | `docs/design-system.md`                        | 2.1     |
| Web app manifest and icons           | `platform/public/manifest.webmanifest`         | 4.1     |
| Static file handling                 | `platform/prod/server.ts`                      | 5.1     |
| Security header tests                | `platform/e2e/security-headers.test.ts`        | 5.1     |
| One Bun version for CI and the image | `platform/.bun-version`, `platform/Dockerfile` | 5.2     |

**What is particular to Noctua**

- **Storage is the device.** Version 1.0 keeps its reading copy in the browser (IndexedDB for text and the index, the origin private file system for pictures). The server only delivers the application, so one reader needs neither an account nor a database.
- **PostgreSQL, Drizzle, Zod and Better Auth** from Ursa become useful if Noctua later has several readers with accounts and settings. They can be added then without changing the reader.

## 5. The key technical decision: a reading copy on the device

Browsers differ in how they open a folder:

| Browser                   | Choosing a folder                                                                                                         | Remembering it                                                                                                                               |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Chrome                    | Yes                                                                                                                       | [Yes, since version 122](https://developer.chrome.com/blog/persistent-permissions-for-the-file-system-access-api), with the reader's consent |
| Brave                     | Yes, through the standard file dialog (the folder API was absent when checked on December 22, 2026)                       | Through a reading copy                                                                                                                       |
| Safari on iPad and iPhone | [Listed as supported since 18.4](https://caniuse.com/input-file-directory); to be confirmed with a real vault in task 0.1 | Through a reading copy                                                                                                                       |

A reading copy works in all of them. The reader picks a folder once; Noctua keeps the text and the needed pictures inside the browser on that device. **Refresh** picks the folder again and takes in only what changed. **Remove from this device** clears everything.

Chrome can additionally remember the folder and refresh with one tap.

Two things to know:

- Safari may clear a site's data [after seven days without a visit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/). Apps on the Home Screen are treated separately, so the tablet and phone version is meant to be installed there. Task 4.5 checks this on a device.
- A large vault may hold gigabytes of attachments. The copy keeps all text, plus pictures used by notes, reduced to screen size, with a visible size limit.

## 6. The work

Sizes are relative: **S** is one focused change, **M** is several connected changes, **L** should be split into smaller pull requests.

### Stage 0. A firm footing

_Result: changes can be made quickly and confidently._

| #   | Task                      | Size | Done when                                                                                                                                                                                                              |
| --- | ------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.1 | Device check (owner)      | S    | On the iPad and phone: open production, pick a practice vault from Files, open a note with a picture. The device, system version and result are written in the issue                                                   |
| 0.2 | Fictitious practice vault | M    | About 25 invented notes in `fixtures/vault`: one-line thoughts, long essays, lists, portrait and landscape photos, a daily note, tables, callouts, missing links, and several notes in Russian. No real notes are used |
| 0.3 | Unit tests                | M    | `bun test` covers metadata, links, aliases, duplicate names, reading order, title types and lead pictures; `bun run check` runs all checks. Browser-dependent rendering is covered in 0.4                              |
| 0.4 | Screen tests              | M    | WebKit opens the practice vault at 390, 820 and 1440 px, finds a note, reaches its last page and opens a star. Runs in CI                                                                                              |
| 0.5 | Small repairs             | S    | Stray `»` in two texts and “From Claude Claude” corrected; link text hides type suffixes such as `(idea)`; **Read** opens the first note; the site has an icon; unknown top folders use their own names as sections    |

### Stage 1. Every note gets its page

_Result: the promise of the gallery is true in the reader. This is the most important stage._

| #   | Task                   | Size | Done when                                                                                                                                                                                                                 |
| --- | ---------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1 | Opening page + flow    | L    | A design draws the opening page; the rest of the text continues in the existing columns. A screen test confirms that the beginning, middle and end of a long note are all visible, and that links and callouts still work |
| 1.2 | Choosing a design      | M    | One pure function, `chooseLayout`, follows the table below. The same issue always gives the same result; unit tests cover each rule                                                                                       |
| 1.3 | Full-page thought      | S    | A short note fills the page in large type. It has two compositions, so short notes in a row keep a rhythm                                                                                                                 |
| 1.4 | Poster                 | M    | The first picture fills the opening page; the headline stays readable on light and dark photos; portrait pictures are handled                                                                                             |
| 1.5 | Asymmetry              | M    | A long note opens with a large headline at the left and text at the right                                                                                                                                                 |
| 1.6 | Dossier                | M    | A list becomes numbered cards; nested items, checkboxes and links are kept; long lists continue on the next page                                                                                                          |
| 1.7 | Tablet and phone pages | M    | Each design has its own narrow composition. Body text is at least 16 px at every width                                                                                                                                    |

How a design is chosen, from top to bottom. The numbers are starting points to adjust on the practice vault:

| Note                                                | Design                       |
| --------------------------------------------------- | ---------------------------- |
| Up to 60 words, mostly one thought                  | Full-page thought            |
| At least 4 list items that make up most of the note | Dossier                      |
| Opens with a picture                                | Poster                       |
| 300 words or more                                   | Asymmetry                    |
| Everything else                                     | Classic, today's column page |

When two neighbours would look the same, the second one uses its alternative composition or Classic.

### Stage 2. A calm, beautiful page

_Result: long reading is comfortable, and small wonders stay special._

| #   | Task                     | Size | Done when                                                                                                                                                                       |
| --- | ------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2.1 | Colour and type tokens   | M    | Colours and text sizes are named in one file. Small text reaches a contrast of 4.5:1 on every paper; bright gold is kept for ornaments, stars and drop caps                     |
| 2.2 | Papers                   | M    | The light tone of the gallery is the default. Night is a paper of its own. **Automatic** follows the device, and a chosen paper always wins. The chosen paper is clearly marked |
| 2.3 | A constellation in scale | M    | One to three links appear as a short line at the end of the article; four or more get the full map. The map draws itself once per visit and then appears at once                |
| 2.4 | A tidy page              | S    | Section and date appear once; a pull quote stays away from the same words in the text                                                                                           |
| 2.5 | Two languages            | M    | Each note's language is detected (metadata may set it), so hyphenation and dates follow it. Checked on Russian and English notes                                                |
| 2.6 | Motion                   | S    | With reduced motion on, everything is still. Pictures move only while visible                                                                                                   |

### Stage 3. An issue you want to open

_Result: the first minute feels like picking up a magazine._

| #   | Task               | Size | Done when                                                                                                                                                                                  |
| --- | ------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 3.1 | Sample issue       | S    | **See a sample** on the start page opens a small issue made from the practice vault, with no folder needed                                                                                 |
| 3.2 | Composing an issue | M    | A pure function picks one lead note and 6–10 others: recent, linked to the lead, and one older note worth rediscovering. The same date gives the same issue. Unit tests cover small vaults |
| 3.3 | Cover              | M    | Opening a vault shows the masthead, date, lead note and 3–4 more. A vault without pictures gets a typographic cover                                                                        |
| 3.4 | Contents           | M    | **This issue** and **All notes** are separate. Folders, search and order work as before                                                                                                    |
| 3.5 | Folder issues      | S    | Any folder, and any note with four or more links, can be read as an issue                                                                                                                  |

### Stage 4. At home on every device

_Result: the magazine is there whenever the reader wants it. Start 4.2 with a short trial on a real iPad._

| #   | Task                  | Size | Done when                                                                                                                                                                  |
| --- | --------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 4.1 | Installable app       | S    | Manifest, owl icon and start screen; opens full screen from the Home Screen                                                                                                |
| 4.2 | Reading copy          | L    | After a reload the cover and notes open without choosing a folder. Works in Brave, Chrome and Safari. The reader agrees to the copy first, sees its size and can remove it |
| 4.3 | Refresh               | M    | New, changed, renamed and deleted notes are recognised. An interrupted refresh leaves the previous copy intact                                                             |
| 4.4 | Continue reading      | S    | The last note and page are offered on the cover; an address with a note opens that note                                                                                    |
| 4.5 | Offline reading       | M    | The application and copied notes open in airplane mode. The Home Screen version still has its copy after eight days without a visit                                        |
| 4.6 | Pictures from the web | S    | Notes with web pictures ask once before loading them, since this contacts other sites                                                                                      |

If the check in 0.1 shows that folders cannot be opened on the iPad, a small Obsidian plugin becomes the tablet route. The page designs from stage 1 are reused there.

### Stage 5. Ready for daily use

_Result: a dependable version 1.0._

| #   | Task              | Size | Done when                                                                                                                                           |
| --- | ----------------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 5.1 | Production server | M    | Security headers as in Ursa, plus a content policy that allows local pictures. A malformed address gives a clear 4xx answer; it currently gives 500 |
| 5.2 | Repeatable builds | S    | One Bun version for local work, CI and the image. CI builds the image and checks `/healthz`                                                         |
| 5.3 | Large vaults      | M    | With 3,000 generated notes: contents in under 2 seconds and pages turning smoothly on the owner's iPad. Results are recorded                        |
| 5.4 | Helpful messages  | S    | Empty folders, unreadable files, full storage and unfamiliar formats each explain what to do next                                                   |
| 5.5 | Accessibility     | M    | Everything works from the keyboard; focus is visible and follows the page; pages out of view are skipped by screen readers; text can be enlarged    |
| 5.6 | Release           | S    | Checks pass on Mac, iPad and phone; the previous image can be restored in one step; README describes 1.0                                            |

### Stage 6. Two weeks of reading

The owner reads their own notes and keeps a short diary: date, device, what was read, what pleased, what got in the way. Nothing is measured automatically.

| Outcome                                         | Next step                                             |
| ----------------------------------------------- | ----------------------------------------------------- |
| Reading on 3 or more evenings a week, by choice | Release 1.0 and choose one item from section 8        |
| Opened gladly, but something gets in the way    | Repair the two most frequent obstacles and read again |
| Opened mostly out of duty                       | Rethink the issue and cover before adding anything    |

## 7. Order of work

```text
0.1 device check ──────────────────────────────┐
0.2 practice vault → 0.3, 0.4 tests            │
        ↓                                      ↓
1.1 → 1.2 → 1.3–1.6 → 1.7 → stage 2 → stage 3 → stage 4 → stage 5 → stage 6
```

- **First five issues:** 0.1, 0.2, 0.3, 0.5, 1.1.
- **First visible milestone:** 1.1, 1.2 and 1.3. Short notes change the most, so the idea can be judged early.
- **Can run in parallel:** 0.5 at any time; 2.1 alongside stage 1; 4.1 and 5.2 whenever convenient.
- Every pull request with a visual change includes screenshots at 390, 820 and 1440 px.
- The owner looks at the result on their own device after each stage, before the next one begins.

## 8. After 1.0

Each idea has its place once daily reading works:

1. **More designs:** margin notes, the three photo spreads, dreams, books, people; several short notes on one page.
2. **Notion or Google Docs:** one source at a time, chosen by where the reader's notes actually are.
3. **More of our own magic:** the moon that sets the tone of an issue; notes that sprout as they grow older.
4. **Other readers:** accounts and settings on the Ursa stack.

## 9. Decisions for the owner

| Question                     | Suggested answer                                                                | Needed before |
| ---------------------------- | ------------------------------------------------------------------------------- | ------------- |
| Main reading device          | iPad, with the computer as the place to set things up                           | 1.7           |
| A reading copy on the device | Yes, by consent, with a button to remove it. The server still receives no notes | 4.2           |
| What makes an issue          | Recent notes, linked notes and one older find; a new issue each day             | 3.2           |
