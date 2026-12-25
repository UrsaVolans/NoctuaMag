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
| `.agents/skills/`    | OpenSpec skills, linked from `.claude/` and `.grok/`; generated, not edited by hand    |
| `tooling/`           | The `openspec` command on Bun and the check of the OpenSpec workflow                   |
| `server.ts`          | Production server: static files from `dist/client`, everything else to the application |
| `Dockerfile`         | Production image; the deployment platform builds `main` with it                        |

## Taking a task

1. Take an issue labeled `status: ready`; prefer the higher priority. Skip issues labeled `needs owner` and issues assigned to someone else.
2. Set `status: in progress` and comment "Taking this — <your tool or model name>".
3. If something is unclear, do not guess: ask in a comment, replace the status with `needs owner`, and stop.

## Planning a change with OpenSpec

[OpenSpec](https://github.com/Fission-AI/OpenSpec) keeps a description of how the product behaves next to the code. `openspec/specs/` says how it behaves today; `openspec/changes/` holds the changes being planned. The specifications describe the version of December 2026 and grow with each change.

A new feature or a change to existing behaviour gets exactly one OpenSpec change, in the same branch and pull request as the code. Repairs, chores, documentation and dependency updates get none.

1. **Propose** (`openspec-propose`): describe the change on the branch of its issue and add `x-issue: <number>` to its `.openspec.yaml`. The skill stops here so that the plan can be reviewed before any code is written. Code starts when the change has no open question; ask one in the issue, as in step 3 of [Taking a task](#taking-a-task).
2. **Apply** (`openspec-apply-change`): implement the tasks and tick them off. If the plan changes on the way, correct it with `openspec-update-change`.
3. **Archive in the same pull request** (`openspec-archive-change`): the last commit of the pull request, once the review has no remarks. `main` is deployed automatically, so the specifications and the product change together: never leave an unarchived change on `main` or defer archiving to a follow-up pull request.

`openspec-explore` helps to think an idea through before proposing it.

- The rules for the content of a change are in [openspec/config.yaml](openspec/config.yaml).
- `bun run check:specs` (part of `bun run check`) runs the strict validation, checks that archived changes have no open tasks, that every change names its issue in `x-issue`, and that `CLAUDE.md` and the skill links are intact.
- `bun run check:specs:ci` also fails while an unarchived change remains in `openspec/changes/`. The `openspec-check` workflow runs it on every pull request to `main` and every push to `main`.
- `CLAUDE.md` links to `AGENTS.md`, so Claude Code loads these rules by itself. The skills live in `.agents/skills/`; `.claude/skills/` and `.grok/skills/` link to them. They call `openspec`: `.claude/settings.json` puts `tooling/bin` on `PATH` for Claude Code, elsewhere run `./tooling/bin/openspec` or `bun run openspec`. It uses the pinned version, runs on Bun and turns usage statistics off.
- After updating the `@fission-ai/openspec` package, run `bun run openspec update` and commit the refreshed skills.
- `package.json` overrides the `skills` package because OpenSpec 2.4.2 requires a version with known vulnerabilities. Remove the override once OpenSpec requires `skills` 1.11.0 or newer.

## Delivering work

- Work on a branch `issue-<number>-short-name` from a fresh `main`. Never push to `main`: it is deployed automatically. Work only through pull requests.
- Before opening a pull request run `bun run check` (lint, format, types, unit tests and build) and `bun run test:e2e` (screen tests).
- Put `Closes #<number>` in the pull-request description and in the message of the commit that finishes the task (`Refs #<number>` if the task is only partly done). Set the issue label to `status: in review`.
- When you stop before the task is finished, leave a comment: what is done, what remains, the branch name.
- Any contributor may review and merge a pull request with green CI. Remarks go in a single comment, as a list. A feature or a change to existing behaviour has its OpenSpec change with `x-issue`, archived in the last commit.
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
