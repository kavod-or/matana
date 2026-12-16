# Working on matana

matana is a Secret Santa app built with SvelteKit, TypeScript, Node.js 24+, and SQLite. Use English for code, comments, and repository documentation.

## Development and verification

- Install dependencies with `npm ci` and start development with `npm run dev`.
- Run `npm run check` for type and Svelte diagnostics and `npm run build` for a production build.
- For UI changes, check the affected flow on mobile and desktop. For Docker changes, validate the example with `docker compose -f compose.example.yaml config --quiet`.

## Application conventions

- Keep user-facing text in `src/lib/i18n.ts`. German and English are the standard languages and Turkish is unlocked by the Easter egg. Update all three translations when changing UI copy.
- Admin and participant links carry secret keys. Keep authorization checks on the server for reads and writes, issue admin keys server-side, and keep real keys out of logs, fixtures, and screenshots. Preserve existing links when changing storage or routing.
- Add new numbered migrations under `src/lib/server/migrations/` and register them in `src/lib/server/db.ts`. Check data changes against an existing database as well as a fresh one. Use temporary databases for tests.

## Deployment and local files

- Track `compose.example.yaml`. Keep local `compose.yaml`, `.env`, `data/`, and `IMPLEMENTIERUNGSPLAN.md` out of commits.
- Preserve the loopback binding on port 3000 and the non-root, read-only container setup. The writable bind mount `./data:/data` holds SQLite and its companion files.
- Use `MATANA_PUBLIC_URL` for the public origin behind a reverse proxy and `MATANA_SOURCE_URL` for the footer link to the corresponding source. Keep the AGPL-3.0-only licensing metadata consistent.

## Versioning

- Before every commit, review the changes being committed and apply the appropriate version bump if needed.
- For a larger change, increment the minor version and reset the patch version to zero, for example `0.1.2` → `0.2.0`.
- For a small fix, increment the patch version, for example `0.1.2` → `0.1.3`.
- Documentation-only changes do not require a version bump.
- Keep `package.json` and `package-lock.json` in sync. The footer displays the version from `package.json`.
