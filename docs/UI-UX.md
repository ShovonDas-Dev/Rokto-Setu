# Blood Donation Platform — UI/UX Guidelines

**Status:** Design direction  
**Product context:** Bangladesh-focused blood donation platform  
**Requirements source:** [PRD.md](./PRD.md), [FEATURES.md](./FEATURES.md), [USER-FLOW.md](./USER-FLOW.md), and Assignment-10_CAT_0002.pdf  
**Visual reference:** [RoktoSetu](https://roktosetu-chi.vercel.app/)

## 1. Design direction and principles

Create a calm, welcoming interface that feels trustworthy and useful in urgent situations. The reference site is the approved visual direction for the shared design system: follow its warm canvas, burgundy and mint palette, typography pairing, spacing, component treatment, responsive navigation, and footer styling.

1. **Make the next step clear.** Prioritize donor search, pending requests, registration, and the next permitted action on each page.
2. **Build trust through clarity.** Present request location, blood group, date, time, status, and contact-related information in a clear hierarchy. Do not reveal donor details beyond the requirements and approved privacy decisions.
3. **Keep health content responsible.** Any blood-group guide is educational only. The chatbot must distinguish general information from personal medical advice and direct users to a healthcare professional.
4. **Use consistent patterns.** Reuse the same buttons, form controls, status labels, card styles, spacing, and typography across public pages and dashboards.
5. **Design for all roles and devices.** Make public journeys easy to find and keep dashboard navigation and actions appropriate to the signed-in role.
6. **Keep product content accurate.** Match the reference's visual patterns without adding unapproved homepage sections, sample metrics, testimonials, donation requests, or medical claims. Use project-owned assets and project-approved content.

## 2. Color palette

The following palette is a proposed starting point, not a color specification from the assignment. Use color consistently and never rely on color alone to communicate status or importance.

| Token | Suggested value | Use |
|---|---|---|
| `canvas` | `#FAF7F5` | Main page background |
| `surface` | `#FFFFFF` | Cards, forms, tables, dialogs |
| `surface-secondary` | `#F4F4F5` | Secondary controls and soft section backgrounds |
| `text-primary` | `#1F2430` | Headings and primary body text |
| `text-muted` | `#676A72` | Supporting text, metadata, hints |
| `primary` | `#B3122D` | Primary actions, selected controls, key links |
| `primary-hover` | `#C14055` | Hover and pressed primary actions |
| `accent` | `#14B8A6` | Mint highlights and supportive status emphasis |
| `accent-soft` | `#E6F7F4` | Subtle mint emphasis backgrounds |
| `success` | `#0F766E` | Successful saves and completed actions |
| `warning` | `#855B00` | Caution and pending attention |
| `error` | `#B3122D` | Validation and operation errors |
| `border` | `#E4E5E6` | Dividers, input borders, card outlines |
| `focus` | `#B3122D` | Visible keyboard-focus outline |

Use burgundy for primary actions and mint as a restrained supporting accent. Keep the warm canvas and white surfaces, with dark slate text. Validate all final color combinations for contrast before implementation.

## 3. Typography and spacing

### Typography

- Use **Inter** for body text and **Plus Jakarta Sans** for the brand and major headings, with system sans-serif fallbacks.
- Use a small, consistent type scale:
  - Page title: 32–40 px desktop; 28–32 px mobile.
  - Section heading: 24–28 px.
  - Card or subsection heading: 18–20 px.
  - Body text: 16 px with approximately 1.5 line height.
  - Labels and table metadata: 14–16 px.
  - Helper text and legal/medical disclaimers: at least 14 px where possible.
- Use regular or medium body weights and stronger weights for headings and primary values. Avoid long paragraphs in all-caps or overly condensed type.
- Keep heading style, size, and color consistent across sections.

### Spacing and layout

- Use a 4 px base spacing scale: 4, 8, 12, 16, 24, 32, 48, and 64 px.
- Give sections generous separation and keep form fields, table rows, and cards evenly spaced.
- Align page content to a consistent container. Use a wider layout for dashboards and data tables, while keeping forms and long text at a readable width.
- Use approximately 10 px control radii and 20–24 px card radii. Use subtle shadows for cards and stronger shadows for elevated menus and dialogs.
- Use equal image dimensions and equal card heights within the same grid when practical.

## 4. Reusable components

### Buttons

- **Primary:** One clear main action per section, such as Join as a donor, Search, Request, Donate, Save, or Give fund.
- **Secondary:** Supporting actions such as viewing details or navigating to another relevant page.
- **Destructive:** Delete and other destructive actions. Always pair destructive actions with a confirmation step when required.
- **Text/icon action:** Use for low-emphasis navigation and table-row actions. Give icon-only buttons accessible names.
- Include visible hover, pressed, focus, disabled, and submitting states. Button labels should describe the action; do not use color alone to show its meaning.

### Cards

- Use consistent padding, headings, metadata, and action placement.
- Public request cards show the required recipient, location, blood group, date, time, and view action.
- Statistic cards show an icon, count, and title.
- Keep cards aligned and equal-sized within a row where practical. Do not overcrowd cards with data that belongs in a detail page or table.

### Forms and controls

- Use persistent labels above fields; placeholders are examples, not the only label.
- Group related fields and provide short helper text when it clarifies expected input.
- Use selectors for blood group, district, and upazila. Blood-group choices are A+, A-, B+, B-, AB+, AB-, O+, and O-.
- Keep requester name/email and donor name/email read-only where the PRD requires them. Profile email remains read-only in both view and edit states.
- Show validation errors next to the relevant field and a clear form-level error when submission fails. Do not invent password policy or field rules not defined in the requirements.
- Show avatar upload progress and an error if upload fails; use ImageBB as specified by the assignment.

### Status badges

Use the exact request statuses `pending`, `inprogress`, `done`, and `canceled`, with human-readable labels such as “Pending” and “In progress.” Pair each badge's color with text or an icon so that the status remains understandable without color perception.

### Tables, filters, and action menus

- Use semantic column headers, adequate row spacing, clear alignment, and predictable action placement.
- Keep the required table fields visible: donor request fields, funding contributor/amount/date, and user avatar/email/name/role/status.
- Place status filters near the relevant table and label them clearly. Donation-request filters use the four request statuses; user filters use `active` and `blocked`.
- Keep row actions role-aware. Volunteers see status-update actions only. Donors see controls for their own requests. Admins can manage requests across users.
- Use a confirmation dialog before deleting a request. Return focus to the initiating control when a dialog closes.
- On small screens, retain all required data and actions using a compact table or clearly labeled stacked rows. Avoid silently dropping columns.

### Modals and dialogs

- Use dialogs for the donor's Donate confirmation and request deletion confirmation.
- The Donate dialog shows the signed-in donor's name and email as read-only and has a clear confirm action.
- Make the dialog title, purpose, and actions explicit. Support keyboard use, visible focus, and a clear cancel/close action. Do not add a separate confirmation step where the requirements do not call for one.

### Charts

- Use charts and graphs to support quick dashboard data visualization.
- Admin dashboard cards show total users/donors, total funding, and total donation requests.
- Total funding also appears on the volunteer dashboard as the assignment's challenging requirement.
- Daily, weekly, and monthly donation-request charts on the admin dashboard are optional. If included, label time ranges and chart axes, and provide an equivalent text or tabular summary.

## 5. Navigation and shared page structure

### Public navbar

- Use a sticky, translucent warm-canvas navbar with a soft backdrop blur.
- Use a compact burgundy rounded-square pulse mark, the RoktoSetu wordmark, and the small “BE THE BRIDGE” brand line. Keep the same lockup in the footer.
- Before sign-in, show the logo, Donation requests, and Log in.
- After sign-in, show the logo, Donation requests, Funding, and a user-avatar menu containing Dashboard and Logout.
- Keep desktop navigation quiet and text-led. On narrow screens, use a compact, keyboard-accessible rounded menu control without hiding the primary routes.

### Dashboard navigation

- Use a sidebar rather than the public top navbar for dashboard navigation.
- Show only the routes and actions appropriate to the signed-in role.
- On narrow screens, the sidebar may become a compact navigation drawer; preserve the same role-based access and make it operable by keyboard.

### Footer

- Use a dark-slate footer with a responsive multi-column layout for the brand, useful product links, and approved contact information.
- Keep footer branding and logo treatment consistent with the public navbar.
- Use project-approved copy and contact details; do not add unverified social accounts or operational claims.

## 6. Page-by-page guidance

### Public pages

#### Home page (`/`)

- Use a clear headline and short supporting text, with **Join as a donor** and **Search Donors** as the primary actions.
- Include the assignment-required featured section, contact form, contact number, and useful footer links.
- The reference's impact statistics, three-step explanation, educational blood-group guide, urgent-request preview, testimonials, FAQs, and AI entry point may inform the design. Treat these additional sections as inspiration until their scope is confirmed in the PRD.
- If showing blood-group compatibility information, label it educational and state that a clinician must confirm compatibility.

#### Donor search

- Present blood group, district, and upazila selectors in a clear search form.
- Show no donor results before search submission. After submission, show matching results or an empty state.
- Do not expose donor contact details or additional fields until privacy and result-field decisions are confirmed.

#### Donation-request list

- Show only pending requests.
- Use cards or a table according to the final visual system. Each item must show recipient name, location, blood group, date, time, and a View action.
- Explain through the interaction that request details require sign-in; do not show private details in the public list.

#### Donation-request details (private)

- Present all information supplied when the request was created in a readable order.
- For an authenticated donor, show Donate and open the required confirmation dialog. For an unauthenticated visitor, route to sign-in.
- Show donor name/email only while the request is `inprogress`, as required.

#### Funding page (private)

- Put Give fund at the top of the page.
- Show contribution records in a table with contributor name, amount, and date.
- Keep payment-provider selection and payment result states aligned with the provider and rules chosen by the product team.

#### AI chatbot

- Make the Ask AI entry point easy to find without interrupting the main page.
- Keep responses readable and clearly separate general information from the medical-advice disclaimer.
- The assignment does not define whether chatbot use requires sign-in or what its unavailable/error experience should be.

### Authentication pages

#### Registration

- Use a focused form containing email, name, avatar, blood group, district, upazila, password, and password confirmation.
- Explain required fields clearly and preserve entered values when a recoverable form error occurs, where safe.
- Do not require email verification, password reset, or social sign-in for this assignment.
- On success, the account is a donor/user with `active` status.

#### Sign-in

- Provide email and password fields and a clear link to registration.
- If credentials are rejected, keep the user unauthenticated and show a concise error without exposing sensitive account details.
- When a guest opens a private route, route them to sign-in. The assignment does not define whether the original destination is restored after sign-in.

### Donor dashboard

- Welcome the signed-in donor by name.
- Show up to three recent requests in a table; hide this section if the donor has no requests.
- Include recipient name, district/upazila, donation date/time, blood group, status, donor information while in progress, and view/edit/delete actions.
- Provide Done and Cancel only for `inprogress` requests. Hide both after the request becomes `done` or `canceled`.
- Provide a clear path to My Donation Requests, where all of the donor's requests can be filtered by status. Pagination is optional; if omitted, show all rows.
- Provide Create Donation Request and Profile access in role-appropriate dashboard navigation.

### Volunteer dashboard

- Use the same dashboard home structure as the admin dashboard.
- Show the required funding total as a challenging requirement.
- In the all-request view, show all requests and filtering. Provide status update controls only; do not show donor/admin edit or delete controls.
- The exact status transitions allowed to volunteers remain unresolved.

### Admin dashboard

- Show a welcome area and cards for total users/donors, total funding, and total donation requests.
- Provide an All Users table with avatar, email, name, role, and status; filter by active/blocked.
- Make Block/Unblock and role-promotion actions clear and distinct. A three-dot action menu may group row actions, as suggested by the assignment.
- Provide all-request management across users, with appropriate filtering and the request actions available to admins.
- Admin content-management screens are not specified and should not be designed as a detailed workflow until their scope is confirmed.

## 7. Responsive behavior

Use fluid layouts and content-driven breakpoints. The following ranges are starting points for design review, not fixed assignment requirements:

| Viewport | Layout guidance |
|---|---|
| **Mobile** (below about 640 px) | Stack page sections and form fields; keep primary actions visible; use a compact public menu and dashboard drawer; keep tables' full information accessible through compact rows or horizontal scrolling. |
| **Tablet** (about 640–1023 px) | Use two-column layouts when content fits; keep forms readable; allow dashboard navigation to collapse while preserving access. |
| **Desktop** (about 1024 px and wider) | Use the full-width dashboard layout, persistent sidebar, and multi-column card grids where appropriate. Keep long text and forms at comfortable reading widths. |

All pages must remain usable across mobile, tablet, and desktop. Preserve semantic order when layouts stack or reflow.

## 8. Loading, empty, success, and error states

| State | UI guidance |
|---|---|
| **Loading** | Use a restrained progress indicator or skeleton for the content being loaded. Keep page structure stable and make it clear which action is processing. |
| **Empty** | Donor search starts empty until submitted. Show an empty/no-match state after a search with no results. Hide the donor's recent-request section when they have no requests, as specified. Keep other empty states clear without inventing sample data. |
| **Success** | Confirm successful profile saves, request creation/updates, and completed funding with concise status text. Update the displayed status or data to match the saved result. |
| **Error** | Keep the user on the relevant page or form, explain that the operation did not succeed, and identify the affected field/action when known. Do not show a success state for a failed operation. Exact error copy and payment-provider failure behavior remain unspecified. |
| **Permission/authentication** | Redirect unauthenticated users from private routes to sign-in. Do not show actions that the current role cannot use, and enforce permissions on the server as well as in the UI. |
| **Request status** | Use visible text labels for `pending`, `inprogress`, `done`, and `canceled`. Show Done/Cancel only for in-progress requests. |

For payment and chatbot failures, show a clear failure/unavailable state only after the relevant failure behavior is agreed; do not imply that a payment succeeded when its result is unknown.

## 9. Accessibility

Accessibility is an explicit design goal, but the assignment and PRD do not set a formal conformance level. Use **WCAG 2.2 AA as a proposed review target**, subject to product approval.

- Use semantic headings, landmarks, labels, buttons, links, and table headers.
- Ensure keyboard access and visible focus for navigation, forms, menus, tables, and dialogs.
- Maintain readable text and sufficient color contrast; do not use color as the only status cue.
- Provide meaningful alternative text for informative images and empty alternative text for purely decorative images.
- Use clear, field-associated error messages and communicate form outcomes to assistive technology.
- Respect reduced-motion preferences if animations are included.
- Provide chart summaries in text or table form.
- Keep touch targets comfortably usable on mobile.

## 10. Design assumptions and open decisions

- The reference-based palette and typography are an approved visual direction for the shared design foundation; they are not product requirements from the assignment.
- The proposed WCAG 2.2 AA target needs approval because the PRD notes that no accessibility-conformance level is specified.
- The reference site has extra homepage content beyond the assignment's required featured and contact sections. Confirm which additional sections are in scope before building the home page.
- Donor-search result fields and donor contact visibility require a privacy decision.
- Confirm whether the chatbot is available to guests, supported languages, and its unavailable/error experience.
- Confirm Stripe or SSLCommerz and the payment success, failure, cancellation, and refund states before finalizing funding UI.
- Confirm the mobile table treatment and the exact dashboard chart metrics. Daily, weekly, and monthly admin request charts are optional in the assignment.
- The admin content-management capability has no defined page or actions; keep it out of detailed screen designs until clarified.
- The assignment conflicts on whether admin promotion is performed through the database or the admin interface. The UI should not imply a final decision until resolved.
