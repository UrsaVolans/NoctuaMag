# Agent and Contributor Guide — Noctua

This file is read by every contributor, human or AI agent, before taking a task. Tasks live in the **Issues** tab of this repository.

- **Project owner** — the author of the project. Sets priorities, makes product and design decisions, approves the actions listed in [Actions that require the owner's approval](#actions-that-require-the-owners-approval).
- **Contributor** — anyone who implements a task, human or agent. Contributors are interchangeable: a task may be handed from one to another at any time.

## What this is

A service that lays out a person's notes as a living magazine: an Obsidian vault opened as a folder in the browser, later Notion and Google Docs. The project is a prototype.

## Core rules

- **Notes are never stored on the server.** The server may pass text to the browser, but it never stores it: not in a database, not in logs, not in an on-disk cache.
- **Original magic only.** No names, crests, fonts or characters from other fictional worlds (including Harry Potter). The feel of an enchanted newspaper is welcome; borrowed recognisable details are not.
- **Google: selected files only.** Access is limited to files the person picked themselves, never the whole Drive.
- **Motion respects reduced motion** (`prefers-reduced-motion`) and animates only what is on screen.

## Stack

TanStack Start (React) with Bun, Tailwind. **Bun only**: no Node for running, scripts or tests. Linting and formatting use **oxlint** and **oxfmt** (`bun run lint`, `bun run format`). There is no database yet.

| Where                | What it contains                                                                       |
| -------------------- | -------------------------------------------------------------------------------------- |
| `src/routes/`        | Pages; `healthz.tsx` is the health check used by the deployment platform               |
| `src/components/`    | Reader (`App`), layouts, constellation of links, ink title, living photo, paper switch |
| `src/lib/`           | Reading the vault (`vault.ts`) and rendering Markdown (`render.ts`)                    |
| `src/styles/app.css` | All styles                                                                             |
| `e2e/`               | Screen tests in WebKit                                                                 |
| `fixtures/`          | Fictitious practice vault for tests and demos                                          |
| `openspec/`          | Specifications of the product and planned changes to them                              |
| `.agents/skills/`    | OpenSpec skills, linked from `.claude/skills/`; generated, not edited by hand          |
| `server.ts`          | Production server: static files from `dist/client`, everything else to the application |
| `Dockerfile`         | Production image; the deployment platform builds `main` with it                        |

## Taking a task

1. Take an issue labeled `status: ready`; prefer the higher priority. Skip issues labeled `needs owner` and issues assigned to someone else.
2. Set `status: in progress` and comment "Taking this — <your tool or model name>".
3. If something is unclear, do not guess: ask in a comment, replace the status with `needs owner`, and stop.

## Planning a change with OpenSpec

[OpenSpec](https://github.com/Fission-AI/OpenSpec) keeps a description of how the product behaves next to the code. `openspec/specs/` says how it behaves today; `openspec/changes/` holds the changes being planned. The specifications describe the version of December 2026 and grow with each change.

Use it for new features and for changes to existing behaviour. Repairs, documentation and dependency updates go straight to a pull request.

1. **Propose** (`openspec-propose`): describe the change on the branch of its issue. The skill stops here so that the plan can be reviewed before any code is written.
2. **Apply** (`openspec-apply-change`): implement the tasks and tick them off.
3. **Archive** (`openspec-archive-change`): do this in the pull request that finishes the task. `main` is deployed automatically, so the specifications and the product change together.

`openspec-explore` helps to think an idea through before proposing it.

- The skills call `openspec`. In this repository run `bun run openspec` instead, for example `bun run openspec list`. It uses the pinned version, runs on Bun and turns usage statistics off.
- Before opening a pull request that touches `openspec/`, run `bun run openspec validate --all --strict`.
- After updating the `@fission-ai/openspec` package, run `bun run openspec update` and commit the refreshed skills.
- `package.json` overrides the `skills` package because OpenSpec 2.4.2 requires a version with known vulnerabilities. Remove the override once OpenSpec requires `skills` 1.11.0 or newer.

## Delivering work

- Work on a branch `issue-<number>-short-name` from a fresh `main`. Never push to `main`: it is deployed automatically. Work only through pull requests.
- Before opening a pull request run `bun run check` (lint, format, types, unit tests and build) and `bun run test:e2e` (screen tests).
- Put `Closes #<number>` in the pull-request description and in the message of the commit that finishes the task (`Refs #<number>` if the task is only partly done). Set the issue label to `status: in review`.
- When you stop before the task is finished, leave a comment: what is done, what remains, the branch name.
- Any contributor may review and merge a pull request with green CI. Remarks go in a single comment, as a list.
- If you find a bug or an idea outside your task, open a new issue instead of fixing it.

## Actions that require the owner's approval

> ⛔ If a task requires one of these actions, stop, label the issue `needs owner`, and describe exactly what you want to do.

- Deleting files, branches or servers; `git push --force`; rewriting history.
- Payments, subscriptions, purchases of domains or credits.
- Changing repository visibility or settings; publishing anything externally.
- Access to the owner's personal accounts and files.
- Secrets: keys and tokens never go into code, commits, issues or pull requests; only into `.env` (ignored by git) or the deployment platform's secrets.
- Personal data: real notes of the owner never enter the repository; tests and demos use fictitious data only.

## General

- Use English for all project work, including agent plans, progress updates, handoffs, issues, pull requests, reviews, commits, documentation, code comments, UI text, and demo content. Keep repository communications formal and concise, and omit personal names.
- Small steps and frequent commits are better than one large change.
- When in doubt, ask instead of guessing.
