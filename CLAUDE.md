# CLAUDE.md

> **Git policy — never auto-commit or auto-push.** Leave your work in the working tree.
> Run `git commit`, `git push`, or `gh pr create` **only when the user explicitly asks in that
> turn**. Approval for an earlier change does not carry forward, and finishing a task is not
> permission to commit it.

Context for AI assistants. See `README.md` for the overview.

## What it is

`@sudobility/screenwriter_ui` is the shared **web (React DOM)** UI for ViaInk (the `screenwriter_app`):
routing, pages, and presentational components. It is being extracted from `screenwriter_app` so the app
becomes a thin composition shell.

Strict layering (mirrors the `@sudobility/sudojo_ui` pattern):

- **UI + routing only.** No data fetching and no business logic.
  - Business logic → `@sudobility/screenwriter_lib`.
  - Network logic → `@sudobility/screenwriter_client`.
- **No i18n dependency** (no i18next / react-i18next).
  - Leaf / reusable components take **pre-localized strings as props** (`labels` / `*Label`, typed
    `*Labels` objects).
  - Larger pages translate through an **injected `Localizer`** (`useLocalization()` /
    `LocalizationProvider`); the host app supplies the concrete (react-i18next backed) implementation.
- **Routing lives here**: this package owns the `<Routes>` and page components and takes
  `react-router-dom` as a peer. The host app mounts `<BrowserRouter>` and the providers, and injects the
  composition root (`services`, firebase auth backend, i18n init, env).
- ESM-only, compiled with plain `tsc` (no bundler). Ships `dist/` only. **No CSS is shipped** — the
  consumer's Tailwind scans `../screenwriter_ui/src/**/*.{ts,tsx}` (the sibling checkout). License BUSL-1.1.

## Stack & commands

TypeScript (pinned `~6.0.3`; `ignoreDeprecations: "6.0"` + `_ts6_globals.d.ts`). React 19 for dev,
React `>=18` as peer. Deps install with **Bun** (`bun.lock`; no `package-lock.json`).

| Command | What it does |
|---------|--------------|
| `bun install` | Install deps (needs GitHub Packages auth for `@sudobility/*`, see `.npmrc`) |
| `bun run typecheck` | `tsc --noEmit` (strict + `noUnusedLocals/Parameters`) |
| `bun run build` | `tsc -p tsconfig.build.json` → `dist/`, then `node scripts/fix-esm-imports.mjs` |
| `bun run build:watch` / `bun run dev` | Build in watch mode |
| `bun run clean` | `rm -rf dist` |

`typecheck` is stricter than `build` (the build config turns off unused-symbol checks and keeps comments
for `.d.ts` JSDoc). `scripts/fix-esm-imports.mjs` rewrites `tsc`'s extensionless `bundler`-resolution
imports to fully-qualified `./x.js` / `./x/index.js` for Node's native ESM loader.

## Local co-development with screenwriter_app

Like the other `@sudobility/screenwriter_*` / `writing_*` siblings, this is **both** a published package
**and** a checkout next to `screenwriter_app`. The app's `vite.config.ts` aliases
`@sudobility/screenwriter_ui` to this repo's `src/index.ts` when the sibling exists (and its
`tsconfig.json` `paths` mirror that), so app dev/HMR runs against live source; a clean clone falls back to
the published package. Keep the vite alias and tsconfig `paths` in sync (see the app's CLAUDE.md).

## Release / Publish (document only — do not run)

`.github/workflows/ci-cd.yml` delegates to `Sudobility/workflows/.github/workflows/unified-cicd.yml@main`
with `publish-target: github` on push/PR to `main`/`develop`: install (bun) → `typecheck` → build →
publish to **GitHub Packages** when `package.json` `version` is not already published.

## Dependencies

All runtime deps are **peers** (duplicated in `devDependencies` for local builds). The peer set grows as
pages/components are migrated in — add a peer the first time this package imports from it. Never add
`i18next` / `react-i18next`.
