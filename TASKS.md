# NIVARA implementation backlog

The first milestone is a complete reminder workflow on two devices. A caregiver pairs a patient's device, the patient requests help, and the caregiver sees and resolves the alert.

The repository already contains device authentication (V6), assistant conversation storage (V7), speech endpoints, a caregiver assistant page and integration tests. Reuse these. Check the latest migration number before adding a migration. This plan assumes a browser-based patient interface in nivara-frontend.

## Local verification · 17 December 2026

The [walkthrough](DEMO.md) covers launch, fictional accounts and the staging checklist.
All 89 backend tests passed on Java 25 with no skips. Integration tests use embedded PostgreSQL. Four frontend tests passed. The frontend
production build passed. Lint passed without warnings and npm audit reported zero vulnerabilities.

Browser checks used two tabs with separate role credentials. The editor paired a device, confirmed
the water count, resolved one HIGH help alert, and revoked access. The postponed reminder returned.
Viewer controls were hidden. A patient signed out without affecting caregiver access. An event
retained its person, object and place links on edit. Memory Match scored 2/2 and appeared in
Progress. The next suggestion was level 2. An abandoned round left average accuracy at 100%.

Registration, first patient creation and profile edits passed in a fresh browser account.
Primary caregiver transfer and last-owner protection passed API tests. The scheduler regression
test verified that an unanswered reminder escalates once and revoking a device removes its
pending push. The CI workflow is present. Its commands ran locally, with a hosted run pending.

The reminder controls fit at 200% zoom. A simulated connection failure left the answer
available for retry, which succeeded after reconnecting. The patient library presents six games with 20 levels. All 14 historical catalogue codes remain available to legacy clients. Memory entries support optional private JPEGs.
The live local walkthrough checked pairing, scoring, caregiver progress, reminder lookup,
conversation privacy and revocation. Speech and push tests use simulated providers.

The interactive game integration test covers all 20 levels, including optional song recall,
patient isolation, hints, duplicate requests and first-try scoring. The patient Help screen
can raise a high-priority alert independently of a scheduled reminder.

## Release checks still outstanding

- Verify live speech recognition and playback in each target language with configured credentials.
- Test real Web Push delivery with VAPID keys on the intended devices.
- Complete task 20 in staging with the deployment domain, secrets and two physical devices.
  DeploymentSmokeTest passed locally with disposable resources, covering TLS, origin checks,
  signing secret validation, scheduler exclusion and PostgreSQL recovery.

## P0 · First working demo

- [x] **01 · Prepare a repeatable demo.** Document startup for both apps and create a development-only fixture with two fictional patients, an editor, a viewer and a reminder due shortly. Verify setup on an empty database and repeat without duplicate data.
- [x] **02 · Add caregiver device controls.** Connect the patient page to the existing device APIs. Editors and owners can generate a pairing code, see expiry, list devices and revoke one. Viewers see no management actions.
- [x] **03 · Build patient entry and home.** Pair by code, sign in with the existing device flow and load `GET /api/me/patient`. Show the patient's preferred name and today's activities. Handle expired codes, reload, sign-out and revocation. Keep caregiver and patient sessions separate.
- [x] **04 · Expose patient daily care.** Add patient endpoints for today's occurrences and responses. Derive identity from CurrentPatientProvider and reuse reminder rules. Test timezone boundaries, duplicate answers and attempts to answer another patient's reminder. Keep caregiver endpoints restricted.
- [x] **05 · Connect the reminder screen.** After 03 and 04, show due prompts while the app is open. Offer Done, Remind me later and Need help. Confirm saved responses, allow retry on failure and refresh after reconnecting. Use large controls, visible focus and text labels. Check at 200% zoom.
- [x] **06 · Verify the complete workflow.** Use two browser sessions. Check that Done updates daily care, snooze returns after the configured interval and Need help opens one high-priority alert. Resolve it as an editor. Verify viewer restrictions and revoke the device to confirm access ends. Automate the API checks and record the browser steps.

Start 01, 02 and 04 independently. Use 02 to test 03. Complete 05 before running 06.

## P1 · Personalized game demo

- [x] **07 · Add caregiver memory forms.** Create, list and edit people, places, objects and events through existing endpoints. Limit event links to the selected patient. Show the content needed to unlock the first game.
- [x] **08 · Add patient game APIs.** Support availability, generation, hints and submission for the signed-in patient. Verify instance ownership, reject mismatched submissions and prevent duplicate attempts on retry.
- [x] **09 · Deliver Memory Match first.** After 07 and 08, implement instructions, matching, progressive hints, completion and early exit. Show a friendly empty state for insufficient content. Verify one completed attempt appears in caregiver progress and abandoned games do not change accuracy.
- [x] **10 · Extend the player.** Reuse the session and result flow. Test each game with enough and insufficient content.
  - [x] Memory Timeline
  - [x] Reveal & Remember
  - [x] Family Recognition
  - [x] Match It
  - [x] Speak Recall, including microphone denial
- [x] **11 · Connect the patient assistant.** Reuse the existing conversation and speech clients. Verify patient-only history, transcript review, reply playback, text fallback and provider outages. Test each supported demo language.

## P2 · Wider rollout

- [x] **12 · Complete caregiver onboarding.** Check registration, patient creation and profile editing from a fresh account. Fill missing screens and add team management. Test primary caregiver transfer and last-owner protection.
- [x] **13 · Deliver background notifications.** Choose a delivery channel for target devices, collect permission, register subscriptions and deliver nudges and opted-in caregiver alerts. Test denied permission, duplicate sends and revoked devices. Keep sensitive details off lock screens.
- [x] **14 · Implement recommendations.** Use the existing table and available games. Start with transparent rules based on recent completed attempts. Return a reason and difficulty within bounds. Test sparse history and unavailable games before evaluating AI suggestions.
- [x] **15 · Expand the catalog.** Prioritize the eight catalog-only games after testing the first six. Require a generator, playable screen, content checks and result tests for each.

## Engineering work alongside feature delivery

- [x] **16 · Refresh documentation.** Update both READMEs for V6–V7, device and assistant routes, optional provider settings and embedded PostgreSQL tests. Link this backlog and remove obsolete setup claims.
- [x] **17 · Standardize errors.** Return structured validation errors, reject invalid text with HTTP 400 and display actionable messages without exposing private data.
- [x] **18 · Protect retries and authentication.** Test simultaneous game-result uploads and make retries return the saved attempt. Add and test rate limits for login and pairing before public deployment.
- [x] **19 · Add regression checks to CI.** Run backend tests, frontend lint and production build. Extend existing tests for care-team permissions, reminder escalation, patient isolation and dashboard totals. Use stubbed providers.
- [ ] **20 · Prepare deployment.** Verify HTTPS, allowed origins, secrets, backup restoration and a single active scheduler. Run the two-device demo in staging with fictional data before release.

For each task, check the box only after its acceptance checks pass. Record the tests run and any remaining limitations in the change description.
