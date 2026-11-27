# NextStepGuide workflow implementation

## Architecture and data

The existing application is React/Vite and Django REST Framework with PostgreSQL configured through server-side environment variables. Existing youth, donor, counselor, and admin roles remain intact. No accounts, credentials, existing stories, anonymous help submissions, or historical sponsorships were removed. The additive migrations have been applied to the configured database. Existing account counts remain 12 youth, 2 counselors, 1 donor, and 1 admin; both stories remain. No real form orders existed at inspection.

The new `workflows` Django app owns human support conversations, messages/read receipts, explicit expert availability, form sponsorship requests, private purchase evidence archives, and administrator activity history. Existing anonymous HelpRequest records remain anonymous; signed-in tracked support uses a separate Conversation model with an explicit privacy notice.

## Human support

- Career Counselling and Help Centre provide automated welcome/routing messages and human expert replies. Their older AI endpoints no longer independently supply expert advice.
- A serving expert must be active, have the existing counselor role, and have administrator-approved staff status. This prevents a self-registered counselor from advertising expert availability. Administrators approve authorised staff in Django admin; no existing accounts were automatically promoted.
- Experts choose their specialty in Human Expert Desk. Availability lasts two minutes, with a 45-second heartbeat while the page is visible. Busy experts with assigned conversations are excluded. Administrators can assign pending work; approved experts can claim their own specialty queue. Resolve completed work to become available again.
- Appointments are requested times, not automatically confirmed calendar bookings. Staff confirm the appointment through Messages.
- In-app notifications are stored when messages arrive or sponsorship statuses change. Messages and availability refresh every 30 seconds while visible; the existing notification bell polls every 60 seconds. No external messaging/SMTP provider is required for these in-app alerts.

## School form sponsorship

Applicants select an existing institutional form and submit academic/background information, their reason, and private contact details. Supporting information and contact details are not disclosed to sponsors. Sponsors see the institution, form, listed fee where known, official admissions link where supplied, and current status.

Transitions: Pending -> Accepted by Sponsor -> Awaiting Verification -> Fulfilled. A conditional update and transaction prevent competing sponsors from accepting the same pending request. Unsubmitted commitments can be released. Administrators can return evidence for correction, then release a commitment if needed. Earlier evidence is archived privately and cleared before a new sponsor accepts.

A sponsor submits receipt/reference details, form PIN, serial number, and optionally a PDF/PNG/JPEG receipt up to 10 MB. Purchase evidence never receives a public media URL. Only the committing sponsor and administrators can download current evidence. Administrators review evidence, use the applicant contact information for private follow-up, and enter appropriate next steps. Only an administrator can create the verified purchase confirmation shown in the applicant's Messages. Sponsors see the updated status without seeing private applicant messages.

The old sponsorship write API is retired to prevent bypassing verification; its historical read API is retained. Forms Marketplace remains available for other roles and is absent from sponsor dashboard navigation/actions. Direct form purchasing is otherwise unchanged, including existing payment-provider limitations.

## User interface and performance

New pages are lazy-loaded within the existing role-based dashboard architecture. Data loading uses the existing useApiResource cache/request lifecycle. Layout-specific skeletons, empty states, errors, retries, pending submission feedback, and pagination are included. Refreshing loaded data keeps its layout visible. Conversation unread counts use an aggregate query rather than a query per row. Expert availability is grouped in one query. A lightweight opt-in story card API avoids loading complete nested career catalogues. Notification history is paginated in Messages; the notification bell receives at most 100 entries with unread entries first.

Real Stories now shows the full photo composition, name, short invitation, and supplied YouTube link. Administrators can add or edit story names, images, invitations/descriptions, and validated HTTPS YouTube links. Existing consent restrictions remain.

Quiz selections remain available when navigating backwards/forwards and are stored per account in session storage. Image cards use local responsive image variants and preserve full image composition. Completed answers and authoritative RIASEC scoring are stored server-side; submission keys prevent repeated saves of the same completion. Failed saves show retry feedback. A server-exported question bank keeps scoring aligned with the frontend. When editing quiz content, run `node scripts/export-career-quiz.mjs` from Frontend, then `node scripts/check-career-quiz.mjs` and backend tests.

## Verification

- Full existing backend regression suite: 194 tests passed with isolated SQLite test settings (no live data created by tests).
- Role-based workflow tests cover pending and available routing, staff approval, specialty matching, expiry/busy state, request assignment, replies, unread tracking, resolution, unauthorised access, sponsor competition/release, administrator verification, private field restrictions, archive retention, quiz scoring/storage/idempotency, bounded conversation-list queries, private multipart receipt uploads/downloads, lightweight story queries, and malformed input validation.
- Frontend production build passed. Lint passed with existing advisory warnings. The quiz checker verifies six interest recommendations, frontend/server question parity, and both local image sizes for every option.
- Configured PostgreSQL database: additive migrations applied; read-only smoke command passed using each existing role. No real requests, purchases, or messages were created for verification. Re-run `python manage.py verify_platform_workflows` to repeat.
- Browser visual/device testing was attempted but the browser access host was unavailable. Mobile/tablet/desktop rendering has not been visually verified in this environment.

## Content and deployment setup still needed

1. Both existing stories lack YouTube links, and no source video files were found. Supply the actual published links through Content Management. Uploading original videos requires those files and access to the intended YouTube account/channel.
2. An administrator must approve the actual human experts who will staff each specialty. Availability is never fabricated; nobody is advertised until approved staff explicitly opt in.
3. In production, set server-side `PRIVATE_UPLOAD_ROOT` to persistent private storage and include it in secure backups. Do not expose this directory through MEDIA_URL, a CDN, or a public web-server route. The development default is Backend/private_uploads, which is ignored by Git. Keep normal application HTTPS enabled.
4. Deploy/restart the backend and publish the newly built frontend using the project's hosting process. No hosting account connection or deployment was performed here.
5. For email/SMS/push alerts beyond the implemented in-app notifications, an additional provider integration and server-side configuration would be required. No API keys or service secrets were added to frontend code.
