# Blood Donation Platform — Role-Based Access Control

**Status:** Requirements-based access policy  
**Sources:** [PRD.md](./PRD.md), [FEATURES.md](./FEATURES.md), [USER-FLOW.md](./USER-FLOW.md), [API-DOCS.md](./API-DOCS.md), and Assignment-10_CAT_0002.pdf

This document defines the access rules supported by the assignment and current product documents. Where a role, transition, or visibility rule is unclear, it is marked as unresolved rather than assumed.

## 1. Role descriptions

| Role | Description |
|---|---|
| **Guest** | An unauthenticated visitor. Guest is an access state, not a stored user role. Guests can use public pages and must sign in to access private request details or other private actions. |
| **Donor** | A registered user with the default donor/user role. Donors manage their own profile and requests, search donors, respond to pending requests, and use the signed-in funding flow. |
| **Volunteer** | A user promoted by an administrator. Volunteers can view and filter all donation requests and update request status, but cannot perform other request-management actions. |
| **Admin** | An administrator who can manage users, roles, and requests across users, and access the administrator dashboard. Admin promotion instructions conflict; see [Open decisions](#10-open-decisions). |

The assignment uses both “donor” and “user” for the default stored role. This document uses **Donor** for the user-facing role; the stored role value must be confirmed.

## 2. Permissions matrix

**Legend:** `Yes` = allowed; `Own` = only the signed-in user's records; `All` = across users; `Status only` = may update request status but not perform other request-management actions; `No` = not allowed by the stated requirements; `TBD` = requirements do not settle access.

| Capability | Guest | Donor | Volunteer | Admin |
|---|---|---|---|---|
| View public home and public pages | Yes | Yes | Yes | Yes |
| Search donors | Yes | Yes | Public page is available; API role scope is not explicitly confirmed | Public page is available; API role scope is not explicitly confirmed |
| Browse public pending requests | Yes | Yes | Yes | Yes |
| View private request details | No; sign-in required | Yes | Yes | Yes |
| Register and sign in | Yes | Already registered | Already registered | Already registered |
| View/update own profile (email read-only) | No | Own | Own | Own |
| Create donation request | No | Yes, if active | Not specified as a volunteer permission | Not specified as an admin permission |
| View own requests | No | Own | Not specified as a volunteer permission | Own records may be included in admin management; exact presentation is unspecified |
| Edit/delete own requests | No | Own; allowed request statuses are not fully specified | No | Admin can manage requests across users; exact status restrictions remain unresolved |
| Confirm/claim a pending request | No | Yes | Not specified | Not specified |
| Change an in-progress request to `done` or `canceled` | No | Own requests | Volunteer can update status, but permitted transitions are TBD | Admin can manage requests; full transition matrix is TBD |
| View/filter all requests | Public list only, pending records | Own requests | All | All |
| Update request status outside donor's own transition | No | No | Status only; allowed transitions are TBD | All-user request management; exact transitions are TBD |
| List and manage users | No | No | No | Yes |
| Block/unblock users | No | No | No | Yes |
| Promote donor to volunteer | No | No | No | Yes |
| Promote donor/volunteer to admin | No | No | No | Conflicting instruction; UI permission TBD |
| View private funding page and contribute | No | Yes, as a signed-in user | Yes, as a signed-in user | Yes, as a signed-in user |
| View individual funding records | No | Private funding table is specified | Whether volunteers see individual records is unresolved | Private funding table is specified |
| View dashboard | No | Donor dashboard | Volunteer dashboard | Admin dashboard |
| Use AI chatbot | Public availability is assumed by FEATURES.md; authentication is TBD | Shared feature; access policy TBD | Shared feature; access policy TBD | Shared feature; access policy TBD |

Public pages remain public for browsing. The exact role list accepted by the donor-search API for signed-in Volunteers and Admins has not been explicitly set; see [API-DOCS.md](./API-DOCS.md).

## 3. Public and private route access

Frontend route paths are included only where the product documents specify them. A page route is not an API endpoint.

### Public access

| Page or action | Access rule |
|---|---|
| Home page `/` | Public; available to Guest and signed-in users |
| Donor search | Public. Results are shown only after a search is submitted. The exact route is not specified. |
| Donation-request list | Public; must show only `pending` requests |
| Registration and sign-in pages | Available to Guest; exact paths are not specified |
| AI chatbot entry point | Public availability is assumed in the feature list but is not confirmed as an authentication rule |

### Private access

| Page or action | Access rule |
|---|---|
| Request details | Requires authentication. A Guest is sent to sign-in; the exact details-page route is not specified. |
| Dashboard home `/dashboard` | Requires authentication; show role-appropriate dashboard content |
| Profile `/dashboard/profile` | Requires authentication; available to Donor, Volunteer, and Admin |
| Create request `/dashboard/create-donation-request` | Requires authentication and an active account; Donor creation is the defined journey |
| Own requests `/dashboard/my-donation-requests` | Requires authentication; Donor sees their own requests |
| All requests `/dashboard/all-blood-donation-request` | Requires authentication; Volunteer can view/filter all and update status only; Admin can manage requests across users |
| All users `/dashboard/all-users` | Requires authentication; Admin only |
| Funding page | Requires authentication. The exact page route is not specified. |

A Guest requesting a private page must not receive private data. Whether sign-in redirects the user back to their original destination is unspecified.

## 4. API access permissions

The assignment requires JWT verification on private Express APIs and role-based authorization. [API-DOCS.md](./API-DOCS.md) records the required logical operations; exact Express methods and URLs are not defined by the source documents.

| API operation | Guest | Donor | Volunteer | Admin |
|---|---|---|---|---|
| Public home data / public pending-request list | Public | Public | Public | Public |
| Donor search | Public | Public | Public web access; API role allowance to confirm | Public web access; API role allowance to confirm |
| Private request details | Deny | Authenticated | Authenticated | Authenticated |
| Read/update own profile | Deny | Own profile | Own profile | Own profile |
| Create request | Deny | Active account only | Not specified | Not specified |
| List own requests | Deny | Own records | Not specified | Not specified |
| List all requests | Deny | No | All | All |
| Update request status | Deny | Own in-progress request → `done` or `canceled` | Status update only; transition rules TBD | All-user management; transition rules TBD |
| Edit/delete request details | Deny | Own requests; status restrictions TBD | Deny | Across users; status restrictions TBD |
| List users / change user status | Deny | Deny | Deny | Admin only |
| Change user role | Deny | Deny | Deny | Admin action for donor-to-volunteer; admin promotion is unresolved |
| Funding list / initiate contribution | Deny | Authenticated | Authenticated | Authenticated |
| Chatbot question | Authentication rule TBD | Authentication rule TBD | Authentication rule TBD | Authentication rule TBD |

Express must derive the caller identity from verified authentication. A client-supplied user ID, role, or status must not grant access to another user's data.

## 5. User management permissions

- **Guest:** Cannot access user administration.
- **Donor:** Cannot list, block, unblock, or promote users.
- **Volunteer:** Cannot list, block, unblock, or promote users.
- **Admin:** Can view the user table containing avatar, email, name, role, and status; filter by `active` or `blocked`; block active users; unblock blocked users; and promote donors to volunteers.
- **Admin promotion:** The assignment both directs creation of an admin by database edit and describes a “make admin” action. Do not treat UI-based admin promotion as settled until this conflict is resolved.
- **Pagination:** User-list pagination may be provided, but is optional.

Blocking changes status from `active` to `blocked`; unblocking changes it back to `active`. The assignment explicitly prohibits blocked users from creating donation requests. It does not specify whether blocked users may sign in or whether blocking removes their other permissions.

## 6. Donation-request permissions

### Donor

- Create a request only while the account is `active`. New requests start as `pending`; the caller cannot choose the initial status.
- View private request details only after authentication.
- View and filter only their own requests by `pending`, `inprogress`, `done`, or `canceled`.
- Edit and delete their own requests; whether these actions are allowed after status changes is not specified.
- Confirm a pending request as a donor. On confirmation, the request becomes `inprogress` and is associated with that donor.
- Change an own `inprogress` request to `done` or `canceled`. These actions are not available for other statuses.
- Donor name and email are shown on a request only while its status is `inprogress`.

### Volunteer

- View and filter requests across users.
- Update request status only; cannot use other request-management actions.
- The allowed volunteer status transitions are not specified. Do not assume volunteers may set any status.

### Admin

- View and manage requests across users, not only the Admin's own requests.
- The assignment describes the same request-management features available to donors, applied across users.
- The complete Admin status-transition matrix and status-based edit/delete restrictions remain unresolved.

### Guest

- Browse only the public list of `pending` requests.
- Cannot view private request details, claim a request, or perform request changes before authentication.

The assignment does not define whether multiple donors may claim one request or the conflict behavior when a request changes before a donor confirms it.

## 7. Funding permissions

- The funding page is private and intended for signed-in users. Donors, Volunteers, and Admins may view the funding page and use **Give fund** as signed-in users.
- The funding table shows contributor, amount, and date. The PRD describes all recorded contributions; the Features document leaves Volunteer visibility of individual records unresolved. Confirm this before restricting or exposing individual entries to Volunteers.
- Admin and Volunteer dashboards show total funding. The Admin dashboard also shows total users/donors and total donation requests.
- Guests cannot access the private funding page or initiate a contribution.
- The payment provider must be selected from Stripe or SSLCommerz. Provider, currency, failure/refund behavior, and payment-specific authorization details remain open.
- A funding record must not be treated as successful until the selected provider's payment result has been verified, as described in [API-DOCS.md](./API-DOCS.md).

## 8. Blocked-user restrictions

The only explicit blocked-user restriction in the assignment is:

> A blocked user cannot create a donation request.

Enforce this rule on the server for every request-creation attempt, even if the user remains signed in. Do not infer that blocking also prevents sign-in, profile access, donor search, funding, chatbot use, or access to existing requests; those effects are not specified. Admins can unblock a blocked user, restoring status to `active`.

## 9. Authentication and authorization enforcement

1. Better Auth handles email/password registration, sign-in, sign-out, and session persistence through the configured integration. Email verification, password reset, and social login are not required.
2. New accounts receive the default donor/user role and `active` status. The exact stored role string (`donor` or `user`) must be confirmed.
3. Guest is unauthenticated and is not stored as a user role.
4. Private routes and APIs require authentication. Private Express APIs additionally require JWT verification and role-based authorization.
5. Better Auth's JWT issuance and Express verification configuration are not finalized. Do not assume a Better Auth session cookie is itself a JWT.
6. Resolve current role, status, and resource ownership on the backend. Do not trust role, status, or owner IDs supplied by the frontend.
7. Check authorization for each requested action, including record ownership for donor updates and deletes.
8. Use the role matrix and explicit business rules to allow or deny an operation. Where the source documents leave a transition or access decision unresolved, do not silently broaden access.

### Frontend is not the security boundary

Hiding a button, link, table action, or dashboard section in the frontend does **not** secure the operation. Users can call APIs directly. Express must enforce authentication, role permissions, account status, and record ownership on every protected request. A forbidden action must remain forbidden even if a client manually constructs the request.

## 10. Open decisions

1. Confirm the stored default role value: `donor` or `user`.
2. Resolve whether Admin promotion is available through the Admin UI or only through database changes.
3. Define all Volunteer and Admin status transitions and request edit/delete rules by status.
4. Confirm whether a request can have one or multiple donors and how concurrent claims are handled.
5. Confirm donor-search API access for signed-in Volunteers/Admins, result fields, and donor contact visibility.
6. Confirm whether Volunteers can see individual funding records or only dashboard totals.
7. Confirm whether the chatbot requires authentication.
8. Define the consequences of blocking beyond the explicit request-creation restriction.
9. Define the scope of Admin content management before assigning content-specific permissions.
10. Finalize Better Auth/JWT interoperability and Express API routes before documenting deployable endpoint paths.

