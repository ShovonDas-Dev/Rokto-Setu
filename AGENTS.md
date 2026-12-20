# AI Agent Instructions — Rokto Setu (Blood Donation Platform)

Product requirements come from `docs/PRD.md` and `Assignment-10_CAT_0002.pdf`. Docs under `docs/` (TASKS, RBAC, DATABASE, API-DOCS, …) are the working contract. Do not replace, reinterpret, or silently expand them.

## Repo shape and commands

- Two **independent npm projects**: `client/` (Next.js 16 App Router, Tailwind 4) and `server/` (Express 5, ESM). **No root `package.json`, no workspace tooling, no CI.** Run every command from inside `client/` or `server/`.
- Verification commands (there is **no test runner configured anywhere yet**; `server/tests/` is empty):
  - client: `npm run lint` (ESLint flat config), `npm run typecheck`, `npm run build`
  - server: `npm run typecheck` (no linter/formatter exists server-side)
- Server dev: `npm run dev` → `tsx watch src/server.ts`, default port **4000**. Client dev: `npm run dev`, port **3000**.
- Server is ESM (`"type": "module"`): use explicit **`.js` extensions in relative imports** (see `server/src/server.ts`), or the built `dist/` output breaks under Node.
- Server **fails at startup** unless `CORS_ALLOWED_ORIGINS` is set (`server/src/app.ts:9`). Copy `server/.env.example` → `server/.env` (values only). Client needs `NEXT_PUBLIC_API_BASE_URL` (see `client/.env.example`) or every API call throws a configuration error.
- `client/AGENTS.md` is **auto-generated/rewritten by `next dev`** — do not strip its marker blocks; committing it keeps the tree clean. Next.js 16 differs from older versions: before writing Next code, read `client/node_modules/next/dist/docs/`.
- Client API calls go through the `apiRequest` wrapper in `client/src/lib/api-client.ts`; use it instead of raw `fetch`.
- All client API traffic is browser→Express directly (`NEXT_PUBLIC_API_BASE_URL`); no BFF exists.

## Work authorization

- **Do not write or modify code until the user explicitly asks.** Documentation requests never authorize source changes.
- Follow `docs/TASKS.md` step by step (currently all tasks Not Started); respect dependencies, don't skip TSK-001 open decisions, don't mark a task done without verifying it.
- Work only on the requested task. Ask before major architectural changes, new services/collections, or resolving a documented contradiction.
- If an instruction conflicts with a documented requirement, stop and ask.

## Rules that are easy to get wrong

- Request statuses are exactly `pending`, `inprogress`, `done`, `canceled`; server sets initial status, clients never supply it.
- Public request lists return **only `pending`**; request details are private.
- Donor name/email appear on a request **only while status is `inprogress`**.
- Blocked users: the **only** specified restriction is they cannot create a request — do not infer a full lockout.
- Donors manage only their own requests; Volunteers view/filter all requests and update status only; Admins manage across users. Donor may move own `inprogress` → `done`/`canceled`; other transitions/edit/delete rules are undecided.
- **Frontend restrictions are not security.** Express must enforce auth, role, status, and ownership on every protected request. Never trust caller-supplied IDs, roles, or status.
- Donor-search contact fields are an open privacy decision — return only approved fields.
- Secrets stay server-side only: never in `NEXT_PUBLIC_*`, client bundles, logs, commits, or docs. Don't log or return stack traces/Mongo internals.
- Don't invent API paths, methods, payload keys, pagination, or error envelopes — `docs/API-DOCS.md` marks them unspecified until approved.
- **Icons: always use React Icons (`react-icons`) for all icons** in every new component, section, or page (e.g. `react-icons/lu`, `react-icons/fi`). Do not hand-write inline SVG icon components or add another icon library. This applies to all future work; leave existing UI/behavior untouched.

## Unresolved decisions — do not resolve silently

Default stored role (`donor` vs `user`); admin promotion UI vs database-only; Better Auth/JWT interop and where role/status live; API contract details; donor-search matching/privacy; volunteer/admin status transitions, edit/delete after `pending`, multi-donor claims; payment provider (Stripe or SSLCommerz) and idempotency; chatbot provider/policy; UI library (Hero UI / DaisyUI / shadcn). Full list: `docs/TASKS.md` TSK-001 and `docs/PRD.md` §10.

## Verification and git

- Before finishing: run the applicable lint/typecheck/build commands above; report anything you couldn't run and why. Don't fix unrelated pre-existing failures.
- Assignment commit minimums: **20 meaningful client commits and 12 meaningful server commits**, descriptive messages, coherent changes only — no fabrication or padding. Don't amend existing commits unless asked; never commit secrets or `.env` files.
