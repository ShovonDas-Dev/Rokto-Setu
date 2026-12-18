# AI Agent Instructions — Blood Donation Platform

These instructions apply to AI agents working in this project. The project documentation and Assignment-10_CAT_0002.pdf define the product requirements. Do not replace, reinterpret, or silently expand them.

## 1. Project overview and technology

The Blood Donation Platform connects people who need blood with donors and supports donation coordination, community funding, and general blood-donation education.

The assignment specifies:

- **Frontend:** Next.js App Router. The assignment permits TypeScript or JavaScript; use the approved project choice.
- **Backend:** Express.js with a modular structure.
- **Database:** MongoDB.
- **Authentication:** Better Auth with its MongoDB adapter, email/password authentication, JWT verification on private APIs, and role-based access control.
- **Avatar upload:** ImageBB.
- **Payment:** Select either Stripe or SSLCommerz; the provider is not yet confirmed.
- **AI chatbot:** Provider and data policy are not yet confirmed.
- **UI library:** The assignment offers Hero UI, DaisyUI, or shadcn/ui; follow the selected project choice.

The architecture document proposes a Next.js backend-for-frontend (BFF), but that communication pattern is not confirmed. Do not treat proposals or open decisions in the documentation as approved implementation requirements.

## 2. Work authorization and roadmap

- **Do not start coding until the user explicitly instructs you to implement or modify code.** A request to create or update documentation alone does not authorize source-code changes.
- Follow [docs/TASKS.md](./docs/TASKS.md) step by step. Respect dependencies, do not skip prerequisite decisions, and do not mark a task complete without verifying its outcome.
- Work only on the requested task and its necessary dependencies. Do not opportunistically implement unrelated roadmap items.
- Ask for user approval before a major architectural change, changing product behavior, resolving a documented contradiction, or introducing a new external service or data store.
- If an instruction conflicts with an existing requirement, stop that part of the work and ask for clarification instead of choosing silently.

## 3. Architecture and code organization

- Keep Next.js responsible for the web experience and Express responsible for domain APIs, authorization, validation, and application data access.
- Keep Express modules aligned to the documented domains: users/profiles, donor search, donation requests, funding, chatbot, and required integrations.
- Follow existing folder structure, naming, formatting, and helper patterns. If no convention exists, choose a simple, consistent convention and avoid unnecessary layers or abstractions.
- Do not assume the proposed BFF, API version, endpoint path, HTTP method, request/response envelope, or JWT transport is finalized. Use [docs/API-DOCS.md](./docs/API-DOCS.md) and obtain approval before committing to unspecified contracts.
- Do not introduce new frameworks, services, collections, or architectural complexity without a demonstrated requirement and approval.

## 4. Coding standards and naming

- Follow the repository's configured formatter, linter, and type checker. Prefer type-safe code when TypeScript is selected; do not weaken types to bypass errors.
- Reuse existing validation, error, API, and UI helpers. Make small, focused changes consistent with nearby code.
- Use clear names that reflect domain concepts. Follow existing casing conventions; if none exist, use PascalCase for React components/types and camelCase for variables, functions, and methods.
- Keep UI components reusable only when reuse improves clarity. Avoid premature abstractions, speculative configurability, and unrelated refactors.
- Add comments only when they clarify non-obvious behavior.

## 5. Database and API rules

- Follow [docs/DATABASE.md](./docs/DATABASE.md). Better Auth owns its authentication models; application records belong in the approved application collections. Do not create a duplicate profile store or additional collections without approval.
- Keep identity, profile, role, and account status in one authoritative user record. Confirm the adapter's actual identifier type and schema; application references must match it.
- Use the defined request statuses: `pending`, `inprogress`, `done`, and `canceled`. New requests begin as `pending`.
- Public request lists contain only pending requests. Request details are private.
- Do not invent API paths, methods, payload keys, pagination parameters, filtering behavior, or response envelopes. The current API document marks these as unspecified until approved.
- Validate all request input at the Express boundary, including required fields, blood groups, canonical locations, status values, and resource ownership.
- Never trust caller-supplied user IDs, roles, status, or ownership claims when verified server-side identity is available.

## 6. Authentication and RBAC

- Better Auth handles the documented email/password account and session flows. Email verification, password reset, and social login are not required by the assignment.
- Private Express APIs require verified JWT authentication and server-side role authorization. Do not assume a Better Auth session cookie is a JWT. JWT issuance, signing/JWKS, claims, issuer, audience, expiry, and transport must be confirmed before implementation.
- **Frontend restrictions are not security.** Hiding a page, button, row, or action cannot authorize an operation. Express must enforce authentication, role, account status, and resource ownership on every protected request.
- Guest is an unauthenticated state, not a stored role. The default stored role is described as either `donor` or `user`; do not normalize this conflict without approval.
- Donors manage only their own requests. Volunteers can view/filter all requests and update status only. Admins can manage requests across users and manage user roles/status as documented.
- The only explicit blocked-user restriction is that a blocked user cannot create a donation request. Do not infer a full account lockout or additional blocked-user restrictions.
- Donors may change their own in-progress request to `done` or `canceled`. Volunteer/Admin transitions, multiple claims, and edit/delete rules after status changes remain unresolved; do not invent them.
- Admin promotion through the UI conflicts with database-only promotion guidance. Do not implement the disputed path until approved.

## 7. Security, privacy, and validation

- Never expose, commit, or log secrets, passwords, session tokens, JWTs, verification values, database credentials, ImageBB keys, payment keys, or AI provider keys.
- Keep secrets in server-side environment configuration. Never put secrets in `NEXT_PUBLIC_*` variables, client bundles, URLs, screenshots, or documentation.
- Use least-privilege database access and secure transport. Do not store raw payment credentials.
- Protect names, email addresses, avatars, blood groups, locations, requests, and funding records as personal information.
- Do not disclose donor contact details in search unless an explicit product decision permits it. Return only approved donor-search fields.
- Show associated donor information only while a request is `inprogress`, per the product rule.
- Do not send unrelated profile, donor, or request data to an AI provider. Keep chatbot responses general and include the healthcare-professional disclaimer for personal medical guidance.
- Validate external payment callbacks and record funding only after verified success. Make provider retries safe against duplicate records once the provider contract is approved.

## 8. Error handling and testing

- Use the project's centralized Express error handling. Surface failures explicitly; do not silently catch errors, return success-shaped fallbacks, or claim a write/payment succeeded when it did not.
- Return non-sensitive errors. Do not expose stack traces, MongoDB internals, secrets, or unnecessary personal data.
- The exact error envelope and status-code contract are not finalized. Follow the approved API contract rather than inventing one.
- Use the existing test runner and smallest relevant test command. Add focused tests for behavior changed, especially authorization, ownership, blocked-user request creation, request-state rules, input validation, and payment verification.
- Before completion, run applicable tests, lint, and type checks available in the project. Report commands that could not be run and the reason.
- Do not fix unrelated pre-existing failures unless asked or they directly prevent validation of the requested change.

## 9. Git and commit guidelines

- Follow the assignment minimum of **20 meaningful client-side commits and 12 meaningful server-side commits**, using descriptive messages. Do not fabricate commits, split work artificially to satisfy a count, or commit unrelated files.
- Use the repository's established commit-message style. Each commit should represent a coherent change.
- Never commit secrets, credentials, generated environment files, or unrequested artifacts.
- Do not amend or rewrite existing commits unless the user explicitly asks.
- Keep client and server repository/submission links accurate and document them in the required README when that work is authorized.

## 10. Documentation maintenance

- Read the relevant existing documentation and [docs/TASKS.md](./docs/TASKS.md) before implementation. Treat [docs/PRD.md](./docs/PRD.md) and the Assignment PDF as the product-requirement sources; use the other documents for their stated domain.
- Never change a requirement, permission, status transition, payment rule, or privacy rule without user approval.
- When a user-approved change affects documentation, update only the requested and directly dependent documents. Keep assumptions and unresolved decisions explicit and consistent across PRD, FEATURES, USER-FLOW, UI-UX, ARCHITECTURE, DATABASE, API-DOCS, RBAC, and TASKS.
- Use clear, professional English and relative links between project documents.
- Do not add documentation files unless requested or needed to maintain a directly affected document.

## 11. Unresolved decisions

Do not silently resolve these documented issues:

- Default account role naming (`donor` or `user`) and admin promotion through the UI versus database.
- Better Auth/JWT interoperability and authoritative storage/mapping for role and status.
- Express API paths, methods, payload names, pagination/filter parameters, and error envelope.
- Donor-search matching, result fields, and contact visibility.
- Volunteer/Admin request-status transitions, request edit/delete restrictions by status, and one-versus-multiple donor claims.
- Payment provider, currency, fees, limits, callback/failure/refund behavior, and idempotency contract.
- Chatbot provider, authentication, languages, retention, privacy, and failure behavior.
- Volunteer access to individual funding records, Admin content-management scope, and avatar-upload API boundary.
- UI library, TypeScript/JavaScript choice, and whether the proposed Next.js BFF is adopted.

