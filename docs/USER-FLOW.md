# Blood Donation Platform — User Flows

This document describes the journeys in [PRD.md](./PRD.md) and [FEATURES.md](./FEATURES.md), based on Assignment-10_CAT_0002.pdf. It records only the requested product behavior. Where a transition or error response is not defined, it is marked as an assumption or an open decision rather than treated as a confirmed requirement.

## 1. Shared access rules

- **Guest** means a visitor who is not signed in; it is not a registered account role.
- A new account receives the donor/user role and `active` status by default.
- Private request details, dashboard pages, and funding pages require authentication. Private APIs require JWT verification and role-based authorization.
- A signed-in user must remain signed in after reloading a private route.
- Admins can manage all users' donation requests. Donors manage their own requests. Volunteers can view/filter all requests and update status only.
- An active user can create a donation request. A blocked user cannot.
- The assignment does not require email verification, password reset, or social sign-in.

## 2. Guest journeys

### 2.1 Open the public site

1. The guest opens `/`.
2. The guest can use the public navigation, view featured content, and access the contact form and contact number.
3. The guest chooses one of the primary actions:
   - **Join as a donor** → open registration.
   - **Search Donors** → open donor search.
   - **Donation requests** → browse pending requests.
   - **Ask AI** → ask a general blood-donation question.
4. **Outcome:** The public page and public actions are available without signing in.

### 2.2 Search for a donor

1. The guest opens donor search.
2. The guest selects a blood group (A+, A-, B+, B-, AB+, AB-, O+, or O-), district, and upazila, then submits the search.
3. **Decision — Was a search submitted?**
   - **No:** Show no donor results by default.
   - **Yes:** Show donor results matching the submitted search.
4. **Decision — Were any matching donors found?**
   - **Yes:** Show matching donors.
   - **No:** Show an empty/no-match outcome; exact wording is not specified.
5. **Error/limitation:** The assignment does not define whether every field is mandatory, how partial location selections are matched, which donor fields appear, or whether contact details are shown. Those details require a decision before implementation.

### 2.3 Browse donation requests and open details

1. The guest opens the public donation-request list.
2. The platform shows only requests with `pending` status, including recipient name, location, blood group, date, time, and a view action.
3. The guest selects **View**.
4. **Decision — Is the guest signed in?**
   - **No:** Redirect to sign-in. Request details remain private.
   - **Yes:** The authenticated user can access the private request-details page, subject to role authorization.
5. **Outcome:** The guest can discover pending requests but cannot view private details or confirm a donation while unauthenticated.
6. **Open decision:** The assignment does not state whether successful sign-in returns the user to the exact request they tried to open.

### 2.4 Register as a donor

1. The guest selects **Join as a donor** or opens registration from sign-in.
2. The guest enters email, name, avatar, blood group, district, upazila, password, and password confirmation. Blood group and location use the specified selectors; avatar upload uses ImageBB.
3. The guest submits the registration form.
4. **Decision — Are the required values acceptable?**
   - **Yes:** Create the account with donor/user role and `active` status.
   - **No:** Do not create the account; show the form error. Exact validation messages and rules are not specified.
5. **Outcome:** On successful registration, the user can sign in with email and password.
6. Email verification, password reset, and social login are not part of this assignment's required flow.

### 2.5 Sign in

1. The guest opens sign-in from the public navigation or after being redirected from a private page.
2. The guest enters registered email and password and submits.
3. **Decision — Are the credentials accepted?**
   - **Yes:** Establish the signed-in session and open the authorized experience.
   - **No:** Do not grant authenticated access; show an error and remain unauthenticated. Exact error copy is not specified.
4. **Decision — Was sign-in required by a private route?**
   - **Yes:** The user may access the private route after sign-in. Whether the originally requested route is restored is unspecified.
   - **No:** The user can continue to the public site or open the dashboard.

### 2.6 Ask the AI chatbot

1. The guest opens **Ask AI** and submits a question about donor eligibility, preparation, the donation process, or aftercare.
2. The chatbot provides relevant, easy-to-understand general information.
3. **Decision — Is the guest asking for personal medical advice?**
   - **Yes:** Clarify that the chatbot does not provide personal medical advice and advise the guest to consult a healthcare professional.
   - **No:** Keep the response within the chatbot's stated general blood-donation topics.
4. **Open decision:** The assignment does not define the response when the chatbot cannot answer or is unavailable, or whether the guest must sign in.

## 3. Donor journeys

### 3.1 Sign in and open the donor dashboard

1. The donor submits registered email and password on the sign-in page.
2. **Decision — Are the credentials accepted?**
   - **Yes:** Authenticate the donor and open the donor dashboard.
   - **No:** Keep the user unauthenticated and show a sign-in error.
3. The donor can open the account menu and choose **Dashboard** or **Logout**.
4. On private-route reload, preserve the signed-in session; do not send the donor to sign-in solely because of the reload.
5. Private API requests require a valid JWT and appropriate authorization.

### 3.2 Search for donors

1. The donor opens the public donor-search page (the search feature is also available to guests).
2. The donor selects blood group, district, and upazila, then submits.
3. Before submission, show no results. After submission, show matching results or an empty/no-match outcome.
4. **Open decision:** Search-field requirements, partial-location matching, result fields, and donor contact visibility are not defined.

### 3.3 Create a donation request

1. The donor opens `/dashboard/create-donation-request`.
2. The platform checks the donor's account status.
3. **Decision — Is the account active?**
   - **Yes:** Show the form. Requester name and email are prefilled and read-only.
   - **No (blocked):** Do not allow request creation. The exact error presentation is unspecified.
4. The active donor enters recipient name, recipient district and upazila, hospital name, full address, blood group, donation date and time, and request message.
5. The donor submits **Request**. Status is not editable on the form.
6. **Decision — Is the required request data acceptable?**
   - **Yes:** Create the request with `pending` status and show a success outcome.
   - **No:** Do not create the request and show an error; exact validation rules and messages are unspecified.
7. **Outcome:** The donor can see the new request in their dashboard and all-requests list.

### 3.4 Claim/respond to a donation request

1. The donor opens the public list or another available request entry point and selects a pending request.
2. **Decision — Is the donor signed in?**
   - **No:** Redirect to sign-in. After successful authentication, the donor may open the private details page; automatic return to the original request is unspecified.
   - **Yes:** Continue to the private request details.
3. The platform displays the information entered when the request was created.
4. The donor selects **Donate**. A confirmation modal opens with the donor's name and email read-only.
5. **Decision — Does the donor confirm?**
   - **Yes, and the request is still pending:** Change status from `pending` to `inprogress` and associate the donor with the request.
   - **No:** Close/cancel the confirmation without confirming a donation. The exact modal behavior is not specified.
6. **Error/open decision:** The assignment does not define the response if another donor or user changes the request before confirmation, nor whether multiple donors can claim one request. These rules must be confirmed.

### 3.5 Review, edit, or delete own requests

1. From the donor dashboard, view up to the three most recent requests in a table. If there are no requests, hide this table.
2. Each row shows recipient name, recipient district/upazila, donation date/time, blood group, status, donor information while `inprogress`, and view/edit/delete actions.
3. Select **View** to open request details, **Edit** to open the edit page, or **Delete** to begin deletion.
4. **Decision — Does the donor confirm deletion in the confirmation modal?**
   - **Yes:** Delete the request.
   - **No:** Keep the request.
5. **Decision — Does the donor save valid edits?**
   - **Yes:** Update the request and return to the request view/list.
   - **No:** Do not save and show an error; the exact validation behavior is unspecified.
6. Select **View my all requests** to open `/dashboard/my-donation-requests`.
7. On the all-requests page, filter by `pending`, `inprogress`, `done`, or `canceled`. Pagination may be used; if not, show all rows in one table.
8. **Open decision:** The assignment does not specify whether editing/deleting is allowed after a request is in progress, done, or canceled.

### 3.6 Update a request's status

1. The donor opens their own request from the dashboard or all-requests page.
2. **Decision — Is status `inprogress`?**
   - **Yes:** Show **Done** and **Cancel** actions.
   - **No (`pending`, `done`, or `canceled`):** Hide both actions.
3. The donor selects **Done** or **Cancel**.
4. **Outcome:** Update status to `done` or `canceled`; hide both actions afterward. Show donor name and email only while status is `inprogress`.
5. **Error/open decision:** Exact error handling for a failed or stale status update is unspecified. The complete status-transition authority across donors, volunteers, and admins also requires confirmation.

### 3.7 Manage profile

1. The signed-in donor opens `/dashboard/profile`.
2. The platform shows name, email, avatar, district, upazila, and blood group in a read-only form.
3. The donor selects **Edit**. Editable profile fields become available; email stays read-only.
4. The donor updates fields and selects **Save**.
5. **Decision — Does the update succeed?**
   - **Yes:** Save the updated profile and return the form to read-only mode with **Edit** available.
   - **No:** Keep the existing saved profile and show an error; exact error details are unspecified.

### 3.8 Give funding

1. The signed-in donor opens the private funding page.
2. The platform displays funding records in a table with contributor name, amount, and funding date.
3. The donor selects **Give fund** and continues through the configured payment provider (Stripe or SSLCommerz; one provider must be selected).
4. **Decision — Does the payment complete successfully?**
   - **Yes:** Record the contribution with contributor, amount, and date; show it in the funding list.
   - **No or unresolved:** The assignment does not specify the failed, abandoned, duplicate, or refunded payment flow or whether any record is created. Do not treat an unconfirmed payment as a successful funding record until that rule is decided.
5. **Open decision:** Currency, fees, contribution limits, and payment-result handling are unspecified.

## 4. Volunteer journeys

### 4.1 Sign in and open the volunteer dashboard

1. An administrator assigns the user the volunteer role; the exact role-granting path is unresolved.
2. The volunteer signs in with email and password.
3. **Decision — Are credentials accepted and the account authorized?**
   - **Yes:** Open the volunteer dashboard.
   - **No:** Do not grant volunteer access; show a sign-in/access error. Exact wording is unspecified.
4. The volunteer dashboard uses the same home-page structure as the admin dashboard. It includes total funding as a challenging assignment requirement.
5. Preserve the session on private-route reload. Private APIs require JWT verification and role authorization.

### 4.2 View and update all donation requests

1. The volunteer opens `/dashboard/all-blood-donation-request`.
2. The platform displays all donation requests and provides the same filtering functionality as the admin request page.
3. The volunteer selects a request and updates its status.
4. **Decision — Is the action a status update?**
   - **Yes:** Allow the volunteer's status-update action, subject to the status rules.
   - **No (for example, edit or delete):** Do not allow the action; volunteers have no other request-management privileges.
5. **Open decision:** The exact status values a volunteer may set and the permitted transitions are not specified.

### 4.3 Manage profile and give funding

1. Profile: follow the shared profile flow at `/dashboard/profile`; name, avatar, district, upazila, and blood group can be updated, while email remains read-only.
2. Funding: as a signed-in user, open the private funding page, review the contribution table, select **Give fund**, and continue through the selected provider.
3. **Outcome:** On successful payment, record contributor, amount, and date. Payment failure and refund behavior remain unresolved.
4. The assignment requires total funding on the volunteer dashboard but does not state whether volunteers may see individual funding records beyond the private funding page.

## 5. Admin journeys

### 5.1 Sign in and open the admin dashboard

1. An admin account is made available. The assignment says both to make an admin by editing the database and to provide an admin-promotion action in the user-management page; this conflict is unresolved.
2. The admin signs in with email and password.
3. **Decision — Are credentials accepted and the account authorized as admin?**
   - **Yes:** Open the admin dashboard.
   - **No:** Do not grant admin access; show a sign-in/access error. Exact wording is unspecified.
4. The dashboard shows a welcome section and cards for total users/donors, total funding, and total donation requests.
5. Preserve the session on private-route reload. Private APIs require JWT verification and role authorization.

### 5.2 Manage users

1. The admin opens `/dashboard/all-users`.
2. The platform displays a table with avatar, email, name, role, and status.
3. The admin filters the table by `active` or `blocked`. Pagination may be provided.
4. The admin selects an action for a user:
   - **Block:** If the user is active, change status to `blocked`.
   - **Unblock:** If the user is blocked, change status to `active`.
   - **Make volunteer:** Promote a donor to volunteer.
   - **Make admin:** Promote a donor or volunteer to admin, subject to the unresolved UI-versus-database conflict.
5. **Decision — Is the selected action allowed for the current role/status?**
   - **Yes:** Apply the relevant status or role change and show the updated user.
   - **No:** Do not apply a change. The assignment does not define error messages or additional restrictions.
6. **Outcome:** A blocked user cannot create a donation request. The assignment does not state whether blocking also prevents sign-in or affects an existing volunteer/admin role.

### 5.3 Manage all donation requests

1. The admin opens `/dashboard/all-blood-donation-request`.
2. The platform displays requests from all users with filtering and the request-management features available to donors for their own requests.
3. The admin views, edits, deletes, or updates a request as permitted by the donor request-management flow, but across all users' requests.
4. **Decision — Is deletion selected?**
   - **Yes:** Show a confirmation modal. Delete only after confirmation.
   - **No:** Continue with the selected permitted request action.
5. **Open decision:** The assignment does not define edit/delete restrictions based on request status or the full admin status-transition matrix.

### 5.4 Manage profile and funding

1. Profile: open `/dashboard/profile`; view name, email, avatar, district, upazila, and blood group. Edit and save permitted fields; email remains read-only.
2. Funding: open the private funding page, view contribution records, and use **Give fund** as a signed-in user through the selected payment provider.
3. **Outcome:** The admin dashboard shows total funding. A successful contribution is recorded with contributor, amount, and date.
4. **Open decision:** Payment-provider selection and failure/refund handling are not specified.

### 5.5 Content management

The assignment grants admins content-management access but does not define the content, page, or actions. No step-by-step content-editing flow can be specified without inventing requirements.

## 6. Shared error and unresolved-flow notes

- Registration and request/profile forms must not report success when required input or the save operation fails. Exact validation rules and user-facing error messages are not specified.
- A guest cannot use private request details or other private actions until authenticated.
- A blocked user cannot create a request. The assignment does not define whether a blocked user can sign in or use other features.
- Private routes and APIs must enforce authentication and authorization; a valid session must survive route reload.
- Payment failures, cancellations, refunds, and duplicate payment attempts require a product decision.
- Request claim concurrency, multi-donor claims, stale status updates, volunteer status transitions, and request edits/deletions after status changes require clarification.
- Search result fields, donor contact privacy, partial location matching, post-login return behavior, chatbot authentication/language/provider, and admin content-management workflows are unspecified.
- The PDF contains unrelated “Polling and Survey application” wording. It is not treated as part of these blood-donation journeys.
