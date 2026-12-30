<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Authentication & Browser Security Policy (Mandatory)

- **Never store auth tokens in `localStorage` or `sessionStorage`**: Access tokens live strictly in JS memory (`lib/api/client.ts`), and page reloads restore sessions via `bootstrapAuthSession()` calling `POST /api/v1/auth/refresh` using `HttpOnly; SameSite=Lax` cookies (`__Host-cb_refresh` on HTTPS).
- **CSRF & Cookies**: Always send `credentials: 'include'` and `X-XSRF-TOKEN` on state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`).
- **XSS & Headers**: Preserve CSP and security headers in `next.config.ts`. Never pass user-controlled input into `dangerouslySetInnerHTML` or `innerHTML`.
- See `docs/AUTH_COOKIE_SECURITY.md` for full architecture and verification commands.
