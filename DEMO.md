# Local NIVARA walkthrough

For the accessibility walkthrough, pair the patient view with **Lakshmi Rao**. All family data
in this demo is synthetic. Change the language on Today or open Settings for appearance, text
size, simpler navigation, reduced motion, voice guidance and a favourite game. Preferences
are saved in this browser. The patient language applies to interface labels and instructions.
Family names, uploaded stories and caregiver-authored reminders keep their original wording.
Speech availability depends on device voices. The disposable server uses no external AI or speech services.

Choose a mood to request a suggestion based on the available activities and recent game history.
Use Pause and Resume within a game. Leaving the Games tab ends the current activity.
Skip moves forward without grading that step. My music plays the clips attached to memory events.
The demo includes a synthesized tune. Alert my caregiver creates an in-app alert for the care team.
Game activity is for engagement and is not a medical assessment.

Use Java 25 and Node 24 or newer. The following commands start in the repository root.
On Windows use .\mvnw.cmd in place of ./mvnw. Keep each server running in its own terminal.

1. In terminal one, launch the test-only backend. It binds to 127.0.0.1:8080 with a fresh
   embedded PostgreSQL database, a random signing key, no external providers and accelerated reminders.

   ```sh
   cd nivara-backend
   ./mvnw spring-boot:test-run "-Dspring-boot.run.main-class=com.sih.nivara.LocalDemo"
   ```

2. In terminal two, start the browser app.

   ```sh
   cd nivara-frontend
   npm ci
   npm run dev -- --strictPort
   ```

3. Once LocalDemo has started, run `node demo.mjs --local-demo` in a third terminal.
   Use only the disposable instance. Repeating the command checks the counts and reuses
   existing records. Restart LocalDemo and seed again to reset the clock and data.

   Choose Lakshmi Rao for the synthetic family showcase. Java 25 reads the two supplied photo grids
   during setup. Lakshmi has five relatives and six places, objects and dated memories per category.
   Mira and Arun have six illustrated entries per category. Each profile includes
   five daily reminders and a short synthesized tune for Sing & Recall. All 20 levels are available on a
   fresh seed. You can edit entries and replace pictures under Patient → Memory book. Repeating the
   seed leaves existing entries and their media alone. Restarting LocalDemo clears the temporary
   database and requires a new pairing code. The legacy API check covers all 14 catalogue codes.
   For an optional API walkthrough, run
   `node verify-demo.mjs --local-demo` from the repository root. It creates a temporary
   pairing, records a game and conversation, checks progress and revokes the pairing.
   Use a fresh browser tab at `http://localhost:5173/reminder-check.html` in development
   to try a simulated failed response and retry. This page uses fictional data.
   Push is off by default. Set `NIVARA_DEMO_PUSH=true` and configure VAPID keys before launch
   to test delivery.

4. In a caregiver browser, open [Patient](http://localhost:5173/patient) and sign in as
   editor@demo.invalid with password `Local-Demo-42`. Choose Lakshmi Rao, Arun Demo or Mira Demo.
   Create a pairing code. In a second browser or profile on this computer, open
   [patient home](http://localhost:5173/me). Enter the code and verify the greeting on reload.
   Use separate profiles on shared computers because each profile can retain both roles.

5. Reminders use the patient's local time. For a quick test, use Daily Care to set Water break,
   Afternoon stretch and Photo book a few minutes ahead. Choose Done when Water break is due.
   Open Daily Care and check the confirmed water count. Postpone Afternoon stretch and check
   that it returns after 30 seconds plus scheduler and page refresh time (up to 15 seconds).
   Choose Need help for Photo book. Open Alerts as editor, verify a single HIGH alert and
   mark it resolved. Check the editor name in the closed record.

6. As caregiver, open Patient → Memory book. Save entries, select Edit and add authorized
   JPEG, PNG or WebP photos. Keep Include in games checked. The patient can now open Play games.
   Each level explains any missing content.

   - Memory Match requires two, four or six named photos. Flip cards in pairs and try a hint.
   - Memory Timeline uses event photos on two to five different dates. Tap the earliest first.
   - Reveal & Remember uses at least two named photos. Open tiles to uncover the picture.
   - Family Member Recognition needs two, three or five pictured people. For level three
     include at least two different relationships.
   - Match It uses pictures and names. For related pictures, link a pictured object and a
     pictured place in each of two events with different places.
   - Speak & Recall uses pictured subjects and objects with a usual location. Review the
     transcript or type an answer. For optional Sing & Recall, edit an event and expand
     the song section. Save a permitted recording and the words that follow the first
     15 seconds (or the entire clip if shorter). The game checks the typed or transcribed
     words, ignoring case and punctuation. It does not evaluate pitch.

   After playing Memory Match, check Progress. Get help → Send help request posts to the
   caregiver Alerts screen. It does not contact emergency services.

   End another round early and verify accuracy is unchanged.
   Open Assistant and create a conversation. Ask about reminders to see a reply based on the
   paired patient's records. LocalDemo uses a deterministic assistant. Playback can use a
   matching installed local voice. Live OpenRouter and Sarvam require separate configuration.
   To try photos, edit a memory book entry and attach a JPEG before opening the game.

7. Revoke the device as editor. Within a refresh cycle the patient should see the pairing screen.
   Sign in as viewer@demo.invalid with the same demo password. Check that there are no device or
   editing controls. Use owner@demo.invalid to edit the team and transfer primary responsibility.
   Repeat with keyboard navigation and 200% browser zoom.

8. Stop the servers with Ctrl+C. All demo records are disposable. For physical devices use a
   dedicated HTTPS staging environment and fictional accounts. The loopback demo is local only.

## Optional live assistant demo

This separate loopback instance sends chat and voice requests to OpenRouter and Sarvam.
Use fictional information only. Requests consume provider quota. Set OPENROUTER_API_KEY
and SARVAM_API_KEY in the ignored nivara-backend/.env file. In PowerShell, start the
backend as in step 1 after setting `$env:NIVARA_DEMO_LIVE='true'` in that terminal.
It uses port 8081 and a disposable database, even when DB_URL points to Neon.

In a separate terminal in nivara-frontend, run the following commands.

```powershell
$env:VITE_API_BASE_URL='http://localhost:8081'
npm run dev -- --host localhost --port 5174 --strictPort
```

From the repository root run `node demo.mjs --local-demo --live`, then use
[the assistant](http://localhost:5174/assistant) with the same demo credentials.
The default port 5173 still uses the offline demo.

## Persistent local app

Use the regular Spring Boot server with the configured database in nivara-backend/.env.
Startup applies pending Flyway migrations. Keep credentials out of Git. For Web Push set
PUSH_ENABLED=true, a matching VAPID pair and PUSH_CONTACT=mailto: followed by a monitored address.

In a fresh PowerShell terminal in nivara-backend with Java 25 available, run

```powershell
$env:SERVER_ADDRESS='127.0.0.1'
$env:SERVER_PORT='8082'
$env:CORS_ALLOWED_ORIGINS='http://localhost:5175'
$env:SPRING_DATASOURCE_HIKARI_MAXIMUMPOOLSIZE='5'
.\mvnw.cmd spring-boot:run
```

In another PowerShell terminal in nivara-frontend, run

```powershell
$env:VITE_API_BASE_URL='http://127.0.0.1:8082'
npm run dev -- --host localhost --port 5175 --strictPort
```

Open [the persistent app](http://localhost:5175/) and register your own caregiver account.
Keep the sample accounts and seed scripts confined to the disposable demos. Use fictional
patient data while testing third-party services.

## Staging checks

- Build the frontend with VITE_API_BASE_URL set to the HTTPS API. Serve the SPA with a history
  fallback for /me and other routes. Serve push.js as JavaScript. Set CORS_ALLOWED_ORIGINS to
  the exact frontend origin and check allowed and denied preflights.
- Use a separate database and secrets manager. Rotate signing keys and provider credentials
  outside the repository. Keep the database pool large enough for the scheduler lock connection
  and simultaneous work. A PostgreSQL transaction advisory lock serializes reminder batches.
- Run `node push-keys.mjs` privately once per environment and store both outputs as secrets.
  Set PUSH_CONTACT to a monitored mailto URI and PUSH_ENABLED=true. Test permission denial,
  subscription, re-pairing, background nudges, alert preferences and revocation in supported browsers.
  The implementation uses [VAPID](https://www.rfc-editor.org/rfc/rfc8292.html) and
  [Web Push](https://www.rfc-editor.org/rfc/rfc8030.html) with empty payloads.
- Back up with `pg_dump -Fc -d nivara -f nivara.dump` in protected storage. Restore to a separate
  empty verification database with `pg_restore --exit-on-error --no-owner -d nivara_verify nivara.dump`.
  Compare migration history and row counts, then smoke-test the restored instance with outbound
  delivery disabled. Keep backups outside the repository.
- Run the walkthrough on two physical devices before release. This checklist records intended
  checks, not evidence of a production or staging deployment.
