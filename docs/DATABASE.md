# Blood Donation Platform — Database Design

**Status:** Proposed schema  
**Database:** MongoDB  
**Requirements sources:** [PRD.md](./PRD.md), [FEATURES.md](./FEATURES.md), [ARCHITECTURE.md](./ARCHITECTURE.md), and Assignment-10_CAT_0002.pdf

This document defines the minimum proposed data model for the assignment. Better Auth owns authentication records; the application owns donation requests and confirmed funding records. Fields or behaviors not specified by the assignment are identified as assumptions or open decisions.

## 1. Design principles

- Keep identity, profile, role, and account status in one authoritative user record. Do not maintain a second application profile collection with duplicate user data.
- Let Better Auth create and manage its authentication models. Do not write passwords, sessions, or provider credentials directly from application code.
- Use MongoDB `ObjectId` identifiers for application-owned documents. References to Better Auth users must use the exact identifier type and value exposed by the configured MongoDB adapter.
- Store only the data needed for the specified user journeys. Do not add payment-attempt, chatbot-transcript, or contact-message collections until their requirements are confirmed.
- Validate all writes in the Express API, including allowed enum values, required fields, ownership, account status, and role permissions.

## 2. Collection overview

| Collection / model | Owner | Purpose |
|---|---|---|
| Better Auth `user` | Better Auth, with approved application fields | Identity and the user's profile, role, and account status |
| Better Auth `account` | Better Auth | Login-provider data, including the password credential managed by Better Auth |
| Better Auth `session` | Better Auth | Authenticated sessions |
| Better Auth `verification` | Better Auth, if used by the configured auth flows | Short-lived verification records; this is not a requirement for user email verification |
| `donationRequests` | Application / Express | Donation requests and their current status and donor association |
| `funding` | Application / Express | Confirmed contributions and payment-provider references |

The Better Auth names above refer to its logical models and typical defaults. The installed Better Auth version and MongoDB adapter configuration determine physical collection names, identifier mapping, and exact schema. Confirm the generated adapter schema before implementation; do not create competing custom versions of these collections.

## 3. Better Auth-managed data

Better Auth manages the following models. The fields below describe the standard logical schema; plugin configuration and Better Auth version may add or change fields. Better Auth's logical `id` may be mapped to MongoDB `_id` by the adapter.

### 3.1 `user` model and application profile fields

| Field | BSON / logical type | Required? | Ownership and rules |
|---|---|---:|---|
| `id` | String (logical ID) | Yes | Better Auth primary identifier; physical MongoDB mapping is adapter-managed |
| `name` | String | Yes | User's name |
| `email` | String | Yes | Unique sign-in email; not editable through profile management |
| `emailVerified` | Boolean | Yes | Better Auth field; an email-verification product flow is not required |
| `image` | String or null | No | Avatar URL; use the ImageBB URL, not image bytes |
| `createdAt` | Date | Yes | Better Auth-managed creation time |
| `updatedAt` | Date | Yes | Better Auth-managed update time |
| `role` | String | Yes | Application extension; proposed values: `donor`, `volunteer`, `admin`. New accounts default to the confirmed donor/user value |
| `status` | String | Yes | Application extension; `active` or `blocked`. New accounts default to `active` |
| `bloodGroup` | String | Open | Profile field; allowed values are `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-` |
| `district` | String | Open | Profile field; store the canonical value or code from the assignment's Bangladesh geography resource |
| `upazila` | String | Open | Profile field; store the canonical value or code associated with the selected district |

The assignment lists name, email, avatar, blood group, district, and upazila as registration/profile fields but does not clearly state which may be left blank. The profile fields are therefore marked open pending confirmation of requiredness. Email remains read-only in the profile UI. Guest is an unauthenticated access state, not a stored user role.

The `role` and `status` fields are application-owned extensions on the authoritative user record. Express must check their current values when authorizing requests. Do not rely only on stale role claims in a long-lived client token.

### 3.2 `account` model

| Field | BSON / logical type | Required? | Notes |
|---|---|---:|---|
| `id` | String | Yes | Better Auth account-record identifier |
| `userId` | String / adapter-native user ID | Yes | Reference to the Better Auth user |
| `accountId` | String | Yes | Provider account identifier |
| `providerId` | String | Yes | Authentication provider identifier |
| `password` | String | Optional | Better Auth-managed password hash when using email/password; never store or return a raw password |
| `accessToken` | String | Optional | Provider-managed credential, if applicable |
| `refreshToken` | String | Optional | Provider-managed credential, if applicable |
| `idToken` | String | Optional | Provider-managed credential, if applicable |
| `accessTokenExpiresAt` | Date | Optional | Provider token expiry |
| `refreshTokenExpiresAt` | Date | Optional | Provider token expiry |
| `scope` | String | Optional | Provider permissions, if applicable |
| `createdAt` | Date | Yes | Better Auth-managed |
| `updatedAt` | Date | Yes | Better Auth-managed |

Email/password is the required sign-in method. Social login is not required by the assignment, so provider-token fields may be absent.

### 3.3 `session` model

| Field | BSON / logical type | Required? | Notes |
|---|---|---:|---|
| `id` | String | Yes | Better Auth session-record identifier |
| `userId` | String / adapter-native user ID | Yes | Reference to the Better Auth user |
| `token` | String | Yes | Sensitive session token; never expose or log |
| `expiresAt` | Date | Yes | Session expiry |
| `ipAddress` | String | Optional | Include only if enabled and needed |
| `userAgent` | String | Optional | Include only if enabled and needed |
| `createdAt` | Date | Yes | Better Auth-managed |
| `updatedAt` | Date | Yes | Better Auth-managed |

Session creation, renewal, expiry, and deletion belong to Better Auth. Production session cookies should use secure, HTTP-only settings as described in [ARCHITECTURE.md](./ARCHITECTURE.md).

### 3.4 `verification` model

| Field | BSON / logical type | Required? | Notes |
|---|---|---:|---|
| `id` | String | Yes | Better Auth record identifier |
| `identifier` | String | Yes | Verification target or key |
| `value` | String | Yes | Sensitive verification value; never expose or log |
| `expiresAt` | Date | Yes | Expiry |
| `createdAt` | Date | Adapter/configuration dependent | Better Auth-managed |
| `updatedAt` | Date | Adapter/configuration dependent | Better Auth-managed |

The assignment does not require user email verification. Keep this model only as required by Better Auth configuration or another explicitly approved auth flow; do not add a custom verification feature.

## 4. Application-owned collections

### 4.1 `donationRequests`

One document represents one request for blood. Requester identity is stored as a reference and name/email snapshots so the request retains the contact details supplied at creation. The donor is referenced by user ID; display donor name and email from the user's profile only while the request is `inprogress`.

| Field | BSON type | Required? | Validation / meaning |
|---|---|---:|---|
| `_id` | ObjectId | Yes | Primary identifier |
| `requesterUserId` | Same BSON type as Better Auth user ID | Yes | Reference to the user who created the request |
| `requesterName` | String | Yes | Read-only value populated from the signed-in user's profile |
| `requesterEmail` | String | Yes | Read-only value populated from the signed-in user's profile |
| `recipientName` | String | Yes | Person who needs blood |
| `recipientDistrict` | String | Yes | Canonical district value or code |
| `recipientUpazila` | String | Yes | Canonical upazila value or code associated with the district |
| `hospitalName` | String | Yes | Requested hospital |
| `fullAddress` | String | Yes | Recipient/donation location details |
| `bloodGroup` | String | Yes | One of the eight supported blood groups |
| `donationDate` | String | Yes | Calendar date in `YYYY-MM-DD` form |
| `donationTime` | String | Yes | Local time in `HH:mm` form |
| `message` | String | Yes | Detailed request message |
| `status` | String | Yes | `pending`, `inprogress`, `done`, or `canceled`; new requests are always `pending` |
| `donorUserId` | Same BSON type as Better Auth user ID, or absent | Conditional | Set when a donor confirms a pending request; required while status is `inprogress` |
| `createdAt` | Date | Yes | Server-generated creation time |
| `updatedAt` | Date | Yes | Server-generated last-update time |

Store `donationDate` and `donationTime` separately to preserve the form's local date and time without an unconfirmed timezone conversion. Bangladesh local time is a working assumption; confirm the timezone rule before implementation.

### 4.2 `funding`

One document represents a contribution confirmed by the selected payment provider. Do not create a funding record for a payment that has not been verified as successful.

| Field | BSON type | Required? | Validation / meaning |
|---|---|---:|---|
| `_id` | ObjectId | Yes | Primary identifier |
| `contributorUserId` | Same BSON type as Better Auth user ID | Yes | Reference to the signed-in contributor |
| `amount` | Decimal128 | Yes | Positive contribution amount; exact minimum/maximum is not specified |
| `currency` | String | Yes before launch | ISO 4217 currency code; the assignment does not select a currency |
| `provider` | String | Yes before launch | `stripe` or `sslcommerz`; select one provider for the implementation |
| `providerTransactionId` | String | Recommended; required if supplied by provider | Provider reference for reconciliation and duplicate prevention |
| `fundedAt` | Date | Yes | Time the payment provider confirms success |
| `createdAt` | Date | Yes | Server-generated record creation time |

The funding list's contributor name should be resolved from `contributorUserId`; do not store another copy unless a historical name snapshot is later required. The amount's currency, provider, failure/refund lifecycle, and transaction-reference rules remain open decisions.

## 5. Identifiers and relationships

| Relationship | Cardinality | Rule |
|---|---|---|
| User → donation requests created | One-to-many | `donationRequests.requesterUserId` references the Better Auth user |
| User → donation requests claimed | One-to-many over time | `donationRequests.donorUserId` references the associated donor; only one active donor per request is assumed |
| User → funding records | One-to-many | `funding.contributorUserId` references the contributing user |
| Auth account → user | Many-to-one | Better Auth `account.userId` references Better Auth `user` |
| Auth session → user | Many-to-one | Better Auth `session.userId` references Better Auth `user` |

Application references are not MongoDB-enforced foreign keys. Validate referenced users in Express and use the exact identifier type exposed by the Better Auth adapter. The examples below use string user IDs for readability; the deployed adapter may use a different physical MongoDB representation.

## 6. Indexing strategy

Create indexes based on the actual query patterns and verify them against production-like data. Better Auth should create or document its own required indexes; do not add conflicting indexes to its collections.

| Collection | Recommended index | Purpose |
|---|---|---|
| Better Auth `user` | Unique `email` (Better Auth-managed) | Prevent duplicate sign-in emails |
| Better Auth `user` | `{ role: 1, status: 1, bloodGroup: 1, district: 1, upazila: 1 }` | Support filtered donor search, if these fields are stored on this model |
| Better Auth `account` | Unique `{ providerId: 1, accountId: 1 }` (confirm adapter requirements) | Prevent duplicate provider accounts |
| Better Auth `session` | Unique `token` (Better Auth-managed) | Session lookup |
| Better Auth `session` / `verification` | Expiry/TTL index only if supported by Better Auth configuration | Clean up expired records; confirm adapter behavior before adding |
| `donationRequests` | `{ status: 1, donationDate: 1 }` | Public pending-request list and date ordering |
| `donationRequests` | `{ requesterUserId: 1, createdAt: -1 }` | Donor's recent and all-request lists |
| `donationRequests` | `{ bloodGroup: 1, recipientDistrict: 1, recipientUpazila: 1, status: 1 }` | Request filtering by blood group and location |
| `donationRequests` | `{ donorUserId: 1, status: 1 }` | Requests associated with a donor |
| `funding` | `{ fundedAt: -1 }` | Funding list and totals by date |
| `funding` | `{ contributorUserId: 1, fundedAt: -1 }` | A user's contributions, if needed |
| `funding` | Unique `{ provider: 1, providerTransactionId: 1 }` when the reference exists | Prevent duplicate provider-confirmed records; use a partial index for absent references |

The request list and donor search indexes are recommendations, not assignment-mandated index definitions. Tune compound index order to the final filters, sorting, and query plans.

## 7. Validation and business rules

### User and profile

- Enforce unique email through Better Auth and keep email read-only in profile updates.
- Validate `bloodGroup` against exactly `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, and `O-`.
- Validate district/upazila values against the canonical Bangladesh geography options; do not accept arbitrary location values when selectors are required.
- Set new accounts to the confirmed donor/user role and `active` status. Guest is never persisted as a user role.
- Permit only authorized admins to change roles and active/blocked status. The method of admin promotion remains unresolved.
- Blocked users cannot create donation requests. Other blocked-account permissions are not specified.

### Donation requests

- Derive requester ID, name, and email from the authenticated user; do not trust requester identity submitted by the browser.
- Only an active user may create a request. The server sets the initial status to `pending`; clients cannot choose it during creation.
- Validate required request fields, supported blood group, canonical location, and the date/time formats defined above.
- Public request queries return only `pending` requests. Request details are private and require authentication.
- A confirmed response may change a request from `pending` to `inprogress` and associate the donor. Use a conditional update so a stale request cannot silently overwrite a newer status.
- Donors can manage only their own requests. Admins can manage requests across users. Volunteers may view/filter requests and update status only.
- Donors may change an `inprogress` request to `done` or `canceled`. The full volunteer/admin transition matrix and edit/delete rules by status are open decisions.
- Show donor name/email only while the request is `inprogress`. Whether to retain or clear the donor reference after a terminal status needs confirmation.
- Whether a request can have only one donor is an assumption based on the singular donor association in the requirements; confirm before implementation.

### Funding

- Accept contributions only from authenticated users through the selected provider.
- Validate `amount` as positive and represent it with Decimal128 to avoid floating-point rounding.
- Persist a funding record only after verifying the provider's successful payment result, using a trusted server-side callback/webhook or provider verification flow.
- Store no card number, security code, bank credentials, or raw payment credentials.
- Use the provider transaction reference for idempotency where available. Currency, amount limits, fees, refunds, and failed/abandoned payment handling require product decisions.

## 8. Example documents

The examples are illustrative, not final production values. MongoDB Extended JSON is used for ObjectId, Date, and Decimal128. The user ID is shown as a string; use the configured Better Auth adapter's actual ID type in stored references.

### Better Auth `user` model with application profile fields

```json
{
  "id": "auth-user-id-from-adapter",
  "name": "Ayesha Rahman",
  "email": "ayesha@example.com",
  "emailVerified": false,
  "image": "https://imagebb.example/avatar/ayesha.jpg",
  "createdAt": { "$date": "2025-03-01T10:00:00Z" },
  "updatedAt": { "$date": "2025-03-01T10:00:00Z" },
  "role": "donor",
  "status": "active",
  "bloodGroup": "A+",
  "district": "DHAKA_DISTRICT_CODE",
  "upazila": "DHAKA_UPAZILA_CODE"
}
```

`id` is the logical Better Auth identifier. The adapter may store it under another physical MongoDB field. The `donor` role is illustrative because the assignment conflicts between `donor` and `user` as the default stored role.

### `donationRequests`

```json
{
  "_id": { "$oid": "67c2d1f6b3f6d2a4c7e11001" },
  "requesterUserId": "auth-user-id-from-adapter",
  "requesterName": "Ayesha Rahman",
  "requesterEmail": "ayesha@example.com",
  "recipientName": "Karim Rahman",
  "recipientDistrict": "DHAKA_DISTRICT_CODE",
  "recipientUpazila": "DHAKA_UPAZILA_CODE",
  "hospitalName": "Example Medical College Hospital",
  "fullAddress": "Example Road, Dhaka",
  "bloodGroup": "A+",
  "donationDate": "2025-03-15",
  "donationTime": "09:30",
  "message": "Blood is needed for a scheduled procedure.",
  "status": "pending",
  "createdAt": { "$date": "2025-03-01T10:15:00Z" },
  "updatedAt": { "$date": "2025-03-01T10:15:00Z" }
}
```

For an `inprogress` request, add `donorUserId` with the associated user's ID. Donor name and email are resolved from that user's profile for the in-progress view.

### `funding`

```json
{
  "_id": { "$oid": "67c2d1f6b3f6d2a4c7e11002" },
  "contributorUserId": "auth-user-id-from-adapter",
  "amount": { "$numberDecimal": "250.00" },
  "currency": "BDT",
  "provider": "sslcommerz",
  "providerTransactionId": "provider-confirmed-reference",
  "fundedAt": { "$date": "2025-03-01T11:00:00Z" },
  "createdAt": { "$date": "2025-03-01T11:00:02Z" }
}
```

`BDT` and the provider in this example are illustrative only; neither currency nor provider has been selected by the requirements.

## 9. Privacy and security

- Apply least-privilege database credentials. Better Auth should manage auth collections; the Express application should use only the access needed for its domain records and approved user lookups.
- Keep MongoDB credentials and payment-provider secrets in server-side environment variables. Never expose them in browser bundles, documentation, logs, or API responses.
- Use TLS for database/network connections where supported and the hosting provider's encryption-at-rest controls.
- Never return password hashes, session tokens, verification values, or payment credentials from APIs. Avoid logging authentication secrets or full sensitive request bodies.
- Protect name, email, avatar URL, blood group, location, donation request, and funding data as personal information. Restrict reads and writes by role and ownership.
- Do not expose donor contact details in public search unless a product decision explicitly permits it. The PRD leaves donor-result fields and contact visibility unresolved.
- Restrict private request details to authenticated users. Follow the PRD rule to show associated donor identity only while a request is `inprogress`.
- Minimize duplicate personal data. Requester name/email are retained as request-time snapshots; funding contributor names are resolved from the user profile. Confirm retention and deletion behavior before implementation.
- Do not send profile, donor, or request data to an AI provider unless an approved chatbot data policy permits it. Chatbot transcript persistence is not required by current documents.
- Define backups, retention, deletion, and data-subject handling before production. The assignment does not specify these policies.

## 10. Assumptions and open decisions

1. **User role value:** Registration is described as creating a `donor` or `user`; confirm the persisted role string. This schema uses `donor` illustratively.
2. **Better Auth schema:** Confirm the installed version, MongoDB adapter's physical collection names, ID mapping, default indexes, and any plugin-generated models.
3. **Profile requiredness:** The assignment lists profile/registration fields but does not clearly define which may be blank. Confirm required fields and whether incomplete profiles can appear in donor search.
4. **Location identifiers:** Confirm whether district/upazila are stored as names or stable codes and how the assignment's geography resource is updated.
5. **Date/time and timezone:** Confirm whether donation date/time represent Bangladesh local time and whether a timezone identifier must be stored.
6. **Donor association:** Confirm whether only one donor can claim a request and whether the donor reference is retained after `done` or `canceled`.
7. **Request transitions:** Confirm volunteer/admin status transitions and whether editing/deleting is allowed after a request leaves `pending`.
8. **Payment:** Select Stripe or SSLCommerz; confirm currency, payment confirmation mechanism, provider-reference requirements, amount limits, fees, refunds, and failed/duplicate-payment behavior.
9. **Contact form and chatbot data:** The documents do not require persisted contact messages or chatbot transcripts. Confirm if retention is needed before adding collections.
10. **Data lifecycle:** Define user deletion, request retention, funding-record retention, backup retention, and any legal or compliance requirements.
11. **Admin role grant:** Resolve the conflict between database-level admin creation and admin-UI promotion before defining role-change audit requirements.
