# Blood Donation Platform — Feature List

This feature list follows the assignment and [PRD.md](./PRD.md). Priorities are proposed for planning because the assignment does not assign priority levels:

- **High** — a core, explicitly required assignment feature.
- **Medium** — a challenging or conditional requirement.
- **Low** — an explicitly optional assignment item or a feature whose scope must be clarified.

## Shared experience

| Feature name | Short description | User role | Priority |
|---|---|---|---|
| Responsive, consistent interface | Support mobile, tablet, and desktop with a consistent color theme, readable text, balanced spacing, aligned layouts, consistent headings and buttons, uniform image sizing, equal-sized cards where appropriate, and the current X logo. | Guest, Donor, Volunteer, Admin | High |
| Dashboard layout and data visualization | Give authenticated dashboards a responsive, full-width layout with a sidebar rather than a top navbar, a user-profile section, and charts/graphs for quick data visualization. Exact chart metrics are not defined except for the optional admin request trends. | Donor, Volunteer, Admin | High |

## Guest

| Feature name | Short description | User role | Priority |
|---|---|---|---|
| Public home page and navigation | View the public landing page, logo and navigation, donor-registration and donor-search calls to action, featured content, contact form and number, and useful footer links. The RoktoSetu reference may guide the visual design; extra reference-site sections remain subject to scope confirmation. | Guest | High |
| Donor search | Search donors by blood group, district, and upazila. Blood groups are A+, A-, B+, B-, AB+, AB-, O+, and O-. Results are empty until a search is submitted. The same public search is available to signed-in donors. | Guest, Donor | High |
| Pending donation-request list | Browse requests with `pending` status. Each item shows recipient name, location, blood group, date, time, and a view action. | Guest | High |
| Private request-details sign-in gate | A guest selecting a request's view action is redirected to sign-in because the details page is private. | Guest | High |
| Registration and sign-in entry points | Open the registration or sign-in page from the public experience. New accounts are created as donors; email verification, password reset, and social login are not required by the assignment. | Guest | High |
| AI blood-donation chatbot | Ask general questions about donor eligibility, preparation, the donation process, and aftercare. Responses must be easy to understand and advise users to consult a healthcare professional for personal medical advice. Public availability is assumed; the assignment does not specify whether sign-in is required. | Guest; shared chatbot for Donor, Volunteer, and Admin | High |
| Search-results PDF download | Optionally download donor-search results as a PDF. | Guest | Low |
| UI animation | Optionally add website animation using Framer Motion or AOS. | Guest-facing site | Low |

## Donor

| Feature name | Short description | User role | Priority |
|---|---|---|---|
| Registration and account authentication | Register with email, name, avatar, blood group, district, upazila, password, and password confirmation. Upload the avatar using ImageBB. Sign in with email and password, navigate between registration and sign-in, and sign out. New accounts have donor/user role and `active` status. | Donor | High |
| Private-route and API access | Keep signed-in users signed in when a private route is reloaded. Private APIs require JWT verification and role-based authorization. | Donor | High |
| Profile management | View and update name, avatar, district, upazila, and blood group at `/dashboard/profile`. The form starts read-only; Edit enables changes and Save returns it to read-only mode. Email is never editable. | Donor | High |
| Donation-request creation | Create a request at `/dashboard/create-donation-request` with requester name and email prefilled and read-only; recipient name, district, upazila, hospital, full address, blood group, donation date and time, and request message. Status starts as `pending` and is not an input. Only active users may create requests. | Donor | High |
| Respond to a donation request | View all information provided for a request on its private details page. Use Donate to open a confirmation form with the signed-in donor's name and email read-only. Confirming changes the request from `pending` to `inprogress` and associates the donor. | Donor | High |
| Donor dashboard | View a welcome message and up to three most recent requests in a table. Hide the table if there are no requests. Rows include recipient, location, date, time, blood group, status, donor information while in progress, and view/edit/delete actions. | Donor | High |
| Manage own donation requests | View all requests at `/dashboard/my-donation-requests`, filter by `pending`, `inprogress`, `done`, or `canceled`, edit and update a request, and delete it after confirming a modal. Pagination may be added; otherwise show all rows. | Donor | High |
| Update request outcome | For an `inprogress` request, use Done or Cancel to change status to `done` or `canceled`. Hide both actions for other statuses. Show donor name and email only while the request is `inprogress`. | Donor | High |
| Funding and payment | Open the private funding page, view contribution records (contributor, amount, and date), and use Give fund to contribute to the organization through Stripe or SSLCommerz. Provider selection and payment details remain undecided. | Donor; the PRD applies funding to signed-in users generally | High |

## Volunteer

| Feature name | Short description | User role | Priority |
|---|---|---|---|
| Sign-in and role-based access | Sign in using the account's email and password. Volunteer access is assigned by an admin; private APIs require JWT verification and role-based authorization. Preserve the session after a private-route reload. | Volunteer | High |
| Profile management | View and update name, avatar, district, upazila, and blood group at `/dashboard/profile`. Email remains read-only. | Volunteer | High |
| Volunteer dashboard | View the shared dashboard home structure, including the welcome section and dashboard statistics. Show total funding on the volunteer dashboard; the assignment identifies funding totals for volunteers as a challenging task. | Volunteer | Medium |
| View and filter all donation requests | Use `/dashboard/all-blood-donation-request` to see all requests and filter them as specified for request management. | Volunteer | High |
| Update donation-request status | Update request status from the all-requests page. Volunteers may not use the other request-management actions. Exact permitted status transitions are not specified. | Volunteer | High |
| Funding and payment | As a signed-in user, view the private funding table and use Give fund to contribute through the selected provider. The PRD does not define whether volunteers can see individual records beyond the funding page or only dashboard totals. | Volunteer | High |

## Admin

| Feature name | Short description | User role | Priority |
|---|---|---|---|
| Sign-in and role-based access | Sign in using the account's email and password. Admin access is role-based; private APIs require JWT verification. Preserve the session after a private-route reload. The method for granting admin status is unclear in the assignment. | Admin | High |
| Profile management | View and update name, avatar, district, upazila, and blood group at `/dashboard/profile`. Email remains read-only. | Admin | High |
| Admin dashboard | View a welcome section and statistic cards for total users/donors, total funding, and total donation requests. Each card includes an icon, count, and title. | Admin | High |
| User management | Use `/dashboard/all-users` to view users in a table with avatar, email, name, role, and status. Filter by `active` or `blocked`. Pagination is optional. | Admin | High |
| Block and unblock users | Block active users (status becomes `blocked`) and unblock blocked users (status becomes `active`). A blocked user cannot create a donation request. | Admin | High |
| Manage user roles | Promote a donor to volunteer and promote a donor or volunteer to admin. The assignment conflicts on whether admin promotion is done in the UI or by editing the database. | Admin | High |
| Manage all donation requests | Use `/dashboard/all-blood-donation-request` to view, filter, and manage requests across all users with the request-management features available to donors for their own requests. | Admin | High |
| Funding and payment | View the private funding records and total funding, and use Give fund as a signed-in user through the selected payment provider. | Admin | High |
| Content management | The assignment grants admins content-management access but does not define which content or actions are included. Scope must be confirmed before treating this as an implementable feature. | Admin | Low |
| Donation-request trend charts | Optionally show daily, weekly, and monthly donation-request charts on the admin dashboard. | Admin | Low |

## Assumptions and unresolved details

- Priority labels above are proposed for planning; neither the PRD nor assignment provides a priority scheme.
- A chatbot is listed as a shared feature, with Guest as its public entry point. Whether authentication is required is not specified.
- The funding page is private and the PRD describes Give fund for signed-in users. The payment provider (Stripe or SSLCommerz), currency, payment outcomes, and funding-record rules need confirmation.
- The assignment calls the default account role “donor” or “user.” This list uses Donor for the registered-user experience; stored role naming needs confirmation.
- Admin promotion is described both as a database edit and as an admin-dashboard action. No implementation choice is made here.
- The assignment does not define donor-search result fields or donor contact visibility, all permitted status transitions, or restrictions on editing/deleting requests after they enter a non-pending state.
- The RoktoSetu reference includes additional homepage sections. They are design inspiration, not additional required features unless their scope is confirmed.
- Pagination for donor and admin user tables is optional. Donor-request pagination may be omitted if all rows are shown in one table.
- The assignment's references to a “Polling and Survey application” are inconsistent with the Blood Donation Platform and are not treated as platform features.
