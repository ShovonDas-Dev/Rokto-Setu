# Blood Donation Platform — Product Requirements Document

**Status:** Draft  
**Product:** Blood Donation Application  
**Primary market:** Bangladesh  
**Source:** Assignment-10_CAT_0002.pdf  
**Design reference:** [RoktoSetu](https://roktosetu-chi.vercel.app/)

## 1. Overview

The Blood Donation Platform connects people who need blood with donors and supports the community around each donation. It provides public donor search and request discovery, authenticated donation coordination, role-based dashboards, organization funding, and an AI chatbot for general blood-donation information.

The assignment describes this as a user-friendly platform for donor registration, blood donation requests, donor and content management, and role-based access control. The product should make it easy to find a relevant request, understand where and when to donate, and coordinate the next step.

### Goals

1. Help people find donors by blood group and location.
2. Let requesters create and manage accurate blood donation requests.
3. Give donors, volunteers, and administrators the tools appropriate to their roles.
4. Support transparent community funding through an online payment provider.
5. Provide clear, safe, general blood-donation education through an AI chatbot.
6. Deliver a consistent, accessible, responsive experience and a stable production deployment.

### Success outcomes

- Users can find matching donors or pending donation requests.
- Authorized users can create, respond to, and manage requests according to their role.
- Funding contributions are recorded and visible in the funding list and relevant dashboards.
- Expected public and private routes work, including after a page reload.
- The chatbot gives understandable general information and directs users to health professionals for personal medical advice.

Specific numeric product targets are not provided in the assignment.

## 2. Users and roles

| Role | Description and permissions |
|---|---|
| **Guest** | Unauthenticated visitor. Can view public pages, search for donors, and browse pending requests. Must sign in to view a request's private details or take authenticated actions. |
| **Donor** | Registered user; new registrations receive the donor/user role by default. Can manage their profile, search and view requests, respond to a request, and manage their own requests. |
| **Volunteer** | User promoted by an administrator. Can view all donation requests, filter them, and update request status. Cannot perform the other request-management actions reserved for donors or administrators. |
| **Admin** | User with administrator privileges. Can manage users, roles, donation requests, and platform content. Can manage all users' requests and access the administrator dashboard. The assignment's admin-promotion instructions conflict; see [Open decisions](#10-assumptions-and-open-decisions). |

Guest is a product-facing access state, not a registered account role. The exact account-role terminology (“user” versus “donor”) needs confirmation.

## 3. Product scope and functional requirements

### 3.1 Public experience

**FR-01 — Home page and navigation**

- Provide a public home page at `/`.
- Before sign-in, the navigation includes the logo, donation requests, and login. After sign-in, it includes the logo, donation requests, funding, and a user avatar menu with dashboard and logout actions.
- The banner includes “Join as a donor” and “Search Donors” actions. They open registration and donor search respectively.
- Include a relevant featured section, a contact form and contact number, and a useful, product-relevant footer.
- Use the RoktoSetu reference as visual direction: a Bangladesh-focused volunteer network, clear donor-search and registration calls to action, impact information, a simple explanation of how help works, urgent requests, educational blood-group information, testimonials, FAQs, contact details, and an “Ask AI” entry point. These are reference cues; see the scope decision in Section 10.

**FR-02 — Public donation-request list**

- Show only pending donation requests on the public list.
- Each list item shows recipient name, location, blood group, date, time, and a view action.
- The view action opens the private request-details page. If the visitor is not signed in, redirect them to sign-in.

**FR-03 — Public donor search**

- Provide a search form with blood group, district, upazila, and a search action.
- Blood-group choices are A+, A-, B+, B-, AB+, AB-, O+, and O-.
- Do not show donor results by default. Show matching donors only after a search is submitted.
- Use district and upazila choices based on the Bangladesh geographic data identified in the assignment resources.
- The assignment does not define result fields, matching behavior for partially completed location filters, or donor contact visibility. Do not expose additional personal information without a product decision.

### 3.2 Authentication and user management

**FR-04 — Registration**

- Provide registration with email, name, avatar, blood group, district, upazila, password, and password confirmation.
- The blood-group choices are A+, A-, B+, B-, AB+, AB-, O+, and O-.
- District and upazila are selected from options, not free text.
- Upload the avatar using ImageBB, as specified by the assignment.
- New accounts have the donor/user role and `active` status by default.
- Email verification, password reset, and social login are not required for this assignment.

**FR-05 — Sign-in and sign-out**

- Registered users can sign in with email and password.
- Provide navigation between the sign-in and registration pages.
- Preserve the authenticated session on reload of a private route; a signed-in user must not be redirected to sign-in merely because a private route was reloaded.

**FR-06 — Profile**

- Provide `/dashboard/profile` for every account role.
- Show name, email, avatar, district, upazila, and blood group.
- Profile fields begin read-only. An Edit action enables editing and reveals Save. After a successful save, return the form to read-only mode.
- Email remains read-only, including while editing.

**FR-07 — User administration**

- Provide `/dashboard/all-users` as a table containing avatar, email, name, role, and status.
- Allow filtering by `active` and `blocked`; pagination may be provided.
- Admins can block active users and unblock blocked users. The corresponding status changes to `blocked` or `active`.
- Admins can promote a donor to volunteer and promote a donor or volunteer to admin.
- A blocked user cannot create a donation request.

### 3.3 Donation requests

**FR-08 — Create a request**

- Provide `/dashboard/create-donation-request` with:
  - Requester name and email populated from the signed-in user and read-only.
  - Recipient name, district, upazila, hospital name, full address, blood group, donation date, donation time, and a detailed request message.
- Set status to `pending` by default. Do not expose a status field on the create form.
- Only an active user may create a request.

**FR-09 — Request details and donor response**

- Provide a private details page containing all information entered for the request.
- Include a Donate action that opens a confirmation modal. The modal shows the signed-in donor's name and email as read-only and has a confirmation action.
- On confirmation, change the request status from `pending` to `inprogress` and associate the donor with the request.
- If an unauthenticated visitor opens the details page, redirect them to sign-in.

**FR-10 — Donor request dashboard**

- The donor dashboard home page welcomes the signed-in donor by name.
- Show at most the donor's three most recent requests in a table. Hide this section when the donor has no requests.
- Each row includes recipient name, recipient district and upazila, donation date and time, blood group, status, donor information when status is `inprogress`, and view, edit, and delete actions.
- Show the donor name and email as donor information only while the request is `inprogress`.
- Show Done and Cancel actions only while status is `inprogress`. These actions change it to `done` or `canceled`; hide both actions for `done` and `canceled` requests.
- Editing opens a request-edit page; saving updates the request.
- Deleting requires confirmation in a modal.
- Provide a “View my all requests” action leading to `/dashboard/my-donation-requests`.

**FR-11 — All donor requests**

- Provide `/dashboard/my-donation-requests` with all requests created by the signed-in donor in a table with the same fields and actions as the dashboard's recent-requests table.
- Provide status filtering for `pending`, `inprogress`, `done`, and `canceled`.
- Provide pagination if implemented; otherwise show all matching rows in one table.

**FR-12 — Admin request management**

- Provide `/dashboard/all-blood-donation-request`.
- Admins can see and manage requests from all users, with the same request information, filtering, and management features available to donors on their own requests.
- Admin request-management access applies across users' requests, not only the administrator's own requests.

**FR-13 — Volunteer request management**

- Provide `/dashboard/all-blood-donation-request` for volunteers.
- Volunteers can see and filter all requests and update request status.
- Volunteers cannot perform other request-management actions.

### 3.4 Dashboards

**FR-14 — Shared dashboard shell**

- Use a sidebar rather than a top navbar in the dashboard.
- The dashboard layout is responsive.
- Show role-appropriate pages and actions.

**FR-15 — Admin dashboard home**

- Provide `/dashboard` with a welcome section like the donor dashboard.
- Show three statistic cards with a relevant icon, count, and title: total users/donors, total funding, and total blood donation requests.
- The assignment also lists daily, weekly, and monthly donation-request charts as an optional task, not a baseline requirement.

**FR-16 — Volunteer dashboard home**

- Provide `/dashboard` with the same home-page structure as the admin dashboard.
- Include total funding on the admin and volunteer dashboards; the assignment marks these totals as a challenging task.

### 3.5 Funding and payment

**FR-17 — Funding page**

- Provide a private funding page listing all recorded user contributions in a table.
- Each row shows contributor name, contribution amount, and funding date.
- Place a “Give fund” action at the top. A signed-in user can contribute to the organization using Stripe or SSLCommerz.
- Display the total funding on the admin and volunteer dashboards.

### 3.6 AI chatbot

**FR-18 — Blood-donation chatbot**

- Let users ask questions and receive relevant, easy-to-understand general information about donor eligibility, preparation, the donation process, and aftercare.
- Make clear that the chatbot does not provide personal medical advice and that users should consult a healthcare professional for personal guidance.

## 4. Non-functional requirements

**NFR-01 — Responsive design:** Support mobile, tablet, and desktop. The dashboard should be full-width, responsive, and include a user-profile section.

**NFR-02 — Visual consistency:** Use a consistent color theme, clear contrast, balanced paragraph spacing, readable text, consistent heading/logo style, uniform image sizing, aligned layouts, and consistent button styling. Use equal-size grid items and cards where appropriate. Use the current X logo rather than the retired Twitter bird.

**NFR-03 — Dashboard data presentation:** Use charts and graphs for quick data visualization where required. Dashboard statistic cards must clearly show an icon, count, and title.

**NFR-04 — Authorization and API security:** Verify JWTs on private APIs and enforce role-based authorization. Private routes and actions must not rely only on hidden UI controls.

**NFR-05 — Configuration security:** Keep frontend configuration keys and MongoDB credentials in environment variables; do not expose credentials in client-visible code.

**NFR-06 — Deployment reliability:** The production server and live site must work without expected CORS, 404, or 504 errors. Landing and other expected routes must load, and refreshing a route must not produce an error. Signed-in users must remain signed in when refreshing private routes.

**NFR-07 — Usability and safety:** Keep request and donation flows clear. Health information must remain general and include the chatbot's medical-advice disclaimer.

The assignment does not set measurable availability, response-time, accessibility-conformance, or capacity targets. These remain open for product and engineering agreement.

## 5. Business rules

1. New accounts are assigned donor/user role and `active` status.
2. Only active users may create donation requests. Blocked users cannot create requests.
3. New requests start as `pending`; users cannot choose the initial status in the create form.
4. The public request list contains only `pending` requests.
5. A confirmed donor response changes a request from `pending` to `inprogress` and associates donor name and email with it.
6. A donor may mark an `inprogress` request `done` or `canceled`; those actions are hidden for other statuses.
7. The donor dashboard shows donor identity on a request only while it is `inprogress`.
8. Donors manage only their own requests. Admins can manage requests across all users. Volunteers can view/filter all requests and update status only.
9. Admins can block and unblock accounts, changing status between `active` and `blocked`.
10. Profile email is not editable.
11. The search form uses the eight listed blood groups and district/upazila selectors; no results appear until a search is submitted.
12. Private routes and private APIs require authentication; private APIs also require JWT verification.
13. Funding records show contributor, amount, and date. The payment provider must be one of the assignment's alternatives, subject to the decision in Section 10.

## 6. Acceptance criteria

The product is acceptable against the assignment when:

1. A guest can open the home page, public request list, and donor search. The home-page CTAs lead to registration and search.
2. The public request list shows only pending requests and includes recipient, location, blood group, date, time, and a details action.
3. Donor search starts with no results and displays matching results only after submitting the specified blood-group and location fields.
4. A user can register using all required fields, signs in with email/password, and sees donor role and active status by default. Email verification, password reset, and social login are not required.
5. A signed-in user can refresh a private route without being incorrectly sent to sign-in; an unauthenticated visitor cannot access private request details or private APIs.
6. Every role can view and update its profile except email, which remains read-only.
7. An active user can create a request with the required fields and a default pending status. A blocked user cannot create one.
8. A signed-in donor can confirm a pending request, after which it is in progress and the donor's identity is associated with it.
9. A donor sees no more than three recent requests on the dashboard, can access all their requests, filter by every defined status, edit a request, and delete it only after confirming the modal.
10. Done and Cancel actions appear only for in-progress requests and move the status to done or canceled. Donor identity is shown only while in progress.
11. An admin can filter and manage all users, block/unblock users, promote donors to volunteers, and promote donors or volunteers to admins.
12. An admin can manage all users' requests. A volunteer can see and filter all requests and update status, but cannot use other management actions.
13. Admin and volunteer dashboards show the shared welcome/home structure, and admin dashboard cards show total users/donors, funding, and requests. Total funding is also available on the volunteer dashboard as the assignment's challenging requirement.
14. A signed-in user can view the funding table and initiate a contribution using the selected payment provider. Successful funding records show contributor, amount, and date.
15. The chatbot covers the stated general topics in understandable language and includes the healthcare-professional disclaimer for personal advice.
16. The site and dashboard work on mobile, tablet, and desktop, and expected production routes reload without errors or CORS/404/504 failures.
17. Secrets are supplied through environment variables, and JWT verification protects private APIs.

## 7. Design direction

Use the supplied RoktoSetu site as a visual reference, not as a substitute for the assignment's functional requirements. Its warm, community-focused Bangladesh identity, prominent donor and search calls to action, request cards, impact indicators, educational blood-group guide with a clinical disclaimer, FAQs, testimonials, contact details, and AI entry point can inform the product's presentation.

The assignment also requires a distinct design rather than a copy of prior course/module projects. Maintain consistent typography and color, strong alignment and spacing, readable text, uniform images, consistent buttons, equal-sized cards where appropriate, and a current X social logo.

## 8. Technical and delivery constraints from the assignment

These are assignment constraints and options, not additional product features:

- Frontend: Next.js App Router; TypeScript or JavaScript; choose from Hero UI, DaisyUI, or shadcn/ui.
- Authentication/authorization: BetterAuth, MongoDB adapter, JWT, and role-based authentication.
- Backend: Express.js, MongoDB, TypeScript or JavaScript, and a modular pattern.
- Payment: Stripe or SSLCommerz (the assignment recommends these alternatives).
- Geographic data: use the assignment's Bangladesh district/upazila resource, [nuhil/bangladesh-geocode](https://github.com/nuhil/bangladesh-geocode).
- Avatar upload: ImageBB.
- Assignment delivery also asks for a README with project name, purpose, live URL, key features, and used npm packages; at least 20 meaningful client-side commits and 12 meaningful server-side commits with descriptive messages; and submission of the admin email, admin password, frontend live link, and client/server repository links. Credentials should be provided through an approved secure channel, not placed in this PRD.

## 9. Optional assignment items

The assignment labels the following items optional. They are not baseline acceptance criteria:

- Add animations using Framer Motion or AOS.
- Allow PDF download of donor-search results.
- Add daily, weekly, and monthly donation-request charts to the admin dashboard.

## 10. Assumptions and open decisions

### Working assumptions

- The product is for Bangladesh, based on the assignment and reference site. District and upazila are the required geographic levels.
- “Guest” means an unauthenticated visitor. Registration creates a donor/user account.
- The RoktoSetu page is a design reference; extra sections visible there are visual/content inspiration unless confirmed as required product features.
- The assignment's challenge item for funding totals on the volunteer dashboard is retained as a requirement, with its challenge status noted.
- The PRD does not define medical eligibility policy. Clinical decisions remain with qualified healthcare professionals.

### Decisions requiring clarification

1. **Admin creation:** The role section says to make a user admin by editing the database, while the admin-dashboard requirements include a “make admin” action for donors or volunteers. These conflict; confirm whether admin promotion is performed in the UI or only by database change.
2. **Role naming and Guest permissions:** Registration defaults to “donor” or “user,” while the user-facing role set is Guest, Donor, Volunteer, and Admin. Confirm the stored role names and whether guest-only request browsing/search is allowed exactly as described.
3. **Request status authority:** Donors can change an in-progress request to done/canceled, while volunteers can update status and admins can manage all requests. Confirm the complete status transition matrix and who may override a donor's action.
4. **Content management:** The assignment grants admins content-management access but does not define which content, pages, or editing actions are included.
5. **Donation request edits and deletion:** The assignment permits donor editing/deletion but does not specify whether those actions are allowed after a request becomes in progress, done, or canceled.
6. **Payment:** Choose Stripe or SSLCommerz. Confirm currency, minimum/maximum contribution, fee handling, payment success/failure states, duplicate-payment handling, refunds, and what counts as a recorded funding entry.
7. **Donor privacy:** Confirm which donor details may appear in search results and whether contact details are available to guests or only signed-in users.
8. **Location matching:** Confirm whether district and upazila are both mandatory for search and how searches behave when only one is selected. Confirm the authoritative dataset and update process.
9. **Dashboard funding visibility:** Confirm whether volunteer users may see individual contributions or only aggregate totals; the assignment explicitly asks for totals on admin and volunteer dashboards.
10. **AI chatbot:** The assignment does not specify provider, data retention, escalation, supported languages, or offline behavior. Confirm these before selecting an implementation.
11. **Design-reference scope:** The reference site contains impact stats, a blood-group compatibility guide, urgent requests, testimonials, FAQs, and funding/chat links, while the assignment only specifies a featured section, contact section, and footer on the home page. Confirm which extra sections are in scope.
12. **Performance and accessibility:** No response-time, availability, accessibility, or load targets are supplied.
13. **Template text conflict:** The PDF includes optional guidance and examples referring to a “Polling and Survey application” and “survey application,” which do not match the Blood Donation Application. These are treated as copied template text and are not product requirements unless clarified.
14. **Delivery credentials:** The assignment asks for an admin email and password in the submission. Confirm a secure handoff method; credentials must not be published in documentation or source control.
