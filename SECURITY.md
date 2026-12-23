# Security Policy

Noctua is a personal project. Notes are read in the visitor's browser and are never stored on the server.

## Reporting a vulnerability

If you find a vulnerability, do **not** open a public issue. Use **Report a vulnerability** on the [Security tab](https://github.com/UrsaVolans/noctuamag/security/advisories/new) of this repository (private vulnerability reporting). The report is visible only to the project owner.

## What is configured

- **Private vulnerability reporting** is enabled.
- **Secret scanning** with **push protection** is enabled: GitHub rejects a push that contains a recognised secret.
- **`main` is protected**, for administrators as well: changes go through pull requests with a green `check` run; force pushes and deletion are blocked.
- **Dependabot alerts** and **automatic security updates** are enabled.
- **Dependabot** checks the dependencies and GitHub Actions weekly and opens update pull requests (label `dependencies`).
- `bun audit` checks dependencies for known vulnerabilities in CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)).
- Secrets (keys, tokens, passwords) are never stored in code: only in `.env` (not in git) or in the deployment platform's secrets.
