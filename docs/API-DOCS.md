# Blood Donation Platform — API Documentation

**Status:** Requirement-level API contract; routes are not finalized  
**Backend:** Express.js modular API  
**Sources:** [PRD.md](./PRD.md), [FEATURES.md](./FEATURES.md), [USER-FLOW.md](./USER-FLOW.md), [ARCHITECTURE.md](./ARCHITECTURE.md), [DATABASE.md](./DATABASE.md), and Assignment-10_CAT_0002.pdf

## 1. Scope and route status

The source documents require Express APIs for user/profile operations, donor search, donation requests, funding, and chatbot requests. They do **not** specify Express endpoint URLs, HTTP methods, API versioning, or a request/response envelope. The architecture also explicitly leaves exact endpoint paths as an implementation decision.

For the initial connectivity check only, `GET /api/health` is explicitly approved as an operational endpoint. It does not finalize any product-domain route. The Funding module is the implemented exception documented in §7; its methods, URLs, and response contracts are deployable contracts. Other routes below remain **Not specified** and document required API operations and their logical inputs/outputs, not deployable URLs. Confirm the HTTP method, URL, wire field names, and response envelope before implementing those operations.

Frontend routes such as `/dashboard/profile` and `/dashboard/all-users` are web pages, not Express API endpoints.

## 2. Shared API rules

### Operational health check

| Method | URL | Authentication | Success response | Scope |
|---|---|---|---|---|
| `GET` | `/api/health` | None | `200 { "status": "ok" }` | Confirms the Express process responds. It does not check MongoDB or external services. |

### Authentication and authorization

- Private Express operations require a valid JWT and server-side authorization. The assignment requires JWT verification but does not specify how Better Auth issues a JWT Express can verify.
- The Better Auth session cookie is not assumed to be a JWT. Do not accept an unverified token or infer a JWT format.
- JWT transport, signing key/JWKS, issuer, audience, token lifetime, claims, and the Next.js-to-Express call path remain unconfirmed. The architecture's Next.js BFF and bearer-token forwarding are proposals, not a finalized contract.
- Resolve current user role and account status from the authoritative user record when authorizing sensitive operations. Do not trust a role or user ID supplied in the request body.
- Roles: **Guest** means unauthenticated and is not a stored account role. Stored new-account role terminology (`donor` versus `user`) remains unresolved. This document calls the end-user role **Donor**.
- A blocked account cannot create a donation request. The effect of blocking on sign-in or other operations is unspecified.

### Validation and errors

- Validate all request input at the Express boundary, including enum values, required fields, ownership, account status, and role permissions.
- Use the exact blood-group values `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, and `O-`.
- Donation-request statuses are `pending`, `inprogress`, `done`, and `canceled`. New requests always start as `pending`.
- Never return password hashes, session tokens, verification values, provider secrets, or payment credentials.
- The architecture calls for explicit, non-sensitive errors, but does not define a response envelope. Error payload shape and exact messages are therefore not specified.

The status-code mapping below is a recommended convention, not a confirmed wire contract:

| HTTP status | Recommended meaning |
|---|---|
| `400` | Invalid or incomplete input |
| `401` | Missing, invalid, or expired authentication |
| `403` | Authenticated but not permitted by role, ownership, or account status |
| `404` | Requested record does not exist or is not visible to the caller |
| `409` | State conflict, such as a request no longer being pending; use only if this concurrency rule is adopted |
| `502` | Payment-provider or AI-provider failure |
| `500` | Unexpected server failure |

Use the application's final shared error envelope once it is agreed. The implemented Funding module uses `{ "error": { "message": "..." } }`; this is a module contract only and does not finalize the shared envelope for other modules. Do not expose stack traces, database details, secrets, or unnecessary personal data.

### Pagination and filtering

- Pagination is optional for admin user listings. It is optional for donor request listings; if not implemented, return all matching requests. The assignment does not define pagination parameter names, page numbering, limits, cursor rules, or response metadata.
- Donor request filtering must support the four defined statuses. Admin and volunteer request pages support filtering, but the complete filter set is not specified.
- The public request list returns only `pending` requests.
- Search results must not be returned before a donor search is submitted.
- Donor-search result fields and donor contact visibility remain undecided.

## 3. Authentication integration

Authentication is handled by **Better Auth** through its configured Next.js integration, not by a second Express password/session implementation. The assignment requires email/password registration and sign-in, sign-out, persistent private-route sessions, and JWT verification on private Express APIs. Email verification, password reset, and social login are not required.

| Operation | Method | URL | Purpose and contract |
|---|---|---|---|
| Register | Better Auth-managed; method and mount path not specified | Not specified | Register with email, name, avatar, blood group, district, upazila, password, and password confirmation. A successful account has the default donor/user role and `active` status. Avatar upload uses ImageBB, but its API boundary is not specified. |
| Sign in | Better Auth-managed; method and mount path not specified | Not specified | Sign in with email and password and establish the configured Better Auth session. |
| Sign out | Better Auth-managed; method and mount path not specified | Not specified | End the authenticated session. Exact response and cookie behavior depend on the Better Auth configuration. |
| Validate session / obtain API identity | Better Auth integration; not an Express endpoint defined by the requirements | Not specified | Preserve the signed-in session across private-route reloads. How an Express-verifiable JWT is issued or obtained remains an integration decision. |

Do not document or implement Better Auth route paths, JWT claims, token exchange endpoints, or session-cookie semantics as confirmed until the Better Auth configuration is selected.

## 4. Users and profiles module

User identity, profile, role, and account status use the single authoritative Better Auth user record described in [DATABASE.md](./DATABASE.md). The admin user-management routes are implemented under `/api/users` as listed below; profile operations remain unchanged.

| Operation | Method | URL | Authentication | Allowed roles |
|---|---|---|---|---|
| Read own profile | Not specified | Not specified | Required | Donor, Volunteer, Admin |
| Update own profile | `PATCH` | `/api/users/me` | Required | Donor, Volunteer, Admin |
| List users | `GET` | `/api/users` | Required | Admin |
| Change user status | `PATCH` | `/api/users/:id/status` | Required | Admin |
| Promote donor to volunteer | `PATCH` | `/api/users/:id/role` | Required | Admin |
| Promote donor/volunteer to admin | Not implemented | Not implemented | Required only if UI promotion is approved | Admin, subject to the unresolved promotion conflict |

**Implemented admin user-management contract:**

- `GET /api/users` returns `{ "users": [{ "id", "name", "email", "image", "role", "status", "bloodGroup", "district", "upazila" }] }`, newest first. It returns only these fields and never credentials or session data. Search, role/status filters, and pagination are applied in the admin UI over this list.
- `PATCH /api/users/:id/status` accepts `{ "status": "active" | "blocked" }` and returns `{ "user": { ... } }` using the same user fields. A missing user returns `404`.
- `PATCH /api/users/:id/role` accepts `{ "role": "donor" | "volunteer" }` and returns `{ "user": { ... } }`. Admin-only role promotion is not exposed: assigning `admin` is rejected, and an existing admin account cannot be changed through this route. Changing between donor and volunteer is supported.

### Read own profile

- **Purpose:** Return the signed-in user's profile for `/dashboard/profile`.
- **Request parameters/body:** No product-defined parameters or body. Identify the user from verified authentication, not a caller-supplied user ID.
- **Success payload (conceptual):** Name, read-only email, avatar URL, blood group, district, upazila, role, and status as needed by the UI. Do not include credentials or session data.
- **Possible errors:** Recommended `401`, `403`, `500`.

### Update own profile

- **Purpose:** Save profile changes.
- **Request parameters/body (conceptual fields):** Editable name, avatar URL, blood group, district, and upazila. Email is read-only and must not be updated through this operation. Whether every profile field is mandatory is unresolved.
- **Success payload (conceptual):** Updated profile fields; exact response envelope is not specified.
- **Possible errors:** Recommended `400`, `401`, `403`, `500`.
- **Avatar:** The assignment requires ImageBB. Whether upload is a separate Express endpoint, a Next.js operation, or an external client upload is not specified. Do not expose an ImageBB secret in the client.

### List users

- **Purpose:** Populate the Admin all-users table with avatar, email, name, role, status, blood group, and location.
- **Request parameters/body:** None. Returns all users; the admin UI performs search, role/status filters, and pagination.
- **Authentication / allowed roles:** Required; Admin only (`401` unauthenticated, `403` non-admin).
- **Success payload:** `{ "users": [...] }` with `id`, `name`, `email`, `image`, `role`, `status`, `bloodGroup`, `district`, and `upazila`.
- **Possible errors:** `401`, `403`, `500`.

### Change user status

- **Purpose:** Block an active user or unblock a blocked user.
- **Request parameters/body:** `{ "status": "active" | "blocked" }`; the target user ID comes from the route parameter.
- **Business rules:** Admin only; transitions are `active` → `blocked` and `blocked` → `active`. A blocked user cannot create a donation request.
- **Success payload:** `{ "user": { ... } }` with the updated user fields.
- **Possible errors:** `400`, `401`, `403`, `404`, `500`.

### Promote a user

- **Purpose:** Change a non-admin user between `donor` and `volunteer`.
- **Request parameters/body:** `{ "role": "donor" | "volunteer" }`; the target user ID comes from the route parameter.
- **Authentication / allowed roles:** Admin only. Admin promotion conflicts with the instruction to create admins by editing the database and is not exposed.
- **Success payload:** `{ "user": { ... } }` with the updated role and user fields, without credentials or session data.
- **Possible errors:** `400`, `401`, `403`, `404`, `500`.
- **Open decision:** Do not expose or implement an admin-promotion operation until the UI-versus-database conflict is resolved.

## 5. Donor search module

| Operation | Method | URL | Authentication | Allowed roles |
|---|---|---|---|---|
| Search donors | Not specified | Not specified | Not required by the public-search requirement | Guest, Donor |

- **Purpose:** Return matching donors after a submitted search.
- **Request parameters:** Blood group, district, and upazila. These are product inputs; API query-key names are not specified. The supported blood groups are listed in [Shared API rules](#2-shared-api-rules).
- **Validation:** Validate selected locations against the assignment's Bangladesh geography data. Whether all filters are mandatory and how partial location selections are matched are unresolved.
- **Success payload (conceptual):** Matching donor records with only approved result fields. The assignment does not define those fields or whether contact details may be shown. Do not expose additional personal information by default.
- **No results:** Return an empty result set after a submitted search with no matches. Exact payload shape is not specified.
- **Possible errors:** Recommended `400`, `500`.
- **Initial state:** The UI must show no donor results before search submission; this is a client state, not an instruction to return all donors from an unfiltered API call.

## 6. Donation requests module

### Required operations

| Operation | Method | URL | Authentication | Allowed roles |
|---|---|---|---|---|
| List public pending requests | Not specified | Not specified | Not required | Guest, Donor |
| Read request details | Not specified | Not specified | Required | Donor, Volunteer, Admin |
| Create request | Not specified | Not specified | Required; account must be active | Donor |
| List own requests | Not specified | Not specified | Required | Donor |
| List all requests | Not specified | Not specified | Required | Volunteer, Admin |
| Confirm donation / claim request | Not specified | Not specified | Required | Donor |
| Update own request details | Not specified | Not specified | Required | Donor, for own requests |
| Delete own request | Not specified | Not specified | Required | Donor, for own requests |
| Update request status | Not specified | Not specified | Required | Donor for own permitted transition; Volunteer for status updates; Admin across users' requests |
| Update/delete any request | Not specified | Not specified | Required | Admin |

The table lists logical operations, not separate confirmed URL paths. The implementation may consolidate operations, but the path and method mapping must be decided rather than inferred from this document.

### List public pending requests

- **Purpose:** Provide the public request list.
- **Request parameters/body:** No required parameters are specified. Optional pagination is not defined.
- **Authentication / allowed roles:** Public; Guest and signed-in Donor.
- **Success payload (conceptual):** Pending requests showing recipient name, location, blood group, date, and time, plus an identifier for the view action.
- **Filtering rule:** Return only records with status `pending`, regardless of client-supplied status filters.
- **Possible errors:** Recommended `500`.

### Read request details

- **Purpose:** Return all information entered for one request.
- **Request parameters/body:** Request identifier; its URL location and exact format are not specified.
- **Authentication / allowed roles:** Required for every role. Guest access redirects to sign-in at the web layer; Express must not return private details to an unauthenticated caller.
- **Success payload (conceptual):** Request fields from [DATABASE.md](./DATABASE.md). Donor name and email are shown only while status is `inprogress`.
- **Possible errors:** Recommended `401`, `403`, `404`, `500`.

### Create request

- **Purpose:** Create a donation request.
- **Request body (conceptual fields):** Recipient name, district, upazila, hospital name, full address, blood group, donation date, donation time, and request message. Requester identity is derived from the signed-in user; requester name/email are not trusted from the body.
- **Authentication / allowed roles:** Required; active Donor only.
- **Business rules:** The API sets status to `pending`; clients cannot supply the initial status. Blocked users cannot create requests.
- **Success payload (conceptual):** The created request, including its identifier and `pending` status.
- **Possible errors:** Recommended `400`, `401`, `403`, `500`.

### List own requests

- **Purpose:** Return the signed-in donor's requests for the dashboard and all-requests page.
- **Request parameters:** Optional status filter; supported values are `pending`, `inprogress`, `done`, and `canceled`. Pagination is optional; names, limits, ordering, and response metadata are unspecified.
- **Authentication / allowed roles:** Required; Donor. Scope results to the authenticated user.
- **Success payload (conceptual):** Matching requests with recipient, location, date/time, blood group, status, and permitted actions/data. Show associated donor information only while `inprogress`.
- **Dashboard behavior:** The donor dashboard displays at most three most recent requests and hides the section when there are no requests. Whether this is a separate query or a list option is not specified; do not invent a query parameter.
- **Possible errors:** Recommended `400`, `401`, `403`, `500`.

### List all requests

- **Purpose:** Support volunteer and admin request-management pages across all users.
- **Request parameters:** Filters are available, but the complete filter set, parameter names, sorting, and pagination are not specified. Status values are the four defined request statuses.
- **Authentication / allowed roles:** Required; Volunteer and Admin.
- **Success payload (conceptual):** Matching request records. Volunteers receive status-update capability only; admins receive the request-management capabilities permitted by the PRD.
- **Possible errors:** Recommended `400`, `401`, `403`, `500`.
- **Privacy:** Do not include donor identity unless the request is `inprogress`.

### Confirm donation / claim a request

- **Purpose:** Associate the signed-in donor with a pending request and move it to `inprogress`.
- **Request parameters/body:** Request identifier and an explicit confirmation action. Exact method, path, and body shape are not specified. Donor identity is derived from authentication.
- **Authentication / allowed roles:** Required; Donor.
- **Business rules:** Only a confirmed response to a `pending` request can produce the specified transition `pending` → `inprogress`.
- **Success payload (conceptual):** Updated request status and association with the signed-in donor.
- **Possible errors:** Recommended `400`, `401`, `403`, `404`; `409` if the request changed before confirmation and conditional updates are adopted.
- **Open decisions:** Multiple donor claims and exact concurrency behavior are unresolved.

### Update request details

- **Purpose:** Save edits to a donor's own request. Admins can manage requests across users.
- **Request parameters/body (conceptual fields):** Request identifier and editable request fields. The assignment does not define which fields may be edited or whether editing is allowed after a status change.
- **Authentication / allowed roles:** Required; Donor for own requests, Admin across users. Volunteers cannot edit request details.
- **Success payload (conceptual):** Updated request.
- **Possible errors:** Recommended `400`, `401`, `403`, `404`, `500`.
- **Open decision:** Field mutability by request status is not specified.

### Delete request

- **Purpose:** Delete a donor's own request after confirmation in the UI. Admins can manage requests across users.
- **Request parameters/body:** Request identifier; no request body is specified.
- **Authentication / allowed roles:** Required; Donor for own requests, Admin across users. Volunteers cannot delete requests.
- **Success payload (conceptual):** Deletion confirmation; exact response is not specified.
- **Possible errors:** Recommended `401`, `403`, `404`, `500`.
- **Open decision:** Whether deletion is permitted after a request leaves `pending` is not specified.

### Update request status

- **Purpose:** Apply an allowed status change.
- **Request parameters/body:** Request identifier and requested target status. Exact field name and method are not specified.
- **Authentication / allowed roles:** Required; Donor for own requests, Volunteer for status updates, Admin across all requests.
- **Confirmed donor transitions:** A Donor may change an own `inprogress` request to `done` or `canceled`. Hide Done/Cancel actions for other statuses.
- **Volunteer transitions:** Volunteers can update status, but allowed source/target transitions are not specified. Do not assume volunteers may set any status.
- **Admin transitions:** Admins can manage all users' requests, but the complete admin transition matrix is not specified.
- **Success payload (conceptual):** Updated status and timestamp. Donor identity is displayed only while status is `inprogress`.
- **Possible errors:** Recommended `400`, `401`, `403`, `404`; `409` for stale state only if that behavior is adopted.

## 7. Funding and payment module

Implemented provider: **SSLCommerz**. Local development uses Sandbox with `SSLCZ_IS_LIVE=false`. Currency is fixed to BDT. Amounts must be positive whole numbers. Initiation is not proof of payment; a final contribution record is created only after server-side provider verification. A development-only mock mode supports local UI and callback testing without a public callback URL; it never verifies a payment and never writes a contribution.

| Operation | Method | URL | Authentication | Allowed roles |
|---|---|---|---|---|
| Initiate contribution | `POST` | `/api/funding/initiate` | Required via Better Auth session | Donor, Volunteer, Admin |
| List verified contributions | `GET` | `/api/funding/history` | Required via Better Auth session | Donor, Volunteer, Admin |
| Funding summary | `GET` | `/api/funding/summary` | Required via Better Auth session | Donor, Volunteer, Admin |
| SSLCommerz success callback | `GET`, `POST` | `/api/funding/success` | Provider redirect; server validates with SSLCommerz | SSLCommerz |
| SSLCommerz fail callback | `GET`, `POST` | `/api/funding/fail` | Provider redirect; no record is created | SSLCommerz |
| SSLCommerz cancel callback | `GET`, `POST` | `/api/funding/cancel` | Provider redirect; no record is created | SSLCommerz |
| Local mock success | `GET`, `POST` | `/api/funding/mock/success` | Public only when `SSLCZ_MOCK_MODE=true` and `NODE_ENV=development` or `test` | Development only |
| Local mock failure | `GET`, `POST` | `/api/funding/mock/fail` | Public only when mock mode is enabled | Development only |
| Local mock cancellation | `GET`, `POST` | `/api/funding/mock/cancel` | Public only when mock mode is enabled | Development only |

No IPN endpoint is implemented. `GET` and `POST` are accepted on callback paths because SSLCommerz redirects and test requests may use either method.

### Initiate contribution

- **Purpose:** Create an SSLCommerz checkout session, or a local mock checkout when mock mode is enabled.
- **Request body:** `{ "amount": 1000 }`. The schema is strict; name, email, user ID, role, payment status, and transaction fields are rejected.
- **Identity:** Contributor identity is read from the authenticated Better Auth session. It is never accepted from the request body.
- **Transaction ID:** The server generates a unique `tran_id` containing compact contributor identity, a random nonce, and amount, signed with a server-side HMAC key. Real tokens use the store password as the key and begin `R1`; mock tokens use a development-only key and begin `M1`. The signed ID is returned to the client only as a correlation reference.
- **Success response:** `200 { "checkout": { "providerTransactionId": "R1...", "redirectUrl": "https://sandbox.sslcommerz.com/...", "mode": "sandbox" } }`
  - Mock mode returns `mode: "mock"` and a client-local `redirectUrl` carrying `payment=mock_checkout`, `tran_id`, and `amount`.
- **Errors:** `400` for validation errors, `401` when unauthenticated, and `500` with a generic message for provider/session/configuration failures. Missing credentials are reported by variable name only; values, provider details, and secrets are never returned.
- **Recording rule:** This endpoint performs no funding-record write.

### List verified contributions

- **Purpose:** Populate the recent-contributions table.
- **Request parameters/body:** None. No filters or pagination are implemented.
- **Scope:** The `funding` collection holds only final provider-verified contributions. Queries explicitly scope to `provider: "sslcommerz"`, newest first. Failed, canceled, unverified, and mock attempts are never stored.
- **Success response:**

```json
{
  "contributions": [
    {
      "id": "65f0...",
      "contributorName": "Ayesha Begum",
      "amount": "1000",
      "fundedAt": "2026-12-22T10:15:30.000Z"
    }
  ]
}
```

- `amount` is a string containing the whole BDT value stored as MongoDB `Decimal128`.
- `contributorName` is resolved from the authoritative Better Auth `user` collection.
- **Errors:** `401` when unauthenticated; `500` with a generic message on server failure.

### Funding summary

- **Purpose:** Provide the totals shown above the funding form.
- **Request parameters/body:** None.
- **Scope:** Only final verified SSLCommerz contribution records are included. `supporterCount` counts contribution records, not distinct users; distinct-user counting remains an open product decision.
- **Success response:** `200 { "summary": { "totalContributions": "12500", "supporterCount": 7 } }`
- **Errors:** `401` when unauthenticated; `500` with a generic message on server failure.

### Receive and verify provider callbacks

- **Success callback inputs:** `val_id` and `tran_id` are required. Extra provider fields are accepted and ignored. No callback field is treated as proof of payment.
- **Server verification:** The adapter calls SSLCommerz validation and transaction-validation APIs, requires `VALID` status from both, and checks that provider transaction ID, amount, currency, and the signed real transaction token match.
- **Success outcome:** Only after verification succeeds does the service insert the final contribution. Duplicate or retried callbacks are handled idempotently by the unique `(provider, providerTransactionId)` index; an existing record is returned instead of inserting a second one.
- **Mock exclusion:** The service rejects any verification result whose `mode` is `mock`. Mock callbacks do not call verification or the service and cannot create a real contribution.
- **Fail/cancel outcome:** The server redirects without verifying a payment and never creates a contribution record.
- **Response:** Real callbacks `302` redirect to the configured client URL with `payment=success|failed|canceled|invalid`; mock callbacks use `payment=mock-success|mock-failed|mock-canceled|invalid`. `tran_id` is included when available.
- **Errors:** Invalid, unverifiable, or failed payments are reported only as the generic redirect status. Details are not exposed.

### Local mock testing

1. Copy `server/.env.example` to `server/.env`. Set `SSLCZ_MOCK_MODE=true` and leave `SSLCZ_STORE_ID` / `SSLCZ_STORE_PASSWORD` blank. A public callback URL is not required.
2. Start the server and client, sign in, choose a whole BDT amount, and submit **Pay Now**.
3. The browser opens `/funding?payment=mock_checkout&tran_id=M1...&amount=...`. The page shows explicit **Local mock checkout** simulation buttons.
4. Simulate success, failure, or cancellation. Each result is labeled as a mock outcome, and history and summary remain unchanged because no record is written.
5. Set `SSLCZ_MOCK_MODE=false` (or use any `NODE_ENV` other than `development` or `test`) to disable mock checkout and callback routes; mock callbacks then redirect with `payment=invalid`.

### Real Sandbox readiness

Real checkout requires `SSLCZ_STORE_ID` and `SSLCZ_STORE_PASSWORD` in `server/.env`, `SSLCZ_IS_LIVE=false`, `SSLCZ_MOCK_MODE=false`, a publicly reachable `SSLCZ_CALLBACK_BASE_URL`, and `SSLCZ_CLIENT_URL`. The adapter uses the fixed Sandbox base URL and BDT currency. Completing a real payment and observing a verified callback is a manual step because it needs provider-hosted checkout and a public callback origin; mock mode must not be used as evidence that a real payment succeeded.

### Server configuration

Credentials are read only by the Express server and are never sent to the browser:

| Variable | Purpose |
|---|---|
| `SSLCZ_STORE_ID` | Store identifier sent to SSLCommerz. |
| `SSLCZ_STORE_PASSWORD` | Store password and HMAC key source; secret. |
| `SSLCZ_IS_LIVE` | `false` selects Sandbox; `true` selects live. Mock mode takes precedence in development. |
| `SSLCZ_MOCK_MODE` | Development-only mock checkout/simulation flag; ignored in production. |
| `SSLCZ_CALLBACK_BASE_URL` | Public server origin used to build real callback URLs. Not required for local mock testing. |
| `SSLCZ_CLIENT_URL` | Client origin used for post-payment redirects. Defaults to `http://localhost:3000`. |

### Dashboard funding totals

The Admin dashboard must show total users/donors, total funding, and total donation requests. The Volunteer dashboard must show total funding. `GET /api/funding/summary` now supplies total funding for authenticated callers; the remaining dashboard counts are still unspecified.

## 8. AI chatbot module

| Operation | Method | URL | Authentication | Allowed roles |
|---|---|---|---|---|
| Submit a chatbot question | Not specified | Not specified | Unresolved; public use is assumed in the feature list but not confirmed by the assignment | Guest availability must be confirmed; signed-in roles may use it if enabled |

- **Purpose:** Answer general questions about donor eligibility, preparation, the donation process, and aftercare.
- **Request body (conceptual):** A user question. Wire field names, maximum length, language support, and conversation context are not specified.
- **Success payload (conceptual):** An understandable general-information answer with a clear statement that the chatbot does not provide personal medical advice and a recommendation to consult a healthcare professional for personal guidance.
- **Safety and privacy:** Do not treat the chatbot as a medical decision-maker. Do not send unrelated profile, donor, or request data to an AI provider. Chat transcript persistence is not required by the current documents.
- **Possible errors:** Recommended `400`, `502`, `500`. Provider, timeout behavior, rate limits, and unavailable response are open decisions.

## 9. Validation and status transition summary

| Resource / operation | Required validation or rule |
|---|---|
| Registration | Email/password authentication through Better Auth; profile fields include name, avatar, blood group, district, and upazila. Exact mandatory-field validation is not fully specified. New account is active and has the default donor/user role. |
| Profile update | Email remains read-only. Validate blood group and district/upazila against approved choices. |
| Donor search | Validate blood group and location values. Do not return results until search submission. Partial-location rules and result fields remain unresolved. |
| Request creation | Active Donor only; requester identity comes from authentication; required recipient/location/hospital/address/blood-group/date/time/message fields; server sets `pending`. |
| Request claim | Donor confirms a `pending` request; set `inprogress` and associate the donor. Multi-donor and concurrency rules need confirmation. |
| Donor status change | Own request only; `inprogress` → `done` or `canceled`. |
| Volunteer status change | Volunteer can update status only; exact transition matrix is unresolved. |
| Admin request management | Admin can manage requests across users; exact status transition and post-status edit/delete rules remain unresolved. |
| Funding | SSLCommerz with `SSLCZ_IS_LIVE=false` for Sandbox; authenticated contributor from session; strict positive whole-number BDT amount; server-signed transaction ID; provider validation required before record creation; duplicate callbacks are idempotent; development-only mock mode never verifies or records a payment. Amount limits, fees, refunds, and distinct-user counting remain unresolved. |
| Chatbot | Keep answers general and include the medical-advice disclaimer. Input constraints and provider policies are not specified. |

## 10. Decisions required before route implementation

1. Define Express API base path, versioning, HTTP methods, URLs, and wire field names.
2. Confirm Better Auth route mounting, JWT issuance/verification integration, key/JWKS, issuer, audience, claims, expiry, and server-to-server/browser call path.
3. Decide the stored default role string (`donor` or `user`) and resolve whether Admin promotion is through the UI or database only.
4. Confirm donor-search result fields, contact visibility, partial-location behavior, and whether every search filter is mandatory.
5. Confirm request pagination/filter parameters, sort order, volunteer/admin status transitions, request edit/delete rules by status, and single- versus multi-donor claims.
6. SSLCommerz Sandbox configuration, fixed BDT currency, callback verification, idempotency, and production-disabled local mock mode are implemented in §7. Amount limits, fees, refund behavior, and whether supporter count means records or distinct users remain open.
7. Confirm whether chatbot access is public, and define the provider, request limits, response language, retention policy, and unavailable/error behavior.
8. Agree on a response envelope and exact error payload. The current documents require clear errors but do not define a wire format.

