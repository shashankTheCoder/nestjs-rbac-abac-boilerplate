# Contributing to Lotus Fitness Server

Thank you for your interest in contributing. Please read this guide fully before opening a pull request.

---

## Table of Contents

- [Getting Started](#getting-started)
- [Branch Naming](#branch-naming)
- [Commit Messages](#commit-messages)
- [Running Locally](#running-locally)
- [Coding Standards](#coding-standards)
- [Submitting a Pull Request](#submitting-a-pull-request)
- [Review Process](#review-process)
- [Do's and Don'ts](#dos-and-donts)

---

## Getting Started

1. Fork the repository on GitHub.
2. Clone your fork:
   ```bash
   git clone https://github.com/<your-username>/nestjs-rbac-abac-boilerplate.git
   cd nestjs-rbac-abac-boilerplate
   ```
3. Add the upstream remote:
   ```bash
   git remote add upstream https://github.com/<original-org>/nestjs-rbac-abac-boilerplate.git
   ```
4. Install dependencies:
   ```bash
   npm install
   ```

---

## Branch Naming

Branch names must follow this pattern:

```
<type>/<short-description>
```

| Type | When to use |
|---|---|
| `feat` | New feature |
| `fix` | Bug fix |
| `refactor` | Code restructure without behavior change |
| `docs` | Documentation only |
| `test` | Adding or updating tests |
| `chore` | Build, tooling, dependency updates |

Examples:
```
feat/abac-policy-simulation
fix/branch-guard-null-user
docs/swagger-setup
refactor/leads-service-query
```

Always branch off `main`:
```bash
git checkout main
git pull upstream main
git checkout -b feat/your-feature
```

---

## Commit Messages

Follow the [Conventional Commits](https://www.conventionalcommits.org/) specification.

```
<type>(<scope>): <short summary>

[optional body]

[optional footer]
```

**Types:** `feat` `fix` `refactor` `docs` `test` `chore` `perf` `ci`

**Scope:** module name or area affected — `auth`, `abac`, `leads`, `guards`, `pipeline`, `seed`, etc.

Examples:
```
feat(abac): add $exists operator support to policy engine
fix(guards): handle null user in BranchGuard
refactor(leads): extract query builder into separate method
docs(readme): add ABAC policy examples
test(auth): add unit tests for JWT refresh strategy
chore(deps): upgrade typeorm to 0.3.20
```

Rules:
- Summary line ≤ 72 characters
- Use imperative mood ("add", not "added" or "adds")
- No period at the end of the summary line
- Reference issues in the footer: `Closes #42`

---

## Running Locally

### Requirements

- Node.js ≥ 20
- PostgreSQL ≥ 14 (running locally or via Docker)
- MongoDB ≥ 6 (running locally or via Docker)

### Setup

```bash
cp .env.example .env
# Fill in your local DB credentials

npm run migration:run
npm run seed
npm run start:dev
```

Server starts at `http://localhost:3000`.

### Useful Commands

```bash
npm run start:dev          # Watch mode
npm run build              # Compile TypeScript
npm run lint               # ESLint with auto-fix
npm test                   # Jest unit tests

npm run migration:generate -- src/database/migrations/YourMigrationName
npm run migration:run
npm run migration:revert
```

---

## Coding Standards

This project uses **NestJS** with **TypeScript**. Follow these conventions:

### General

- All code must be TypeScript — no `any` unless absolutely unavoidable and explicitly commented
- Use `async/await` — no raw Promise chains
- Keep services thin: business logic in services, not controllers
- Keep controllers thin: only handle HTTP concerns (status codes, DTOs, decorators)

### NestJS Conventions

- One module per feature directory
- DTOs must use `class-validator` decorators for all inputs
- Use `@CurrentUser()` decorator to access the authenticated user — never access `req.user` directly in controllers
- Guards must not contain business logic — delegate to services
- New authorization rules go through the existing 6-layer pipeline; do not bypass guards

### Database

- **Never** set `synchronize: true` — always generate and run a migration
- New entities must be registered in `AppModule` and `data-source.ts`
- Use UUIDs as primary keys (`@PrimaryGeneratedColumn('uuid')`)
- Column names use `snake_case`

### ABAC Policies

- New operators in the ABAC engine must be added to `AbacEngineService.matchValue()` and documented in the README
- Policy conditions must be tested against both `allow` and `deny` effects

### Formatting

- 2-space indentation
- Single quotes for strings
- Trailing commas in multi-line objects/arrays
- Run `npm run lint` before committing — PRs with lint errors will not be reviewed

---

## Submitting a Pull Request

1. Ensure your branch is up to date with `upstream/main`:
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```
2. Run lint and tests:
   ```bash
   npm run lint
   npm test
   ```
3. Push your branch:
   ```bash
   git push origin feat/your-feature
   ```
4. Open a Pull Request against `main` on the upstream repository.
5. Fill in the PR template completely:
   - What does this PR do?
   - How was it tested?
   - Any breaking changes?
   - Related issues (use `Closes #<issue>`)

---

## Review Process

- All PRs require at least **1 approving review** before merge
- CI must pass (lint + tests)
- Reviewers may request changes — address all comments before re-requesting review
- Squash-merge is preferred to keep `main` history clean
- Do not merge your own PR unless explicitly authorized

Expected review turnaround: **2–3 business days**

---

## Do's and Don'ts

**Do:**
- Write focused, single-purpose PRs — easier to review and revert
- Add or update tests when changing business logic
- Update the README if you add a new endpoint, operator, or environment variable
- Use the existing guard/decorator patterns for new authorization requirements
- Sanitize all user inputs before logging (see CWE-117)

**Don't:**
- Don't commit `.env` or any secrets — `.env` is in `.gitignore`
- Don't use `synchronize: true` in TypeORM config
- Don't bypass the authorization pipeline with ad-hoc permission checks in services
- Don't open a PR without running lint and tests locally first
- Don't introduce new dependencies without discussion in an issue first
- Don't force-push to `main`
