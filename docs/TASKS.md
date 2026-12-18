# Blood Donation Platform — Development Roadmap

**Status:** Not started  
**Source of truth:** The requirements and decisions in the project documentation and Assignment-10_CAT_0002.pdf  
**Priority note:** The assignment does not define task priorities. High, Medium, and Low below are proposed planning priorities; Low includes optional work or work blocked on scope approval.

All tasks currently have status **Not Started**. Dependencies refer to task IDs in this document. Do not begin implementation until explicitly instructed and do not start a task before its dependencies are complete.

## Phase 1 — Project setup

| Task ID | Name | Description | Priority | Dependencies | Status |
|---|---|---|---|---|---|
| TSK-001 | Confirm open decisions | Resolve or explicitly defer role naming, admin promotion, API paths and methods, Better Auth/JWT interoperability, donor privacy, request transitions and claim rules, payment provider and currency, chatbot policy, location data handling, UI library, and TypeScript/JavaScript choice. | High | None | Not Started |
| TSK-002 | Initialize client and server projects | Establish the Next.js App Router client and modular Express.js server using the approved language and UI choices. Keep client and server responsibilities separate. | High | TSK-001 | Not Started |
| TSK-003 | Set up project tooling and environment templates | Configure existing/approved scripts, formatting, linting, and test entry points. Add documented environment-variable placeholders without real credentials; ensure secrets are excluded from source control. | High | TSK-002 | Not Started |

## Phase 2 — Frontend development

| Task ID | Name | Description | Priority | Dependencies | Status |
|---|---|---|---|---|---|
| TSK-004 | Build shared UI foundation | Implement the approved design tokens, reusable components, public navigation, dashboard shell, and responsive foundations from `docs/UI-UX.md`. | High | TSK-002 | Not Started |
| TSK-005 | Build public pages | Implement the home page, public donor-search form, pending-request list, contact section, and public navigation. Use the reference site as inspiration only; do not add unapproved sections. | High | TSK-004 | Not Started |
| TSK-006 | Build authentication and profile screens | Implement registration/sign-in screens and the shared read-only/edit/save profile experience. Keep email read-only. Connect authentication behavior only after its integration is approved. | High | TSK-004 | Not Started |
| TSK-007 | Build donor dashboard screens | Implement donor dashboard, request creation, private request details, own-request list, filters, edit/delete confirmation, and in-progress status actions. | High | TSK-004, TSK-006 | Not Started |
| TSK-008 | Build volunteer dashboard screens | Implement the volunteer dashboard and all-request view with filtering and status-update controls only. Do not add edit/delete controls for volunteers. | High | TSK-004, TSK-006 | Not Started |
| TSK-009 | Build admin dashboard screens | Implement Admin statistics, all-users table and filters, user-management controls, and all-request management UI. Gate admin promotion UI on the decision in TSK-001. | High | TSK-004, TSK-006 | Not Started |
| TSK-010 | Build funding and chatbot interfaces | Implement the private funding table and Give fund entry point, plus the chatbot interface and medical-advice disclaimer. Keep provider-specific behavior behind confirmed integration decisions. | High | TSK-004 | Not Started |
| TSK-011 | Add optional public-site enhancements | If approved and within scope, add donor-search PDF download and/or UI animation. These are optional assignment items, not baseline requirements. | Low | TSK-005, TSK-025 | Not Started |
| TSK-012 | Add optional request-trend charts | If approved, add daily, weekly, and monthly donation-request charts to the Admin dashboard. | Low | TSK-009, TSK-027 | Not Started |

## Phase 3 — Backend development

| Task ID | Name | Description | Priority | Dependencies | Status |
|---|---|---|---|---|---|
| TSK-013 | Create modular Express foundation | Set up the Express app, configuration loading, routing structure, input-validation boundary, and centralized error handling without adding unnecessary framework layers. | High | TSK-002, TSK-003 | Not Started |
| TSK-014 | Finalize Express API contract | Approve HTTP methods, paths, request/response fields, pagination, filtering, and error envelope for the logical operations in `docs/API-DOCS.md`. Do not implement invented routes. | High | TSK-001, TSK-013 | Not Started |
| TSK-015 | Add API validation and error middleware | Implement the approved shared validation and non-sensitive error behavior. Do not return stack traces, secrets, or success-shaped fallbacks. | High | TSK-013, TSK-014 | Not Started |

## Phase 4 — Database integration

| Task ID | Name | Description | Priority | Dependencies | Status |
|---|---|---|---|---|---|
| TSK-016 | Connect MongoDB securely | Configure the server-side MongoDB connection, database settings, environment handling, and approved connection lifecycle. | High | TSK-003, TSK-013 | Not Started |
| TSK-017 | Implement application data model | Implement the approved `donationRequests` and `funding` collections, validation, indexes, and Better Auth user references from `docs/DATABASE.md`. Avoid duplicate profile/auth collections. | High | TSK-001, TSK-016 | Not Started |
| TSK-018 | Integrate Bangladesh location data | Use the assignment's district/upazila resource and approved canonical values. Decide whether to bundle or persist it; do not add a location collection unless approved. | High | TSK-001, TSK-016 | Not Started |
| TSK-019 | Configure Better Auth MongoDB adapter | Confirm and configure the adapter-managed user, account, session, and any required verification models. Add only approved profile, role, and status fields to the authoritative user record. | High | TSK-001, TSK-016 | Not Started |

## Phase 5 — Authentication and RBAC

| Task ID | Name | Description | Priority | Dependencies | Status |
|---|---|---|---|---|---|
| TSK-020 | Implement Better Auth account flows | Implement email/password registration, sign-in, sign-out, and session persistence across private-route reloads. New accounts receive the approved default role and `active` status. | High | TSK-006, TSK-019 | Not Started |
| TSK-021 | Finalize and implement JWT verification | Approve Better Auth token issuance, signing/JWKS, issuer, audience, expiry, claims, and Express verification. Never treat a session cookie as a JWT without confirmation. | High | TSK-001, TSK-013, TSK-020 | Not Started |
| TSK-022 | Enforce backend role and ownership checks | Enforce Guest/public access, authenticated private access, role permissions, record ownership, and the explicit blocked-user request-creation restriction in Express. | High | TSK-017, TSK-021 | Not Started |
| TSK-023 | Verify the RBAC decision matrix | Test each approved role, account status, ownership rule, and allowed request transition against `docs/RBAC.md`. Do not broaden unresolved permissions. | High | TSK-022 | Not Started |

## Phase 6 — Core features

| Task ID | Name | Description | Priority | Dependencies | Status |
|---|---|---|---|---|---|
| TSK-024 | Implement profile and user management | Implement own-profile read/update, ImageBB avatar handling using the approved boundary, Admin user listing/filtering, block/unblock, and approved role promotion. | High | TSK-014, TSK-019, TSK-022 | Not Started |
| TSK-025 | Implement donor search | Implement submitted searches by blood group, district, and upazila using approved location matching and privacy rules. Return only approved donor fields. | High | TSK-014, TSK-018, TSK-022 | Not Started |
| TSK-026 | Implement donation-request workflows | Implement the public pending list, private details, active-user creation, donor-owned listing/filtering/edit/delete, donor claim, and approved status transitions. Support Volunteer status-only access and Admin cross-user management. | High | TSK-014, TSK-017, TSK-022, TSK-007, TSK-008, TSK-009 | Not Started |
| TSK-027 | Implement role dashboards | Provide the donor's welcome and up-to-three recent requests, Admin totals, Volunteer funding total, and role-appropriate dashboard views. Do not include optional trend charts unless TSK-012 is approved. | High | TSK-014, TSK-017, TSK-022, TSK-007, TSK-008, TSK-009 | Not Started |

## Phase 7 — Payment integration

| Task ID | Name | Description | Priority | Dependencies | Status |
|---|---|---|---|---|---|
| TSK-028 | Confirm payment provider and rules | Select Stripe or SSLCommerz and approve currency, amount limits, fees, success/failure/cancellation/refund behavior, callback verification, and duplicate handling. | High | TSK-001 | Not Started |
| TSK-029 | Implement verified payment flow | Implement server-side payment initiation and provider callback/verification using the selected provider. Record funding only after verified success and process retries idempotently. | High | TSK-014, TSK-017, TSK-022, TSK-028 | Not Started |
| TSK-030 | Connect funding UI and totals | Connect the private funding table, contribution flow, and Admin/Volunteer funding totals. Apply the approved Volunteer visibility policy for individual records. | High | TSK-010, TSK-027, TSK-029 | Not Started |

## Phase 8 — AI chatbot

| Task ID | Name | Description | Priority | Dependencies | Status |
|---|---|---|---|---|---|
| TSK-031 | Confirm chatbot policy and provider | Select the provider and decide authentication, supported language, data handling/retention, input limits, and unavailable behavior. Keep the chatbot limited to general blood-donation information. | Medium | TSK-001 | Not Started |
| TSK-032 | Implement chatbot API and interface | Connect the approved chatbot UI and Express integration. Include the medical-advice disclaimer, validate input, keep provider keys server-side, and avoid sending unrelated personal data. | High | TSK-010, TSK-014, TSK-031 | Not Started |

## Phase 9 — Testing and bug fixing

| Task ID | Name | Description | Priority | Dependencies | Status |
|---|---|---|---|---|---|
| TSK-033 | Add focused automated tests | Test validation, authentication, RBAC, ownership, request status rules, donor search, profile updates, funding verification, chatbot safety, and documented error outcomes with the approved test tools. | High | TSK-023, TSK-024, TSK-025, TSK-026, TSK-027, TSK-029, TSK-032 | Not Started |
| TSK-034 | Run end-to-end and responsive checks | Verify the Guest, Donor, Volunteer, and Admin journeys on mobile, tablet, and desktop, including loading, empty, success, and error states. | High | TSK-033 | Not Started |
| TSK-035 | Fix defects and run regression checks | Resolve defects found in testing and rerun affected tests. Verify private-route reload/session behavior and do not report failed external operations as successful. | High | TSK-034 | Not Started |

## Phase 10 — Deployment and submission

| Task ID | Name | Description | Priority | Dependencies | Status |
|---|---|---|---|---|---|
| TSK-036 | Deploy client, server, and database configuration | Deploy the approved architecture, configure secrets through the hosting environment, restrict database access, and verify HTTPS, allowed origins, and any approved BFF/API communication. | High | TSK-035 | Not Started |
| TSK-037 | Verify production acceptance criteria | Check expected routes, private-route refresh, authentication/RBAC, production API behavior, and the assignment's reliability requirements. Resolve CORS, 404, or 504 errors before submission. | High | TSK-036 | Not Started |
| TSK-038 | Prepare project documentation and submission | Complete the required README with purpose, live URL, key features, and used packages; provide client/server repository links and live link; meet the assignment minimum of 20 meaningful client-side commits and 12 meaningful server-side commits without fabricating commits; provide admin credentials only through an approved secure channel. | High | TSK-037 | Not Started |

## Unresolved decisions tracked by the roadmap

Resolve these through TSK-001, TSK-028, and TSK-031 before implementing affected behavior:

- Stored default account role (`donor` or `user`) and Admin promotion through the UI versus database.
- Better Auth/JWT interoperability, authoritative role/status mapping, and Express API paths/methods/contracts.
- Donor-search result fields, contact privacy, partial-location matching, and canonical location values.
- Volunteer/Admin status transitions, request edit/delete rules by status, single- versus multi-donor claims, and concurrency behavior.
- Payment provider, currency, limits, fees, callbacks, failure/refund handling, and idempotency.
- Chatbot provider, authentication, language, retention, privacy, and unavailable behavior.
- Volunteer visibility of individual funding records; Admin content-management scope; avatar upload boundary.
- UI library and TypeScript/JavaScript choice if not already selected.

