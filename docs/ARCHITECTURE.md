# Blood Donation Platform — Architecture

**Status:** Proposed architecture  
**Requirements sources:** [PRD.md](./PRD.md), [FEATURES.md](./FEATURES.md), [USER-FLOW.md](./USER-FLOW.md), [UI-UX.md](./UI-UX.md), and Assignment-10_CAT_0002.pdf

This document translates the agreed product requirements into a beginner-friendly system design. The assignment names Next.js App Router, Express.js, MongoDB, Better Auth with a MongoDB adapter, JWT, role-based access, ImageBB, and either Stripe or SSLCommerz. Hosting providers, API routes, token-sharing details, and several payment/chatbot details are not specified. Items in this document marked **Proposed** are design recommendations, not confirmed product decisions.

## 1. Overall system architecture

Use Next.js for the web application and Express.js for domain APIs. Better Auth handles email/password identity and session management. MongoDB stores account/authentication data and application records. External providers are called only from trusted server-side code.

**Proposed communication pattern:** Use Next.js App Router server components and route handlers as a same-origin backend-for-frontend (BFF). The browser talks to the Next.js application; the BFF calls Express for domain operations. This keeps private API credentials and bearer tokens out of browser JavaScript and reduces browser-to-API CORS complexity. Express remains the authority for business rules, data access, and authorization.

```mermaid
flowchart LR
    Browser[Browser]
    Next[Next.js App Router<br/>Pages, layouts, route handlers / BFF]
    Auth[Better Auth<br/>Email/password and sessions]
    API[Express.js API<br/>Modules, validation, RBAC]
    DB[(MongoDB)]
    Img[ImageBB]
    Pay[Stripe or SSLCommerz<br/>Provider to be selected]
    AI[AI provider<br/>Provider to be selected]

    Browser -->|HTTPS: UI and same-origin actions| Next
    Next -->|Auth routes and server-side session checks| Auth
    Auth -->|MongoDB adapter| DB
    Next -->|Server-side JSON API calls| API
    API -->|Verified identity and role checks| DB
    API -->|Server-side avatar upload, if proxied| Img
    API -->|Create payment and verify callbacks| Pay
    Pay -->|Signed provider callback / webhook| API
    API -->|Server-side chatbot request| AI
```

The diagram shows logical responsibilities, not a decision to use one hosting provider, one MongoDB cluster, or one exact network topology.

## 2. Frontend architecture — Next.js App Router

### Responsibilities

- Render public pages, authentication pages, and role-aware dashboards.
- Use App Router layouts to keep public navigation and the dashboard sidebar consistent.
- Use server components for read-oriented pages where practical; use client components for interactive forms, filters, menus, dialogs, and charts.
- Keep business rules and database access in Express modules. Next.js may validate basic form input for usability, but Express must validate it again.
- Use route handlers as the proposed BFF for calls to Express. Keep the Express base URL and private credentials server-side.
- Use shared UI components and tokens from [UI-UX.md](./UI-UX.md).

### Suggested route organization

The following is an illustrative App Router organization, not a required exact directory structure:

```text
app/
  (public)/
    page                  Home
    search                Donor search
    donation-requests     Public pending requests
  (auth)/
    login
    register
  dashboard/
    layout                Role-aware dashboard shell
    page                  Role-specific dashboard home
    profile
    create-donation-request
    my-donation-requests
    all-blood-donation-request
    all-users
  api/
    auth/                 Better Auth handler (integration path TBD)
    ...                   BFF handlers for Express API calls
```

The request-details page is private. Its exact route is not set by the PRD; do not treat the example route structure above as a new route requirement.

### Route behavior

- Public home, donor search, and the pending-request list can be opened by a Guest.
- Request details, dashboards, and funding require authentication.
- A Guest who opens a private route is sent to sign-in. Whether the original destination is restored after sign-in remains an open product decision.
- Signed-in users must remain signed in when reloading a private route.
- Dashboard navigation and visible actions depend on role, but hiding a button is not authorization. Express must enforce permissions independently.

## 3. Backend architecture — Express.js modular structure

Keep the Express application organized by domain. A beginner-friendly module can separate route definitions, request validation, business services, and data access without introducing unnecessary framework layers.

```text
server/
  src/
    app.ts
    server.ts
    config/
    middleware/
      authenticate
      authorize
      validate
      error-handler
    modules/
      users/
        user.routes
        user.validation
        user.service
        user.repository
      donor-search/
      donation-requests/
      funding/
      chatbot/
      uploads/             ImageBB integration, if server-proxied
    shared/
      database/
      errors/
      logging/
```

Module names and file names are examples. The assignment requires a modular Express backend but does not mandate exact modules or file layout.

### Request handling order

1. Parse the request and attach a request identifier for diagnostics.
2. Validate input and normalize allowed values.
3. For private endpoints, verify the JWT and resolve the current user.
4. Check account status and role for the requested operation.
5. Call a domain service for business rules.
6. Use a repository/data-access function to read or write MongoDB.
7. Return a consistent JSON response or pass an error to centralized middleware.

Express owns request, donor-search, and funding business logic. It also exposes the chatbot integration boundary. Better Auth owns authentication/session concerns; avoid implementing a second, competing password/session system in Express.

## 4. MongoDB integration

### Data ownership

- **Authentication data:** Better Auth persists users, accounts, and sessions through its MongoDB adapter.
- **Application data:** Express owns donation-request and funding operations.
- **User profile, role, and status:** These must have one authoritative source. A proposed approach is to keep the application profile, role (`donor`/`user`, `volunteer`, `admin`), and account status (`active`/`blocked`) on the authenticated user record or a clearly linked profile record. The exact mapping to Better Auth's user schema must be confirmed before implementation.
- **Geographic options:** Use the Bangladesh district/upazila resource named in the assignment. Whether the data is bundled with the app or stored in MongoDB is not specified.

Do not let Better Auth and Express independently write different copies of the user's role or status. Role changes must become effective for authorization checks without relying on stale client-side state.

### Suggested application records

The following are logical record groups, not a finalized schema:

- **User/profile:** identity reference, name, email, avatar, blood group, district, upazila, role, and status.
- **Donation request:** requester identity, recipient and hospital/location details, requested blood group, date/time, message, status, and associated donor identity while in progress.
- **Funding:** contributor identity, amount, date, and provider transaction reference needed to reconcile a confirmed contribution.

Use schema validation for required fields and allowed enum values. Recommended indexes should match the read patterns—for example, donation-request status and location/blood-group search, and funding date. Exact index definitions and data-retention rules are implementation decisions.

## 5. Authentication and JWT flow

### Proposed flow

1. The Guest submits email and password through the Next.js authentication interface.
2. Better Auth verifies the credentials and persists the account/session using its MongoDB adapter.
3. The browser receives the Better Auth session using the configured secure session mechanism. Use secure, HTTP-only cookie settings in production.
4. For a private domain API call, the Next.js server/BFF verifies the session and obtains or forwards a JWT using the agreed Better Auth JWT integration.
5. The BFF sends the JWT to Express over HTTPS in a server-to-server request.
6. Express verifies the JWT signature and required claims (issuer, audience, expiry, and subject) using the configured trusted key/JWKS. It then resolves the current user's role and status from the authoritative user record, or from a separately approved revocation-aware design.
7. Express checks the operation against the role permissions and returns data to the BFF, which returns an appropriate response to the browser.
8. On a private-route reload, Next.js checks the session and renders the authorized page instead of redirecting a valid user to sign-in.

```mermaid
sequenceDiagram
    actor User
    participant Web as Next.js App Router / BFF
    participant Auth as Better Auth
    participant DB as MongoDB
    participant API as Express API

    User->>Web: Submit email and password
    Web->>Auth: Verify credentials
    Auth->>DB: Read user and persist session
    DB-->>Auth: Account/session result
    Auth-->>Web: Auth result and session
    Web-->>User: Set secure session and show authorized experience
    User->>Web: Request private dashboard action
    Web->>Auth: Validate session; obtain configured API JWT
    Web->>API: HTTPS request with bearer JWT
    API->>API: Verify JWT
    API->>DB: Resolve current user, role, and status; run authorized operation
    DB-->>API: Authorized result
    API-->>Web: JSON response
    Web-->>User: Render result
```

### Integration decision required

The assignment specifies Better Auth, its MongoDB adapter, and JWT verification in Express, but does not specify how Better Auth issues a JWT that Express can validate. Confirm the Better Auth JWT plugin/configuration, signing-key or JWKS arrangement, issuer/audience values, token lifetime, and claim mapping before implementation. Do not assume that a Better Auth session cookie is itself a JWT or pass an unverified token to Express.

Recommended security properties:

- Keep the browser session cookie HTTP-only, secure in production, and appropriately same-site.
- Validate JWT signature, issuer, audience, expiry, and subject; reject missing or malformed credentials.
- Use current role/status from the source of truth so admin role changes and account blocking are not authorized solely by stale browser state.
- Do not place signing keys or bearer tokens in `NEXT_PUBLIC_*` variables, URLs, logs, or client bundles.
- If direct browser-to-Express calls are chosen instead of the BFF, define secure token storage/transport, CSRF protections where relevant, and an explicit CORS allowlist.

## 6. Role-based access control

Enforce access in Express middleware and domain services. The frontend may show only allowed navigation and actions, but it is not the security boundary.

| Role | Server-side access summary |
|---|---|
| **Guest** | Public home, donor search, and pending-request list. No private request details, dashboard, or funding access without authentication. |
| **Donor** | Own profile and requests; create requests only while account status is `active`; respond to a pending request; update own in-progress request to `done` or `canceled`; use signed-in funding flow. |
| **Volunteer** | View/filter all requests and update status only; own profile and signed-in funding flow. Do not allow other request-management operations. |
| **Admin** | User/role management, all-user request management, profile, dashboard, and signed-in funding flow. Content management is mentioned but not sufficiently specified to define endpoints or screens. |

Important authorization rules:

- New accounts default to donor/user role and `active` status.
- Blocked users cannot create donation requests. Whether blocking prevents sign-in or other actions is not defined.
- Public request queries return only `pending` requests.
- Request details are private.
- Donors can manage only their own requests; admins can manage all users' requests.
- Volunteers can update status only. The exact volunteer status transitions are unresolved.
- Admin promotion is described as both a database edit and an admin UI action. Do not choose one without resolving the conflict.
- Validate ownership and role on every mutation using the authenticated identity, not a user ID supplied by the browser alone.

## 7. API communication and boundaries

### Recommended API path

```text
Browser → Next.js page or route handler (BFF) → Express JSON API → MongoDB
```

The browser should use same-origin Next.js routes for private actions under the proposed BFF design. The BFF forwards only validated data and server-side authentication context. Express returns JSON with explicit success/error status codes; the frontend maps those responses to the loading, empty, success, and error states in [UI-UX.md](./UI-UX.md).

For the initial local connectivity check only, the browser calls `GET /api/health` directly using `NEXT_PUBLIC_API_BASE_URL`; Express allows the configured development origin through `CORS_ALLOWED_ORIGINS`. This does not decide how private domain APIs will communicate in production. Never put credentials or tokens in `NEXT_PUBLIC_*` variables.

### Domain API areas

These are logical API areas, not finalized endpoint names:

- Authentication/session: Better Auth integration in Next.js.
- Users and profiles: profile reads/updates; admin user listing, status changes, and role changes.
- Donor search: blood-group and district/upazila criteria; return only approved result fields.
- Donation requests: public pending list, private details, create, own-request list/filter/update/delete, admin all-request management, and volunteer status updates.
- Funding: private funding list, payment initiation, provider callbacks/webhooks, and confirmed contribution records.
- Chatbot: accept a question and return general blood-donation information with the required medical disclaimer.
- Avatar upload: server-side ImageBB integration if the API key must be kept private.

Use request and response schemas shared or kept consistent between Next.js and Express. Validate all data again on the Express boundary. Keep API versioning and exact endpoint paths as implementation decisions; the assignment does not prescribe them.

### Request-state consistency

A request starts as `pending`. A confirmed donor response changes it to `inprogress`; the donor can then mark it `done` or `canceled`. The assignment does not specify concurrency behavior, multiple donor claims, or the complete admin/volunteer transition matrix. A conditional update that changes a request only if it is still pending is a recommended way to prevent conflicting claims, but the single-donor/concurrency rule must be confirmed before treating that behavior as final.

## 8. Payment integration

The assignment allows **Stripe or SSLCommerz**. Select one provider before implementation; do not assume both are required.

### Provider-neutral flow

1. A signed-in user selects Give fund on the private funding page.
2. The Next.js BFF forwards the authenticated request to the Express funding module.
3. Express validates the amount and creates a payment/checkout request with the selected provider using server-side credentials.
4. The user completes the provider's payment flow.
5. The provider sends a return/callback or webhook to the backend.
6. The backend verifies the provider response/signature and transaction status. Only a verified successful payment is recorded as funding.
7. The funding page and admin/volunteer dashboard read the confirmed funding record/total from the backend.

```mermaid
sequenceDiagram
    actor User
    participant Web as Next.js BFF
    participant API as Express Funding Module
    participant Pay as Selected Payment Provider
    participant DB as MongoDB

    User->>Web: Select Give fund
    Web->>API: Authenticated funding request
    API->>Pay: Create provider payment using server secret
    Pay-->>Web: Provider checkout/next step
    User->>Pay: Complete payment
    Pay->>API: Provider callback/webhook
    API->>Pay: Verify transaction with provider
    Pay-->>API: Verified payment status
    API->>DB: Record confirmed funding
    API-->>Web: Funding result
    Web-->>User: Show confirmed result
```

Do not trust a browser redirect alone as proof of payment. Keep provider secrets on the server, verify provider callbacks, and use idempotent processing so retries do not create duplicate funding records. Provider-specific callback formats and signatures must follow the selected provider's documentation.

Open payment decisions include provider, currency, fees, minimum/maximum contribution, cancellation/failure behavior, refunds, and the rule for handling duplicate or delayed callbacks.

## 9. AI chatbot integration

The chatbot should answer general questions about donor eligibility, preparation, the donation process, and aftercare in clear language. It must state that it does not provide personal medical advice and advise consultation with a healthcare professional for personal guidance.

**Proposed integration boundary:**

1. The web UI sends a question to the Next.js BFF.
2. The BFF calls the Express chatbot module.
3. Express applies input limits and sends the question to the selected AI provider using a server-side API key.
4. Express returns the answer and required disclaimer to the BFF.
5. The UI displays the answer and disclaimer.

Do not send account credentials, donor contact details, or unrelated profile/request data to the AI provider. Provider, model, grounding/content source, supported languages, data retention, rate limits, and unavailable/error behavior are not specified and require decisions. Keep any chatbot safety behavior consistent with the assignment; do not present it as a medical decision-maker.

## 10. Error handling and security

### Error handling

- Validate inputs at the API boundary and return a consistent, non-sensitive error shape.
- Use centralized Express error middleware. Distinguish invalid input, unauthenticated access, forbidden role, missing record, conflict, external-provider failure, and unexpected server failure.
- Do not return stack traces, MongoDB details, secrets, or provider credentials to users.
- Log a request ID and sanitized diagnostic context. Avoid logging passwords, JWTs, payment secrets, or unnecessary personal/medical details.
- Show explicit UI failure states. Never report request creation, profile updates, or payments as successful if the server operation failed.
- Treat provider callback failures and AI timeouts as external-service errors; do not convert them to success-shaped responses.

### Security controls

- Require HTTPS in production.
- Keep MongoDB credentials, Better Auth secrets, JWT signing/verification configuration, ImageBB credentials, payment keys, and AI provider keys in server-side environment configuration.
- Never expose secrets through `NEXT_PUBLIC_*`, client bundles, source control, or logs.
- Use least-privilege MongoDB credentials and restrict database network access to application services.
- Enforce JWT verification, account status checks, role checks, and resource ownership in Express.
- Return allowlisted donor-search fields and limit private donor details to the approved access policy.
- Configure CORS only if browser requests cross origins. With the proposed same-origin BFF, browser calls are same-origin; server-to-server calls still use authenticated HTTPS.
- Verify payment-provider signatures and transaction status before recording funds.
- Protect authentication cookies and any cookie-authenticated state-changing endpoints against CSRF as required by the chosen integration.
- Apply sensible request-size limits and rate limits to public search, authentication, payment initialization, and chatbot endpoints as operational safeguards. Exact thresholds are not defined.

## 11. Environment variables

The names below are suggested examples, not a final configuration contract. Store secrets only in the server environment or secret manager used by the deployment platform.

| Example variable | Purpose | Secret? |
|---|---|---|
| `MONGODB_URI` | MongoDB connection string | Yes |
| `MONGODB_DB_NAME` | Database name | No |
| `BETTER_AUTH_SECRET` | Better Auth session/signing secret | Yes |
| `BETTER_AUTH_URL` | Public base URL used by the Better Auth integration | No |
| `JWT_JWKS_URL` or `JWT_PUBLIC_KEY` | Trusted JWT verification configuration for Express; exact option depends on integration | Usually no for public key/JWKS URL |
| `JWT_ISSUER` / `JWT_AUDIENCE` | Expected JWT issuer and audience | No |
| `EXPRESS_API_BASE_URL` | Server-side Next.js-to-Express base URL | No |
| `NEXT_PUBLIC_API_BASE_URL` | Public API base URL for the local health-check request; not for credentials or private tokens | No |
| `CORS_ALLOWED_ORIGINS` | Allowed browser origins if direct cross-origin API calls are selected | No |
| `IMAGEBB_API_KEY` | ImageBB upload credential, if server-proxied | Yes |
| `PAYMENT_PROVIDER` | Selected provider identifier, once chosen | No |
| `STRIPE_SECRET_KEY` | Stripe server credential, if Stripe is selected | Yes |
| `SSLCOMMERZ_STORE_ID` / `SSLCOMMERZ_STORE_PASSWORD` | SSLCommerz credentials, if SSLCommerz is selected | Yes |
| `AI_PROVIDER_API_KEY` | AI provider server credential | Yes |
| `AI_PROVIDER_BASE_URL` / `AI_MODEL` | Selected AI service configuration | Depends on provider; usually not secret |

Only genuinely public, non-sensitive configuration belongs in `NEXT_PUBLIC_*` variables. Do not include real values in documentation. Frontend configuration keys and MongoDB credentials must be supplied through environment variables as required by the assignment.

## 12. Deployment architecture

Deploy the Next.js application and Express API as separate Node.js services, with a managed or otherwise securely operated MongoDB deployment. The hosting products and locations are not specified.

```mermaid
flowchart TB
    User[Guest or signed-in user]
    Edge[HTTPS entry point / host routing]
    Web[Next.js App Router<br/>UI, Better Auth, BFF]
    API[Express.js service<br/>Private domain API]
    DB[(MongoDB)]
    External[ImageBB, selected payment provider,<br/>selected AI provider]

    User --> Edge
    Edge --> Web
    Web -->|Private server-side calls| API
    Web -->|Auth adapter| DB
    API --> DB
    API --> External
    External -->|Payment callback/webhook| API
```

Deployment guidance:

- Keep the database private and allow connections only from required services.
- Provide separate environment configuration for development and production; never commit secrets.
- Configure the public application URL, Better Auth trusted origin, server-side API URL, and payment callback URLs consistently.
- With the BFF, route browser requests through Next.js to avoid unnecessary browser CORS configuration. If the browser calls Express directly, configure an explicit origin allowlist and matching authentication protections.
- Configure the host to serve Next.js App Router routes correctly and to route API traffic to Express without unintended 404s or 504s.
- Verify the live landing page and expected routes, direct route reloads, sign-in persistence on private-route reload, API connectivity, and payment/chatbot provider configuration before release.
- Use the deployment platform's secret manager or environment settings for production credentials. Do not publish admin passwords in this document or source control.

## 13. Assumptions and decisions required

1. **Auth-to-API JWT:** Confirm where Better Auth runs, which JWT integration issues tokens, how Express validates them, and how roles/status are resolved.
2. **BFF versus direct API:** This document proposes a Next.js BFF. Confirm whether it is preferred or whether the browser will call Express directly.
3. **User schema:** Confirm how Better Auth user records map to profile, role, and status data and ensure there is one source of truth.
4. **Role naming and bootstrap:** The assignment uses “donor” and “user” inconsistently and conflicts on UI versus database admin promotion.
5. **Status authorization:** Confirm volunteer/admin request status transitions and concurrency/multiple-donor claim behavior.
6. **Payment provider:** Select Stripe or SSLCommerz; then confirm currency, callback flow, failure handling, refunds, and duplicate processing rules.
7. **AI provider:** Select a provider and confirm supported languages, data handling, grounding, and unavailable behavior.
8. **Image upload:** The assignment requires ImageBB. Confirm whether uploads are proxied through Express or another trusted server-side path.
9. **Location data:** Confirm how the Bangladesh district/upazila resource is loaded and updated.
10. **Deployment host and operational targets:** Choose hosting and define availability, performance, backup, monitoring, and scaling targets; the assignment does not set these.
11. **Content management:** Admin content-management access is stated, but its domain and APIs are undefined.

