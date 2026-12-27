# AGENTS.md

## Project overview

Ilham Work is an admin dashboard for file management, users, roles, and public share links. It uses Next.js 16, React 19, TypeScript, Tailwind CSS v4, and shadcn/ui.

Current dashboard screens are File Manager, WhatsApp, Users, Roles, Activity Log, and Profile. The login route is `/login`, and public share pages live at `/share/[token]`. Activity Log is superadmin-only and reads `/api/v1/activity-logs`; never add edit/delete actions for audit rows there.

This repository uses the shadcn `radix-nova` style. The shadcn CLI reports `base: "radix"`, which refers to Radix UI. Always inspect the local components in `src/components/ui/` because individual wrappers may use different primitives.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## shadcn skill

Use the shadcn skill for all work involving shadcn/ui components, styling, composition, registries, presets, or `components.json`.

If the skill is not available, install it with:

```bash
npx skills add shadcn/ui
```

The skill contains the component, styling, composition, accessibility, and CLI rules. Do not duplicate those rules here. Always inspect the local component source before using it.

Do not modify files inside `src/components/ui/` or `src/components/calendar/`. Keep these components intact and apply styling or customization where they are used.

## Setup

This project uses npm.

```bash
npm install
npm run dev
```

Docker build uses `output: "standalone"` and serves on port 7001:

```bash
docker build \
  --build-arg NEXT_PUBLIC_API_BASE_URL=http://localhost:8080 \
  --build-arg NEXT_PUBLIC_APP_URL=http://localhost:7001 \
  -t fe-workilham .
docker run -p 7001:7001 fe-workilham
```

`NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_APP_URL` are build-time values. The API must allow the frontend origin in `CORS_ORIGINS`, and `FILE_SHARE_BASE_URL` must point to `<frontend-origin>/share`.

Security headers are configured statically in `security-headers.mjs` and applied to all routes in `next.config.mjs`: HSTS (`max-age=31536000; includeSubDomains`), CSP with `frame-ancestors 'self'`, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, and Permissions-Policy. `poweredByHeader` is disabled. `src/proxy.ts` handles the legacy redirects and copies the same headers onto redirect responses because `next.config` redirect responses do not inherit `headers()`. The CSP allowlist reads `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_CAP_URL` (falling back to `CAP_URL`), and jsDelivr for Cap widget; it intentionally allows inline scripts/styles and `wasm-unsafe-eval` for Next.js and Cap. Rebuild with the production origins and update the CSP builder whenever a new external origin is added. Do not enable HSTS preload until every subdomain, including `cap.workilham.my.id`, is confirmed HTTPS-only.

Available commands:

```bash
npm run build
npm run lint
npm run format
npm run check
npm run check:fix
npm run generate:presets
npm audit                       # dependency vulnerability scan (optional local/CI check)
```

There is currently no automated test command. Run build, lint, check, or other validation commands only when the user explicitly requests that validation.

## Co-location-based structure

Keep feature code close to the route that owns it.

- Dashboard routes: `src/app/(main)/dashboard/<screen>/page.tsx`
- Screen-specific components, data, and schemas: `src/app/(main)/dashboard/<screen>/_components/`
- Shared dashboard components: `src/app/(main)/dashboard/_components/`
- Shared application components: `src/components/`
- Local shadcn components: `src/components/ui/`
- Shared hooks and utilities: `src/hooks/` and `src/lib/`
- HTTP clients and typed API functions: `src/lib/api/`
- Theme presets: `src/styles/presets/`

Auth uses an in-memory access token with refresh cookie rotation in `src/lib/api/client.ts`. Login and public share unlock require a Cap token from `src/components/cap-widget.tsx`; the widget endpoint comes from build-time `NEXT_PUBLIC_CAP_URL` + `NEXT_PUBLIC_CAP_SITE_KEY` (with `CAP_URL`/`CAP_SITE_KEY` fallback), and tokens are single-use so remount the widget after failures. Login may return `mfa_required`; complete it through `POST /auth/mfa/challenge` before navigating to the dashboard. Profile MFA management lives in `src/lib/api/mfa.ts` and `src/app/(main)/dashboard/profile/_components/mfa-card.tsx`. WhatsApp template/broadcast admin lives at `/dashboard/whatsapp` and uses `src/lib/api/whatsapp.ts`; it is JWT/RBAC-only and must never call the HMAC gateway. File manager requests use `apiRequest` from the same module. File actions include both `Move to trash` and file-only `Delete permanently` (`DELETE /api/v1/file-manager/files/:id/permanent`); the permanent action uses a destructive confirmation dialog, bypasses trash, and must never be exposed to read-only owner views. Public share requests use `src/lib/api/public-share.ts` so a password challenge never triggers auth refresh. PDF preview uses the self-hosted PDF.js canvas viewer in `src/components/pdf-preview.tsx` (no iframe); its worker, cmaps, fonts, wasm, and iccs are generated into `public/pdfjs/` by `scripts/copy-pdfjs-assets.mjs` through `predev`/`prebuild`, and `worker-src 'self' blob:` plus the existing CSP allow it. Do not call `fetch` directly for API requests; use the existing axios clients.

Keep a component inside its route until it is reused by another feature. Do not move screen-specific code into a shared directory preemptively.

## Creating or extending a screen

1. Inspect the closest current screen before writing code. File Manager, Users, and Roles are useful references.
2. When reproducing a UI from a screenshot or image, follow its visual direction closely, including layout, hierarchy, spacing, component structure, and important details. Implement it with the project's existing components and semantic theme tokens rather than copying raw color values. If the design needs a color that is not available through the existing theme tokens, or the user explicitly requests a non-theme color, use a named color from Tailwind's default palette. Do not use arbitrary hex, RGB, HSL, or OKLCH values.
3. Reuse the existing dashboard shell, local components, layout controls, and theme tokens.
4. Break each new page into focused components inside the route's `_components/` directory. Keep `page.tsx` small and focused on composing those pieces.
5. Keep `page.tsx` as a Server Component by default. Move interactive or browser-dependent code into a dedicated Client Component.
6. Add the screen to `src/navigation/sidebar/sidebar-items.ts` when it should appear in the dashboard navigation.
7. Decide the information hierarchy before choosing widgets. Let the content determine the page structure.
8. Keep the established visual rhythm where it fits: compact spacing, clear typography hierarchy, responsive action rows, and grids that collapse cleanly on smaller screens.
9. Widget selection is not a fixed formula. Try different arrangements of cards, resource rows, meters, charts, tabs, empty states, and actions, then keep the version that communicates the content clearly and feels consistent with the project.
10. Match nearby screens in card density, borders, radius, spacing, content width, and responsive behavior.
11. Use semantic theme tokens so new screens work with light mode, dark mode, and the existing theme presets.
12. Handle relevant loading, empty, error, disabled, and overflow states.
13. Keep screens accessible with semantic HTML, keyboard support, visible focus states, labels, and appropriate ARIA attributes.

## Code conventions

- Every API mutation except uploads must pass through a confirmation dialog using `src/components/confirm-dialog.tsx` (or an existing `AlertDialog`) before the request is sent. Validate the form first, show the confirmation, keep the original form open on failure, and disable repeated submissions while pending. Uploads (file manager, drag/drop, public share upload) are exempt. Login and logout are not CRUD mutations and do not use confirmation dialogs.
- TypeScript strict mode is enabled. Use precise types and avoid `any`.
- Use the existing `@/` import aliases.
- Follow the Biome configuration: double quotes, semicolons, two-space indentation, sorted imports, and a 120-character line width.
- Avoid unnecessary dependencies.
- Keep changes focused and do not refactor unrelated files.

## Contributions

- Use conventional commit prefixes such as `feat:`, `fix:`, `refactor:`, `docs:`, and `chore:`.
- Include screenshots for new screens and material visual changes. Include mobile and dark-theme states when relevant.
- Explain new reusable patterns or dependencies in the pull request.
- Follow `CONTRIBUTING.md` for the contribution workflow.

<!-- antislop:start -->
## antislop
For UI, copy, people, mobile layout, or code comments work, read these installed skill files directly (use these paths even if a same-named global skill exists):
- Core filter, always on: `antislop`: `.agents/skills/antislop/SKILL.md`
- UI / visual: `antislop-ui`: `.agents/skills/antislop-ui/SKILL.md`
- Copy & text: `antislop-copywriting`: `.agents/skills/antislop-copywriting/SKILL.md`
- People: `antislop-human`: `.agents/skills/antislop-human/SKILL.md`
- Mobile / responsive: `antislop-layoutmobile`: `.agents/skills/antislop-layoutmobile/SKILL.md`
- Code comments: `antislop-code`: `.agents/skills/antislop-code/SKILL.md`
Before starting, follow the core's "Two Usage Modes" section in strict order: explicit session instruction first, then global preference, then ask. A session instruction always wins. For a resolved mode, say `antislop active: <mode> (session override).` or `antislop active: <mode> (global preference).` once before presenting findings or making edits, using the actual mode and source. Acknowledging the user's request without naming the source does not replace this notice.
Only an explicit choice of antislop during or after selects a session mode. A request to review, audit, or avoid file edits does not select a mode; read the global preference in that case. Another skill's mode does not select antislop's mode.
If the mode is unresolved, ask during/after and end the response; wait for the answer before any UI review, planning, or concept. For read-only tasks, put the active-mode notice only at the start of the final answer, never in progress messages. For editing tasks, announce before the first edit and omit it from the final answer.
To update antislop later: `npx antislop-ai --update`, or run `npx antislop-ai` and pick Overwrite them.
<!-- antislop:end -->
