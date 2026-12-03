# @sudobility/screenwriter_ui

Shared **web (React DOM)** UI for ViaInk (the `screenwriter_app`): routing, pages, and presentational
components. Extracted from `screenwriter_app` so the app is a thin composition shell.

- **UI + routing only** — business logic lives in `@sudobility/screenwriter_lib`, network logic in
  `@sudobility/screenwriter_client`.
- **No i18n dependency** — leaf components take pre-localized strings as props; pages translate through an
  injected `Localizer` (`LocalizationProvider` / `useLocalization`) that the host app supplies.
- **Routing lives here** — this package owns the route table and pages (`react-router-dom` is a peer); the
  app mounts `<BrowserRouter>` and the providers.
- ESM-only, `tsc`-built, ships `dist/` only, **no CSS** (the consumer's Tailwind scans this repo's `src/`).

## Commands

```sh
bun install        # needs GitHub Packages auth (see .npmrc)
bun run typecheck  # tsc --noEmit (strict)
bun run build      # tsc -> dist/, then fix-esm-imports
```

See `CLAUDE.md` for the layering rules and local co-development setup with `screenwriter_app`.
