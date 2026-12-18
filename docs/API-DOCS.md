# Blood Donation Platform — API Documentation

**Status:** Requirement-level API contract; routes are not finalized  
**Backend:** Express.js modular API  
**Sources:** [PRD.md](./PRD.md), [FEATURES.md](./FEATURES.md), [USER-FLOW.md](./USER-FLOW.md), [ARCHITECTURE.md](./ARCHITECTURE.md), [DATABASE.md](./DATABASE.md), and Assignment-10_CAT_0002.pdf

## 1. Scope and route status

The source documents require Express APIs for user/profile operations, donor search, donation requests, funding, and chatbot requests. They do **not** specify Express endpoint URLs, HTTP methods, API versioning, or a request/response envelope. The architecture also explicitly leaves exact endpoint paths as an implementation decision.

For the initial connectivity check only, `GET /api/health` is explicitly approved as an operational endpoint. It does not finalize any product-domain route. Other routes below remain **Not specified** and document required API operations and their logical inputs/outputs, not deployable URLs. Confirm the HTTP method, URL, wire field names, and response envelope before implementing those operations.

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

Use the application's final shared error envelope once it is agreed. Do not expose stack traces, database details, secrets, or unnecessary personal data.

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

User identity, profile, role, and account status use the single authoritative Better Auth user record described in [DATABASE.md](./DATABASE.md). The routes below are required logical operations; their methods and URLs are not specified.

| Operation | Method | URL | Authentication | Allowed roles |
|---|---|---|---|---|
| Read own profile | Not specified | Not specified | Required | Donor, Volunteer, Admin |
| Update own profile | Not specified | Not specified | Required | Donor, Volunteer, Admin |
| List users | Not specified | Not specified | Required | Admin |
| Change user status | Not specified | Not specified | Required | Admin |
| Promote donor to volunteer | Not specified | Not specified | Required | Admin |
| Promote donor/volunteer to admin | Not specified | Not specified | Required only if UI promotion is approved | Admin, subject to the unresolved promotion conflict |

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

- **Purpose:** Populate the Admin all-users table with avatar, email, name, role, and status.
- **Request parameters/body:** Optional filter by `active` or `blocked`. Pagination may be provided; parameter names and response metadata are not specified.
- **Authentication / allowed roles:** Required; Admin only.
- **Success payload (conceptual):** Matching user rows containing only the fields needed by the table.
- **Possible errors:** Recommended `400`, `401`, `403`, `500`.

### Change user status

- **Purpose:** Block an active user or unblock a blocked user.
- **Request parameters/body (conceptual):** Target user identity and desired action/status. The target identity must come from the resource being changed, not an untrusted body claim. Exact field names are not specified.
- **Business rules:** Admin only; transitions are `active` → `blocked` and `blocked` → `active`. A blocked user cannot create a donation request.
- **Success payload (conceptual):** Updated user role/status fields.
- **Possible errors:** Recommended `400`, `401`, `403`, `404`, `500`.

### Promote a user

- **Purpose:** Promote a donor to volunteer; the assignment also describes promoting a donor or volunteer to admin.
- **Request parameters/body:** Target user and requested role; wire fields are not specified.
- **Authentication / allowed roles:** Admin action. Donor-to-volunteer is required. Admin promotion conflicts with the instruction to create admins by editing the database.
- **Success payload (conceptual):** Updated role, without credentials or session data.
- **Possible errors:** Recommended `400`, `401`, `403`, `404`, `500`.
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

| Operation | Method | URL | Authentication | Allowed roles |
|---|---|---|---|---|
| List funding records | Not specified | Not specified | Required | Donor, Volunteer, Admin |
| Initiate contribution | Not specified | Not specified | Required | Donor, Volunteer, Admin |
| Receive/verify provider callback | Provider-defined; not specified | Not specified | Provider authentication/signature verification required; details depend on provider | Selected payment provider |

The funding page is private and is available to signed-in users. The assignment allows **Stripe or SSLCommerz**; one provider must be selected. Currency, amount limits, fees, payment-result states, refunds, and callback formats are not defined.

### List funding records

- **Purpose:** Show the funding table with contributor name, contribution amount, and funding date.
- **Request parameters/body:** No filters or pagination are specified.
- **Authentication / allowed roles:** Required; any signed-in role (Donor, Volunteer, Admin).
- **Success payload (conceptual):** Confirmed funding records. Contributor name may be resolved from the linked user record. Exact visibility distinctions for volunteers are unresolved.
- **Possible errors:** Recommended `401`, `403`, `500`.

### Initiate contribution

- **Purpose:** Start the payment flow for a signed-in contribution.
- **Request body (conceptual):** Contribution amount. Currency and other payment fields depend on the selected provider and unresolved product decisions.
- **Authentication / allowed roles:** Required; any signed-in role.
- **Success payload (conceptual):** Provider checkout or next-step information. Exact fields depend on the selected provider and are not specified.
- **Recording rule:** Initiation is not proof of payment. Create a funding record only after trusted server-side provider verification confirms success.
- **Possible errors:** Recommended `400`, `401`, `403`, `502`, `500`.

### Receive and verify provider callback

- **Purpose:** Verify a payment result and record a confirmed contribution.
- **Method / URL / request schema:** Provider-defined and not specified. Do not publish a callback route until Stripe or SSLCommerz is selected and its official integration contract is agreed.
- **Authentication:** Verify provider signatures or transaction status using the provider's approved mechanism; do not trust a browser redirect alone.
- **Success outcome:** Store contributor, amount, date, currency, selected provider, and provider transaction reference as required by the finalized schema. Process retries idempotently.
- **Possible errors:** Provider-specific failure handling is unresolved. A failed or unverified payment must not be reported or stored as successful funding.

### Dashboard funding totals

The Admin dashboard must show total users/donors, total funding, and total donation requests. The Volunteer dashboard must show total funding. The documents require these values but do not define a dashboard-summary endpoint, method, URL, payload, or whether the UI composes them from other operations. No separate route is specified here.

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
| Funding | Authenticated contributor; positive amount is a database-design recommendation. Record funding only after verified provider success. Currency/provider-specific validation remains unresolved. |
| Chatbot | Keep answers general and include the medical-advice disclaimer. Input constraints and provider policies are not specified. |

## 10. Decisions required before route implementation

1. Define Express API base path, versioning, HTTP methods, URLs, and wire field names.
2. Confirm Better Auth route mounting, JWT issuance/verification integration, key/JWKS, issuer, audience, claims, expiry, and server-to-server/browser call path.
3. Decide the stored default role string (`donor` or `user`) and resolve whether Admin promotion is through the UI or database only.
4. Confirm donor-search result fields, contact visibility, partial-location behavior, and whether every search filter is mandatory.
5. Confirm request pagination/filter parameters, sort order, volunteer/admin status transitions, request edit/delete rules by status, and single- versus multi-donor claims.
6. Select Stripe or SSLCommerz; define currency, payment initiation/confirmation, callback verification, amount limits, fees, idempotency, failure, cancellation, and refund behavior.
7. Confirm whether chatbot access is public, and define the provider, request limits, response language, retention policy, and unavailable/error behavior.
8. Agree on a response envelope and exact error payload. The current documents require clear errors but do not define a wire format.

