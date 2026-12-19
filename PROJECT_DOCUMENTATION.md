# NIVARA | Project documentation

**Engineering and review guide** · Based on the working tree, including local changes. Start with sections 1–5 for a project review, 6–10 for implementation and 11–12 to reproduce the demo. Section 16 contains a presentation script.

**Evidence key** — Implemented means there is a code path in this checkout. Conditional means it needs configuration, content, browser support or a separate service. Partial identifies a boundary of the implementation. Planned items are proposals. Source inspection does not establish production readiness, clinical effectiveness or successful live provider calls.

### Contents

1. [Project overview](#1-project-overview)
2. [Complete feature list](#2-complete-feature-list)
3. [Technology stack](#3-technology-stack)
4. [System architecture](#4-system-architecture)
5. [AI implementation](#5-ai-implementation)
6. [Component-wise implementation](#6-component-wise-implementation)
7. [Database design](#7-database-design)
8. [API documentation](#8-api-documentation)
9. [User interface and experience](#9-user-interface-and-experience)
10. [Project folder structure](#10-project-folder-structure)
11. [Testing and validation](#11-testing-and-validation)
12. [Installation and deployment](#12-installation-and-deployment)
13. [Innovation and impact](#13-innovation-and-impact)
14. [Challenges and solutions](#14-challenges-and-solutions)
15. [Future enhancements](#15-future-enhancements)
16. [Project summary](#16-project-summary)

## 1. Project overview

NIVARA is a Smart India Hackathon project for older adults, especially people with mild to moderate memory difficulties, and the people who support them. A family member may know who appears in a photograph, where an object belongs and which routine is familiar. That knowledge is often scattered across albums, messages and handwritten lists. A generic game cannot use it, and a reminder alone does not tell a family whether someone asked for help.

The proposed solution connects a caregiver-managed memory book to a simpler patient interface. A caregiver adds a person once. The patient can then revisit the portrait, practise recognition and ask the assistant about familiar people. A scheduled activity can generate a response or an alert visible to the care team.

Objectives are to reduce navigation and recall demands, support participation in daily routines, give families a shared view of activity and limit access to the correct patient. Primary users are older adults and family caregivers. Other authorized helpers can have narrower editing or viewing rights. A household could use the application for a morning schedule or a shared reminiscence session. A supervised community demonstration could use fictional data to teach caregivers how to organize an album.

These are intended social benefits. The repository does not demonstrate improved cognition, medication adherence or reduced caregiver workload in a clinical study. An alert needs a reachable caregiver. The application is not an emergency dispatch or diagnostic service.

## 2. Complete feature list

### 2.1 Caregiver and shared workflows

| Feature and state | How to use it | Purpose and observable result |
|---|---|---|
| Account access · implemented | Register or sign in, select a patient and sign out when finished. | A token identifies the caller. The patient selector scopes dashboards and edits. |
| Patient administration · implemented | Create a profile with a name, preferred language, timezone and optional personal details. Edit from Patient. | The creator receives owner access. The timezone determines the local day. |
| Care team · implemented | An owner grants an existing account access, edits relationship, primary status and alert preference, or revokes a grant. | Owners administer access, editors manage care and viewers read permitted data. The last owner is protected. |
| Device management · implemented | An owner or editor creates a short-lived code. Enter it in Patient login. List devices and revoke a device when necessary. | The patient can return without typing a caregiver password. Revocation invalidates device access. |
| Memory book · implemented | Add people with familiar names and relationships, places, personal objects with usual locations and dated events. Link events to people, objects and a place. Edit the inclusion flag. | Structured facts provide the gallery, clues and recall questions. Review inclusion separately from permission to share information with a provider. |
| Photos and sound · implemented | Edit an entry, attach or remove a photo. Add audio and continuation text to an event. | The browser prepares media for the server. Patients can recognize faces and replay eligible clips. |
| Reminder management · implemented | In Daily Care choose a category, time and daily, weekly or one-off recurrence. Edit, deactivate or remove a schedule. Review occurrences and responses. | Medicine, water, appointments, movement, cognitive activities and meals share one scheduling model. |
| Follow-up · implemented | Respond to a due occurrence or let the scheduler process it. Open Alerts, filter by state, inspect a record and resolve or dismiss it. | A request for help or repeated missed nudges can create an alert. Closure records the caregiver decision. |
| Overview and progress · implemented | Select a patient, examine today's summary, activity counts and open alerts, then choose a progress period. | Aggregates distinguish completed and abandoned games, accuracy, reaction time and activity trends. These are engagement measures. |
| Connection feedback · partial | Watch the sync indicator, reconnect and retry a failed request. | The client signals offline or syncing states. There is no general offline edit queue. |
| Browser push · conditional | Configure Web Push, grant permission and subscribe. Tap a notification to reopen the application. Unsubscribe to stop it. | A service worker shows a generic update without putting health details in the notification. Delivery depends on browser and network. |
| Assistant · conditional | Start or reopen a conversation, type a message, review the reply and close the thread. A caregiver can choose a patient context. | Conversation storage works independently of a real model. Live answers require OpenRouter. |
| Speech · conditional | Allow microphone access, record speech, review transcription and play an assistant reply when supported. | Sarvam supports server voice operations. Device speech guidance and saved audio are separate paths. |

### 2.2 Patient workflows

1. **Today.** After pairing, check the preferred name, local date and time and next reminder. Choose Happy, Calm or Tired for a suggestion. The mood is a UI choice, not an inferred condition.
2. **My routine.** Review the timed day, tick a local task or open a scheduled game. The fictional daily plan adds example activities. A local tick is distinct from sending a reminder response to the server. Done, postpone and help map to `TAKEN`, `REMIND_LATER` and `NEED_HELP`.
3. **My memories, My family and My music.** Browse People, Stories, Places and Things. The gallery selects a populated category and supports retry. Family filters to people. Music lists events with clips. A spoken label can use a device voice when a recording is absent.
4. **Games.** Choose a game and an available level, or use the suggested activity. Ask for a hint, pause and resume, skip supported steps or leave. Leaving Games ends the active round. A completed game prompts a short break. The local demo allows immediate dismissal. Outside demo mode the patient UI applies a two-minute wait. This is a browser-side restriction.
5. **Talk to Nivaara and Help.** Ask a question or use the direct caregiver alert. The alert creates or reuses a high-priority open request. It does not dial a phone number.
6. **Settings.** Choose a language, appearance, text size, motion, guidance, simple mode and favourite game. Simple mode reduces visible choices. Preferences remain in that browser.

### 2.3 Games and content

| Game | Interaction | What it practises |
|---|---|---|
| Memory Match | Turn over two cards and find matching images. | Visual recognition and location recall |
| Memory Timeline | Select dated memories in chronological order. | Sequencing familiar events |
| Reveal & Remember | Uncover a picture and identify the subject. | Recognition with progressively more context |
| Family Member Recognition | Look at a portrait and choose a familiar name or relationship. | Connecting names, faces and relationships |
| Match It | Collect the items needed for an activity across three shuffled scenes. Levels ask for two of four, three of five or three of eight. | Everyday associations and selection |
| Speak & Recall | Respond to a picture, familiar phrase or audio prompt. Use the available spoken or manual controls. | Supported verbal recall |

**Scope.** The seeded catalog has 14 codes. Six activities are exposed in the patient game menu. The demo guide describes 20 ready levels for the seeded library. Readiness depends on the profile. The current Match It UI builds its own scenes in `MatchIt.tsx`. The server also has a separate matching generator. Do not assume a local scene produces the same server history as a session round.

## 3. Technology stack

| Layer | Technology and source | Why it is used |
|---|---|---|
| Browser | React 19, React DOM 19, React Router DOM 7, TypeScript 6 | Components share state through hooks and context. Types describe API data. Routes isolate caregiver screens. |
| Build and design | Vite 8, React plugin, Oxlint, npm lockfile, CSS, Lucide React, Fontsource Variable Playfair Display and Source Sans 3 | Local development, static builds, linting, labeled icons and readable typography. See `nivara-frontend/package.json`. |
| Patient resources | Eight JSON dictionaries, Intl, local storage, media and speech browser APIs, service worker | Translate controls, format dates, retain device preferences, record audio and display push updates. |
| Server | Java 25, Maven wrapper, Spring Boot 4.1.1, Spring MVC, Bean Validation, Jackson | Bind JSON or multipart requests, validate records, run services and serialize responses. See `nivara-backend/pom.xml`. |
| Persistence | PostgreSQL, JDBC driver, Spring Data JPA, Hibernate, JdbcTemplate, Flyway | Relational constraints, transaction boundaries, specialized SQL for media and delivery, ordered schema changes. |
| Identity | Spring Security OAuth2 resource server, HS256 JWT, BCrypt, role and patient access checks | Verify bearer tokens and password hashes and restrict access per patient. The resource server validates locally issued tokens. |
| Optional providers | OpenRouter chat completions, Sarvam speech, VAPID Web Push | Language generation, transcription, playback and background notifications. No external provider is needed for the default demo. |
| Tests and automation | Spring Boot tests, JUnit, Zonky embedded PostgreSQL 2.1.0, Node test runner, GitHub Actions | Exercise actual SQL, HTTP behavior, provider stubs and browser support functions. |
| Hosting | Vite development server and executable Spring Boot application | Local execution is documented. No specific production host or completed deployment is established by this checkout. |

## 4. System architecture

The application is a browser client and a modular Spring application sharing a PostgreSQL database. The scheduler runs inside the backend. API clients never need direct database access.

```mermaid
flowchart LR
  C[Caregiver browser] --> F[React interface]
  P[Paired patient browser] --> F
  F -->|HTTP JSON or audio| S[Spring Security]
  S --> A[MVC controllers]
  A --> D[Patient access and domain services]
  D --> R[JPA repositories and JDBC]
  R --> DB[(PostgreSQL)]
  M[Flyway migrations] --> DB
  T[Reminder scheduler] --> D
  D --> X[Assistant and tool executor]
  X -->|Authorized reads| R
  X -->|Optional| L[OpenRouter]
  X -->|Optional| V[Sarvam]
  W[Push worker] --> DB
  W --> B[Browser push service]
  B --> SW[Service worker]
  SW --> F
```

### Data flow for a personalized game

```mermaid
sequenceDiagram
  participant C as Caregiver
  participant API as Spring API
  participant DB as PostgreSQL
  participant P as Patient browser
  C->>API: Save relative and permitted portrait
  API->>DB: Check access and write subject and photo
  P->>API: Request gallery and game library
  API->>DB: Load eligible content for paired patient
  API-->>P: Entries and level requirements
  P->>API: Start session with code and difficulty
  API->>DB: Store deck and private answers
  API-->>P: Question and revision
  loop While playing
    P->>API: Action with current revision
    API->>DB: Validate and update round
    API-->>P: Next view or completion
  end
  C->>API: Request progress
  API->>DB: Aggregate recorded results
  API-->>C: Range summary
```

A second path begins with a recurring reminder. The service determines the patient's local day, materializes occurrences, records responses and advances unanswered items. The patient page polls about every ten seconds. The normal scheduler delay is one minute and the nudge interval is 15 minutes. The isolated demo shortens these to five and thirty seconds. Push delivery is separate from polling.

## 5. AI implementation

### Conversation lifecycle

1. `AssistantController` accepts a conversation start or message. `AssistantContextResolver` determines the role and permitted patient. `ConversationService` loads an owned thread. The caller cannot obtain patient access by typing a name into a prompt.
2. `AssistantService` includes up to 20 recent messages, including the current one. `SystemPrompts` distinguishes patient and caregiver modes. The patient style is reassuring. The instructions discourage guessing facts, exposing identifiers and making the person feel tested. The preferred name can be used when present.
3. `AssistantToolRegistry.toolsFor` supplies mode-appropriate definitions and argument schemas. `AssistantResponder.respond` sends context, history and available tools via the configured client. `OpenRouterLlmClient` uses the HTTPS OpenRouter API. The default model selector `openrouter/free` can choose different tool-capable models. There is no fixed trained NIVARA model.
4. A tool request returns to `ToolExecutor`. It validates the requested operation, arguments, mode and patient access. The model receives the result and can compose a grounded reply. Tools requiring confirmation are refused because the confirmation workflow is incomplete.
5. The service records the exchange. `ConversationPanel` in `AssistantPage.tsx` presents the answer and conversation history. Speech playback is a separate request for an authorized message.

| Registered tool | Information retrieved |
|---|---|
| `get_people` | Familiar people, relationships and names |
| `search_memories` | Events filtered by dates, text and linked people |
| `get_today_reminders` | Today's scheduled care |
| `get_next_reminder` | Upcoming and already due items |
| `get_daily_summary` | A care-team summary for a day |
| `get_alerts` | Care-team alerts |

For example, a question about the next activity can trigger `get_next_reminder`. The tool resolves the patient from authorized context, returns the schedule and lets the model phrase the answer. A missing result should be acknowledged. This is structured retrieval through tools. `SearchMemoriesTool` uses case-insensitive substring and date filters. No embedding model, vector database, fine-tuning pipeline or clinical prediction algorithm was found.

### Boundaries and failure handling

- Defaults in `application.properties` select a placeholder language client and disabled speech. Live mode requires explicit configuration. The standalone `qwen_chat.py` calls Amazon Bedrock through boto3 with `qwen.qwen3-32b-v1:0`. It is an experiment outside the Spring application.
- Default generation settings are temperature 0.2 and 800 output tokens. The responder allows four tool rounds, at most five calls per round and a final answer attempt without tools. Tool output is bounded at 12,000 characters and reply text at 4,000 characters. The exchange budget is 60 seconds with a 30-second request timeout.
- Model failures can return a fallback marked `fallback`. A configured provider may receive personal text and tool results. Prompt rules cannot guarantee factual accuracy. Review sensitive advice with a human and check the underlying schedule before relying on a generated reply.
- `VoiceService` and `SarvamSpeechClient` handle audio separately. Default recognition is `saaras:v4`, synthesis is `bulbul:v3` with speaker `shubh` and pace 0.9. The client uploads multipart audio, receives a transcript and can request MPEG audio for a reply. The server accepts recordings from 1 KiB to 2 MiB subject to format checks. Missing permissions or services leave manual text available.

### Personalization without a model

`PlaySessionService.recommend` filters for playable games and considers up to five recent completed rounds for the selected code. It averages each round's correct fraction. With no history it targets level one. Below 50% accuracy or an average of at least two hints per round lowers the target by one. Otherwise accuracy of at least 80% raises it by one. The closest available level wins. The service stores the reason and `photo-rules-v1` recommendation for one day.

`DeviceHome.tsx` combines the suggestion with mood and favourite. Tired prioritizes Reveal & Remember or Match It. Happy tries the favourite or Memory Match. Calm can lead to Memory Timeline. Simple mode, tiredness or a change of game starts gently at level one. This combination of explicit user choice, familiar content, recent help needs and authorized retrieval is the adaptive behavior a reviewer can demonstrate without claiming machine learning.

## 6. Component-wise implementation

Paths below are relative to `nivara-frontend/src/` for React and `nivara-backend/src/main/java/com/sih/nivara/` for Java. Section 8 maps each controller to its operations.

| Component and files | Inputs, logic and outputs |
|---|---|
| Browser bootstrap · `main.tsx`, `App.tsx`, `LoginPage.tsx`, `AppNav.tsx` | The URL and login state select the caregiver router or device home. The navigation shell connects pages and patient selection. |
| Session and context · `auth/AuthContext.tsx`, `auth/PatientContext.tsx`, `PatientSelector.tsx`, `usePatientData.ts` | Authentication state and a selected patient drive patient-specific loads. Check the selection before interpreting an empty list. |
| Transport · `api/client.ts`, `endpoints.ts`, `types/api.ts` | `send` attaches the bearer token and reports sync state. `request` parses JSON or a 204. `postForm` handles audio and `getBlob` reads playback. `ApiError` carries HTTP status. |
| Authorization · `SecurityConfig.java`, `JwtTokenService.java`, `AccountJwtAuthenticationConverter.java`, `PatientAccessService.java` | Verify signed tokens, resolve users and device state, then enforce a minimum access level for the requested patient. `AuthService.register` and `login` handle account credentials. |
| Device pairing · `DeviceControls.tsx`, `DeviceHome.tsx`, `PatientDeviceService.java`, `DeviceSessionValidator.java` | `pair` exchanges a code for device credentials. `refresh` renews the access token near expiry and reads patient and daily care. Invalid authorization clears the pairing. `forget` removes the local association. |
| Patient management · `PatientPage.tsx`, `PatientAdmin.tsx`, `PatientController.java`, `PatientCaregiverController.java` | Profile and assignment forms become validated request records. Services check access, save profile or grant and map entities to public responses. |
| Memory authoring · `MemoryBook.tsx`, `PersonService.java`, `PlaceService.java`, `PersonalObjectService.java`, `MemoryService.java` | Structured input becomes patient-owned rows. Event links use selected references. The book supplies the play library and authorized searches. |
| Media · `GamePhoto.tsx`, `SongClip.tsx`, `GamePhotoController.java`, `MemorySongController.java`, `PlayLibrary.load` | A subject UUID and current identity select authorized JPEG data. Event samples and continuation text provide clips. `MemoryGallery` filters entries by kind and renders pictures and listening controls. |
| Patient preferences · `patientPreferences.tsx`, `usePatient.ts`, `DeviceHome.tsx` | `Preferences` loads saved choices. `usePatient` provides translation, locale and speech functions. `checkMood` chooses a suggestion and `go` changes screens. |
| Daily plan · `DailyPlan.tsx`, `DeviceHome.tsx` | Merge activities and game slots for the local day. `checkTask` writes a day and device specific list. `answer` posts a real occurrence response. `startBreak` saves the local end time. |
| Scheduling · `DailyCarePage.tsx`, `ReminderForm.tsx`, `ReminderService.java`, `ReminderSchedule.java`, `ReminderScheduler.run` | A reminder definition and timezone determine applicable dates. The scheduled worker processes unanswered occurrences and escalations. Response history is independent of future schedule edits. |
| Alerts · `AlertsPage.tsx`, `AlertDetailPage.tsx`, `AlertService.java` | `raiseForOccurrence` and `requestHelp` produce actionable records. `close` applies the selected outcome and caller. |
| Analytics · `OverviewPage.tsx`, `ProgressPage.tsx`, `charts.tsx`, `DashboardService.java` | `summary`, `dailySummary` and `progress` transform patient-scoped reminders, results and alerts into cards, time windows and chart inputs. |
| Interactive play · `PatientGames.tsx`, `PlayController.java`, `PlayGenerator.java`, `PlaySessionService.java` | The library reports missing content. `start` creates a deck. `act` processes revisioned input. The server returns the current view without exposing the answer key. Match It calls the browser finish handler separately. |
| Other game APIs · `PatientDecks.java`, `PatientGameController.java`, `GameGeneratorFactory.java`, `GameResultSubmitService.java` | The patient deck API handles a whole list of answers. The caregiver generation API dispatches to individual generators. Keep these contracts separate from interactive session actions. |
| Results · `GameResultService.record`, `GameResultController.java`, `GameResultSubmitController.java` | Accept a result and optional answer detail, protect result identity and expose saved summaries to authorized readers. |
| Conversation · `AssistantPage.tsx`, `AssistantService.java`, `ConversationService.java`, `AssistantResponder.java` | A user message and scoped history lead to authorized retrieval, provider or fallback text and a persisted exchange. See section 5. |
| Voice · `MicButton.tsx`, `useRecorder.ts`, `AudioUploads.java`, `VoiceService.java`, `SarvamSpeechClient.java` | Browser audio becomes a checked multipart file. Transcription returns editable text. Playback returns audio bytes. |
| Push · `PushControl.tsx`, `BrowserPushController.java`, `BrowserPushWorker.java`, `public/push.js` | Permission and endpoint registration allow the scheduled worker to send an update. Receipts track delivery attempts by subscription and event. A notification click opens the worker scope. |

## 7. Database design

Flyway applies the following migrations in version order. Hibernate validates the result and open-in-view is disabled. Most business entities use internal numeric IDs for joins and UUIDs for external references. Some tables use composite keys or codes. Version fields support optimistic updates. A deletion timestamp allows a row to be retained while eligible queries exclude it.

- `V1__create_accounts_and_caregiver_access.sql`
- `V2__create_personal_memory_tables.sql`
- `V3__create_games_and_results.sql`
- `V4__add_generated_games_to_catalog.sql`
- `V5__create_reminders_and_alerts.sql`
- `V6__patient_devices_and_help_alerts.sql`
- `V7__create_assistant_conversations_and_messages.sql`
- `V8__patient_game_rounds.sql`
- `V9__browser_push.sql`
- `V10__game_photos.sql`
- `V11__event_game_photos.sql`
- `V12__memory_song_clips.sql`

### Entity relationships

The diagram shows the main business relationships. Creator, reviewer and optional answer-source references are omitted from the drawing for readability. The dictionary below includes their fields.

```mermaid
erDiagram
  app_users ||--o{ patient_caregivers : joins
  patients ||--o{ patient_caregivers : has
  app_users o|--o| patients : signs_in
  patients ||--o{ patient_devices : pairs
  patients ||--o{ people : knows
  patients ||--o{ places : visits
  patients ||--o{ personal_objects : owns
  patients ||--o{ memories : recalls
  places o|--o{ memories : locates
  memories ||--o{ memory_people : includes
  people ||--o{ memory_people : appears
  memories ||--o{ memory_objects : includes
  personal_objects ||--o{ memory_objects : appears
  memories ||--o| memory_song_clips : has
  patients ||--o{ game_photos : owns
  patients ||--o{ patient_game_rounds : plays
  patients ||--o{ game_recommendations : receives
  games ||--o{ game_recommendations : suggests
  patients ||--o{ game_results : records
  games ||--o{ game_results : identifies
  game_recommendations o|--o{ game_results : informs
  game_results ||--o{ game_result_answers : details
  patients ||--o{ reminders : schedules
  reminders ||--o{ reminder_occurrences : produces
  reminder_occurrences o|--o{ alerts : triggers
  patients ||--o{ alerts : receives
  app_users ||--o{ assistant_conversations : owns
  patients o|--o{ assistant_conversations : concerns
  assistant_conversations ||--o{ assistant_messages : orders
  app_users ||--o{ browser_push : subscribes
  patient_devices o|--o{ browser_push : associates
  browser_push ||--o{ push_receipts : tracks
```

### Field dictionary

Each row lists the application columns and SQL types after V12. Consult the migration files for precise defaults, indexes, check constraints and deletion rules. Flyway maintains its own schema history.

| Table | Role | Columns |
|---|---|---|
| `app_users` | Login identities and account status | `id BIGINT`, `uuid UUID`, `full_name VARCHAR(120)`, `email VARCHAR(254)`, `phone VARCHAR(16)`, `password_hash VARCHAR(255)`, `role VARCHAR(20)`, `preferred_language VARCHAR(10)`, `is_enabled BOOLEAN`, `last_login_at TIMESTAMPTZ`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ` |
| `patients` | Patient profile and time zone | `id BIGINT`, `uuid UUID`, `user_account_id BIGINT`, `full_name VARCHAR(120)`, `preferred_name VARCHAR(60)`, `birth_year SMALLINT`, `cognitive_stage VARCHAR(20)`, `preferred_language VARCHAR(10)`, `timezone VARCHAR(40)`, `created_by_user_id BIGINT`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`, `deleted_at TIMESTAMPTZ`, `version BIGINT` |
| `patient_caregivers` | Care team permissions | `id BIGINT`, `patient_id BIGINT`, `caregiver_user_id BIGINT`, `relationship VARCHAR(30)`, `access_level VARCHAR(10)`, `is_primary BOOLEAN`, `receives_alerts BOOLEAN`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ` |
| `people` | Familiar people | `id BIGINT`, `uuid UUID`, `patient_id BIGINT`, `full_name VARCHAR(120)`, `called_as VARCHAR(60)`, `relationship VARCHAR(30)`, `relationship_label VARCHAR(60)`, `description TEXT`, `include_in_games BOOLEAN`, `created_by_user_id BIGINT`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`, `deleted_at TIMESTAMPTZ`, `version BIGINT` |
| `places` | Known locations | `id BIGINT`, `uuid UUID`, `patient_id BIGINT`, `name VARCHAR(120)`, `place_type VARCHAR(30)`, `description TEXT`, `include_in_games BOOLEAN`, `created_by_user_id BIGINT`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`, `deleted_at TIMESTAMPTZ`, `version BIGINT` |
| `personal_objects` | Objects and usual locations | `id BIGINT`, `uuid UUID`, `patient_id BIGINT`, `name VARCHAR(120)`, `category VARCHAR(30)`, `usual_location VARCHAR(200)`, `description TEXT`, `include_in_games BOOLEAN`, `created_by_user_id BIGINT`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`, `deleted_at TIMESTAMPTZ`, `version BIGINT` |
| `memories` | Dated events | `id BIGINT`, `uuid UUID`, `patient_id BIGINT`, `title VARCHAR(150)`, `description TEXT`, `memory_type VARCHAR(30)`, `occurred_on DATE`, `time_of_day VARCHAR(10)`, `place_id BIGINT`, `language_code VARCHAR(10)`, `source VARCHAR(20)`, `recorded_by_user_id BIGINT`, `include_in_games BOOLEAN`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`, `deleted_at TIMESTAMPTZ`, `version BIGINT` |
| `memory_people` | People in an event | `memory_id BIGINT`, `person_id BIGINT`, `created_at TIMESTAMPTZ` |
| `memory_objects` | Objects in an event | `memory_id BIGINT`, `object_id BIGINT`, `created_at TIMESTAMPTZ` |
| `games` | Game definitions and difficulty bounds | `id BIGINT`, `code VARCHAR(50)`, `name VARCHAR(100)`, `description TEXT`, `cognitive_domain VARCHAR(30)`, `content_source VARCHAR(20)`, `personalization_type VARCHAR(20)`, `min_content_items SMALLINT`, `min_difficulty SMALLINT`, `max_difficulty SMALLINT`, `is_active BOOLEAN`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ` |
| `game_recommendations` | Saved suggestions | `id BIGINT`, `uuid UUID`, `patient_id BIGINT`, `game_id BIGINT`, `cognitive_domain VARCHAR(30)`, `recommended_difficulty SMALLINT`, `reason TEXT`, `confidence NUMERIC(4,3)`, `model_version VARCHAR(50)`, `status VARCHAR(20)`, `valid_until TIMESTAMPTZ`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`, `version BIGINT` |
| `game_results` | Round outcomes | `id BIGINT`, `uuid UUID`, `patient_id BIGINT`, `game_id BIGINT`, `recommendation_id BIGINT`, `cognitive_domain VARCHAR(30)`, `difficulty_level SMALLINT`, `status VARCHAR(20)`, `started_at TIMESTAMPTZ`, `completed_at TIMESTAMPTZ`, `duration_ms INTEGER`, `score INTEGER`, `max_score INTEGER`, `total_questions SMALLINT`, `correct_answers SMALLINT`, `mistakes SMALLINT`, `answer_attempts SMALLINT`, `hints_used SMALLINT`, `avg_reaction_time_ms INTEGER`, `accuracy NUMERIC(5,2)`, `played_offline BOOLEAN`, `language_code VARCHAR(10)`, `created_at TIMESTAMPTZ` |
| `game_result_answers` | Question details | `id BIGINT`, `game_result_id BIGINT`, `question_number SMALLINT`, `question_type VARCHAR(40)`, `memory_id BIGINT`, `person_id BIGINT`, `place_id BIGINT`, `object_id BIGINT`, `is_correct BOOLEAN`, `attempts SMALLINT`, `reaction_time_ms INTEGER`, `hint_used BOOLEAN`, `answered_at TIMESTAMPTZ` |
| `reminders` | Schedule definitions | `id BIGINT`, `uuid UUID`, `patient_id BIGINT`, `category VARCHAR(30)`, `title VARCHAR(150)`, `instructions TEXT`, `scheduled_time TIME`, `repeat_type VARCHAR(10)`, `repeat_days VARCHAR(27)`, `one_off_date DATE`, `escalate_after_missed SMALLINT`, `is_active BOOLEAN`, `effective_from TIMESTAMPTZ`, `created_by_user_id BIGINT`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`, `deleted_at TIMESTAMPTZ`, `version BIGINT` |
| `reminder_occurrences` | Individual due items | `id BIGINT`, `uuid UUID`, `reminder_id BIGINT`, `patient_id BIGINT`, `scheduled_at TIMESTAMPTZ`, `local_date DATE`, `notified_at TIMESTAMPTZ`, `response_status VARCHAR(20)`, `response_type VARCHAR(20)`, `responded_at TIMESTAMPTZ`, `nudge_count SMALLINT`, `escalated_at TIMESTAMPTZ`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`, `version BIGINT` |
| `alerts` | Care team follow-up | `id BIGINT`, `uuid UUID`, `patient_id BIGINT`, `reminder_occurrence_id BIGINT`, `alert_type VARCHAR(30)`, `category VARCHAR(30)`, `severity VARCHAR(10)`, `title VARCHAR(200)`, `message TEXT`, `status VARCHAR(20)`, `resolved_at TIMESTAMPTZ`, `resolved_by_user_id BIGINT`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`, `version BIGINT` |
| `patient_devices` | Pairing and revocation | `id BIGINT`, `uuid UUID`, `patient_id BIGINT`, `label VARCHAR(60)`, `created_by_user_id BIGINT`, `pairing_code_hash VARCHAR(64)`, `pairing_expires_at TIMESTAMPTZ`, `secret_hash VARCHAR(64)`, `paired_at TIMESTAMPTZ`, `last_used_at TIMESTAMPTZ`, `revoked_at TIMESTAMPTZ`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`, `version BIGINT` |
| `assistant_conversations` | Owned threads | `id BIGINT`, `uuid UUID`, `owner_user_id BIGINT`, `patient_id BIGINT`, `mode VARCHAR(20)`, `language_code VARCHAR(10)`, `status VARCHAR(10)`, `closed_at TIMESTAMPTZ`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`, `version BIGINT` |
| `assistant_messages` | Ordered conversation turns | `id BIGINT`, `uuid UUID`, `conversation_id BIGINT`, `sequence_number INTEGER`, `sender VARCHAR(20)`, `sender_user_id BIGINT`, `content TEXT`, `generated_by VARCHAR(100)`, `created_at TIMESTAMPTZ` |
| `patient_game_rounds` | Temporary round state | `uuid UUID`, `patient_id BIGINT`, `started_at TIMESTAMPTZ`, `payload TEXT`, `hints INTEGER`, `submission TEXT`, `interactive BOOLEAN` |
| `browser_push` | Browser endpoints | `id BIGSERIAL`, `account_id BIGINT`, `device_uuid UUID`, `endpoint VARCHAR(2048)`, `created_at TIMESTAMPTZ` |
| `push_receipts` | Event deduplication | `subscription BIGINT`, `event_key TEXT`, `sent_at TIMESTAMPTZ` |
| `game_photos` | Patient JPEG media | `patient_id BIGINT`, `subject_uuid UUID`, `jpeg BYTEA` |
| `memory_song_clips` | Event audio and prompt | `memory_id bigint`, `samples bytea`, `continuation varchar(160)` |

### Storage behavior

- `game_subjects` is a view over non-deleted people, places, personal objects and memories. Photos use the patient and subject UUID together. The view supplies inclusion metadata. JPEG payloads are limited to 1 MiB. Song clips attach to memory IDs and store samples and continuation text.
- The game round payload stores serialized state including private answers. The server updates revisions and hint counts, saves terminal outcomes and limits round lifetime to 24 hours. Results and per-question details are separate from temporary game state.
- Reminder definitions hold wall-clock times and recurrence. Each occurrence stores a local date, scheduled instant, nudge and response state. A help alert can exist without an occurrence. Messages use sequence numbers inside a conversation.
- Patient account rows can omit email and password under the role constraints in V6. Pairing codes and device secrets are represented by hashes in the database. Browser-held device credentials are sensitive. Protect the browser profile and revoke lost devices.
- Browser-specific storage includes `nivara.device`, patient preferences, break timing and daily checklist state. Clearing browser data can remove these without deleting the caregiver's database records.

## 8. API documentation

The 91 method and path combinations below are grouped by 28 controller classes. The account and device sign-in endpoints issue different identities. Use the device token for patient routes. For an end-to-end example, create a patient, add a person, upload the portrait using the returned person UUID, issue and redeem a pairing code, then read the gallery with the resulting patient token.

### Reading the reference

The development API base is `http://localhost:8080`. The inventory covers the annotated application controllers. Framework error routing and discovery metadata are outside the business API. Replace brace parameters with returned IDs or codes. Use `Content-Type: application/json` except for transcription. Send `Authorization: Bearer <access-token>` on protected calls. Never embed service credentials in frontend code.

**Access.** Public routes need no bearer token. Device means a paired patient token. Team means a caregiver or permitted administrative caller with patient access where applicable. Both means an authenticated identity accepted by the route, with conversation ownership or subscription checks. A viewer can normally read, an editor can change care data and an owner administers grants. Check the named controller for operation-specific checks. Login and pairing use a per-source failure throttle.

**Examples.** Each line gives a method and path, example query values where relevant, controller operation, request and response. JSON fragments show representative fields and omit optional or additional properties. Angle-bracket values stand for caller-supplied identifiers, encoded media, generated tokens or values returned by a previous call. They contain no credentials. Collection examples show one item. Obtain actual choices and revisions from the current session. A dash indicates no body.


#### AssistantController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `POST /api/assistant/conversations` | Both · start (`start`) | `ConversationStartRequest` `{"languageCode":"en"}` | `ConversationResponse` `{"uuid":"<uuid>","mode":"PATIENT","patientUuid":"<patientUuid>","patientName":"Lakshmi Rao"}` |
| `GET /api/assistant/conversations` | Both · list (`list`) | `—` | `List<ConversationResponse>` `[{"uuid":"<uuid>","mode":"PATIENT","patientUuid":"<patientUuid>","patientName":"Lakshmi Rao"}]` |
| `GET /api/assistant/conversations/{conversationUuid}` | Both · Read a thread and messages (`get`) | `—` | `ConversationDetailResponse` `{"conversation":{"uuid":"<uuid>"},"messages":[]}` |
| `POST /api/assistant/conversations/{conversationUuid}/messages` | Both · Send a message and receive a reply (`send`) | `MessageRequest` `{"content":"What is next today?"}` | `MessageExchangeResponse` `{"conversationUuid":"<uuid>","userMessage":{"content":"What is next today?"},"reply":{"content":"<reply>"}}` |
| `POST /api/assistant/conversations/{conversationUuid}/close` | Both · close (`close`) | `—` | `ConversationResponse` `{"uuid":"<uuid>","mode":"PATIENT","patientUuid":"<patientUuid>","patientName":"Lakshmi Rao"}` |

#### AssistantVoiceController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `POST /api/assistant/conversations/{conversationUuid}/transcriptions` | Both · Convert microphone audio to text (`transcribe`) | `multipart/form-data, audio=<file>` | `TranscriptionResponse` `{"transcript":"What is next today?","languageCode":"en","detectedLanguageCode":"<detectedLanguageCode>"}` |
| `GET /api/assistant/conversations/{conversationUuid}/messages/{messageUuid}/speech` | Both · Synthesize one reply (`speech`) | `—` | `byte[]` `audio/mpeg bytes` |

#### AlertController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `GET /api/patients/{patientUuid}/alerts?status=OPEN` | Team · List records for the selected patient (`findByPatient`) | `—` | `List<AlertResponse>` `[{"uuid":"<uuid>","patientUuid":"<patientUuid>","reminderOccurrenceUuid":null,"alertType":"HELP_REQUEST","status":"OPEN"}]` |
| `GET /api/alerts/{uuid}` | Team · Read one record (`findByUuid`) | `—` | `AlertResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","reminderOccurrenceUuid":null,"alertType":"HELP_REQUEST","status":"OPEN"}` |
| `PUT /api/alerts/{uuid}/resolve` | Team · resolve (`resolve`) | `—` | `AlertResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","reminderOccurrenceUuid":null,"alertType":"HELP_REQUEST","status":"RESOLVED"}` |
| `PUT /api/alerts/{uuid}/dismiss` | Team · dismiss (`dismiss`) | `—` | `AlertResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","reminderOccurrenceUuid":null,"alertType":"HELP_REQUEST","status":"DISMISSED"}` |

#### AuthController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `POST /api/auth/register` | Public · register (`register`) | `RegisterRequest` `{"fullName":"Demo Caregiver","email":"<email>","password":"<password>","preferredLanguage":"en"}` | `AccountResponse` `{"uuid":"<uuid>","fullName":"Demo Caregiver","email":"<email>","phone":"<phone>"}` |
| `POST /api/auth/login` | Public · login (`login`) | `LoginRequest` `{"email":"<email>","password":"<password>"}` | `TokenResponse` `{"accessToken":"<token>","tokenType":"Bearer","expiresAt":"2026-01-12T06:00:00Z","account":{}}` |
| `GET /api/auth/me` | Both · Read signed-in identity (`me`) | `—` | `AccountResponse` `{"uuid":"<uuid>","fullName":"Demo Caregiver","email":"<email>","phone":"<phone>"}` |

#### BrowserPushController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `GET /api/push` | Both · Read browser push key (`config`) | `—` | `Map<String,String>` `{"publicKey":"<public-key>"}` |
| `POST /api/push/unsubscribe` | Both · unsubscribe (`unsubscribe`) | `Subscription` `{"endpoint":"<browser-endpoint>"}` | `204, empty` |
| `POST /api/push` | Both · subscribe (`subscribe`) | `Subscription` `{"endpoint":"<browser-endpoint>"}` | `204, empty` |

#### DashboardController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `GET /api/patients/{patientUuid}/dashboard` | Team · summary (`summary`) | `—` | `DashboardSummaryResponse` `{"patient":{"fullName":"Lakshmi Rao"},"openAlerts":[]}` |
| `GET /api/patients/{patientUuid}/progress?range=7` | Team · progress (`progress`) | `—` | `ProgressResponse` `{"rangeDays":7,"gamesCompleted":2,"gamesAbandoned":0,"averageAccuracy":"<averageAccuracy>"}` |
| `GET /api/patients/{patientUuid}/daily-summary?date=2026-01-12` | Team · daily summary (`dailySummary`) | `—` | `DailySummaryResponse` `{"date":"2026-01-12","dailyActivity":{},"upcomingAppointments":"<upcomingAppointments>","summaryLines":[]}` |

#### GameController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `GET /api/games` | Team · find active (`findActive`) | `—` | `List<GameResponse>` `[{"code":"MEMORY_MATCH","name":"Memory Match","description":"A morning outdoors","cognitiveDomain":"<cognitiveDomain>"}]` |
| `GET /api/games/{code}` | Team · find by code (`findByCode`) | `—` | `GameResponse` `{"code":"MEMORY_MATCH","name":"Memory Match","description":"A morning outdoors","cognitiveDomain":"<cognitiveDomain>"}` |

#### GamePhotoController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `PUT /api/patients/{patient}/photos/{subject}` | Team · Save a JPEG (`save`) | `Photo` `{"jpeg":"<base64-jpeg>"}` | `204, empty` |
| `DELETE /api/patients/{patient}/photos/{subject}` | Team · Remove media (`remove`) | `—` | `204, empty` |
| `GET /api/patients/{patient}/photos` | Team · list (`list`) | `—` | `List<UUID>` `["<uuid>"]` |
| `GET /api/patients/{patient}/photos/{subject}` | Team · view (`view`) | `—` | `Photo` `{"jpeg":"<base64-jpeg>"}` |
| `GET /api/me/photos/{subject}` | Device · Read eligible patient image (`ownPhoto`) | `—` | `Photo` `{"jpeg":"<base64-jpeg>"}` |

#### GameResultController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `POST /api/patients/{patientUuid}/game-results` | Team · Record or replay a result (`record`) | `GameResultCreateRequest` `{"uuid":"<uuid>","gameCode":"MEMORY_MATCH","difficultyLevel":1,"status":"COMPLETED","startedAt":"2026-01-12T05:00:00Z","completedAt":"2026-01-12T05:01:00Z","durationMs":60000,"score":4,"maxScore":4,"totalQuestions":4,"correctAnswers":4,"mistakes":0,"answerAttempts":4,"hintsUsed":0,"playedOffline":false,"languageCode":"en"}` | `GameResultResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","game":{"code":"MEMORY_MATCH"},"cognitiveDomain":"<cognitiveDomain>"}` |
| `GET /api/patients/{patientUuid}/game-results` | Team · List records for the selected patient (`findByPatient`) | `—` | `List<GameResultSummaryResponse>` `[{"uuid":"<uuid>","patientUuid":"<patientUuid>","game":{"code":"MEMORY_MATCH"},"cognitiveDomain":"<cognitiveDomain>"}]` |
| `GET /api/game-results/{uuid}` | Team · Read one record (`findByUuid`) | `—` | `GameResultResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","game":{"code":"MEMORY_MATCH"},"cognitiveDomain":"<cognitiveDomain>"}` |

#### HealthController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `GET /api/health` | Public · Check API availability (`health`) | `—` | `String` `NIVARA backend is running` |

#### MemoryController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `POST /api/patients/{patientUuid}/memories` | Team · create (`create`) | `MemoryCreateRequest` `{"title":"Garden visit","description":"A morning outdoors","memoryType":"VISIT","occurredOn":"2026-01-12","languageCode":"en","includeInGames":true}` | `MemoryResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","title":"Garden visit","description":"A morning outdoors"}` |
| `GET /api/patients/{patientUuid}/memories` | Team · List records for the selected patient (`findByPatient`) | `—` | `List<MemoryResponse>` `[{"uuid":"<uuid>","patientUuid":"<patientUuid>","title":"Garden visit","description":"A morning outdoors"}]` |
| `GET /api/memories/{uuid}` | Team · Read one record (`findByUuid`) | `—` | `MemoryResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","title":"Garden visit","description":"A morning outdoors"}` |
| `PUT /api/memories/{uuid}` | Team · update (`update`) | `MemoryUpdateRequest` `{"title":"Garden visit","description":"A morning outdoors","memoryType":"VISIT","occurredOn":"2026-01-12","languageCode":"en","includeInGames":true}` | `MemoryResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","title":"Garden visit","description":"A morning outdoors"}` |

#### PatientCaregiverController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `GET /api/patients/{patientUuid}/caregivers` | Team · List records for the selected patient (`findByPatient`) | `—` | `List<PatientCaregiverResponse>` `[{"patientUuid":"<patientUuid>","caregiverUserUuid":"<caregiverUserUuid>","caregiverFullName":"<caregiverFullName>","relationship":"DAUGHTER"}]` |
| `POST /api/patients/{patientUuid}/caregivers` | Owner · grant (`grant`) | `CaregiverAssignmentRequest` `{"caregiverUserUuid":"<caregiverUserUuid>","relationship":"DAUGHTER","accessLevel":"VIEWER","primary":false,"receivesAlerts":true}` | `PatientCaregiverResponse` `{"patientUuid":"<patientUuid>","caregiverUserUuid":"<caregiverUserUuid>","caregiverFullName":"<caregiverFullName>","relationship":"DAUGHTER"}` |
| `PUT /api/patients/{patientUuid}/caregivers/{caregiverUuid}` | Owner · update (`update`) | `CaregiverAccessUpdateRequest` `{"accessLevel":"VIEWER","relationship":"DAUGHTER","primary":false,"receivesAlerts":true}` | `PatientCaregiverResponse` `{"patientUuid":"<patientUuid>","caregiverUserUuid":"<caregiverUserUuid>","caregiverFullName":"<caregiverFullName>","relationship":"DAUGHTER"}` |
| `DELETE /api/patients/{patientUuid}/caregivers/{caregiverUuid}` | Owner · Revoke access (`revoke`) | `—` | `204, empty` |

#### PatientController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `POST /api/patients` | Team · create (`create`) | `PatientCreateRequest` `{"fullName":"Lakshmi Rao","preferredName":"Lakshmi","preferredLanguage":"en","timezone":"Asia/Kolkata","relationship":"DAUGHTER"}` | `PatientResponse` `{"uuid":"<uuid>","fullName":"Lakshmi Rao","preferredName":"Lakshmi","birthYear":"<birthYear>"}` |
| `GET /api/patients` | Team · List accessible patients (`findAll`) | `—` | `List<PatientResponse>` `[{"uuid":"<uuid>","fullName":"Lakshmi Rao","preferredName":"Lakshmi","birthYear":"<birthYear>"}]` |
| `GET /api/patients/{uuid}` | Team · Read one record (`findByUuid`) | `—` | `PatientResponse` `{"uuid":"<uuid>","fullName":"Lakshmi Rao","preferredName":"Lakshmi","birthYear":"<birthYear>"}` |
| `PUT /api/patients/{uuid}` | Team · update (`update`) | `PatientUpdateRequest` `{"fullName":"Lakshmi Rao","preferredName":"Lakshmi","preferredLanguage":"en","timezone":"Asia/Kolkata"}` | `PatientResponse` `{"uuid":"<uuid>","fullName":"Lakshmi Rao","preferredName":"Lakshmi","birthYear":"<birthYear>"}` |

#### PatientDailyCareController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `GET /api/me/daily-care` | Device · list (`list`) | `—` | `List<ReminderOccurrenceResponse>` `[{"uuid":"<uuid>","reminderUuid":"<reminderUuid>","reminderTitle":"Water","category":"HYDRATION"}]` |
| `POST /api/me/daily-care/{uuid}/respond` | Device · Respond to a due occurrence (`answer`) | `ReminderResponseRequest` `{"responseType":"TAKEN"}` | `ReminderOccurrenceResponse` `{"uuid":"<uuid>","reminderUuid":"<reminderUuid>","reminderTitle":"Water","category":"HYDRATION"}` |

#### PatientHelpController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `POST /api/me/help` | Device · Raise or reuse a help alert (`requestHelp`) | `—` | `HelpResponse` `{"alertUuid":"<alertUuid>"}` |

#### PatientSelfController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `GET /api/me/patient` | Device · Read signed-in identity (`me`) | `—` | `PatientSelfResponse` `{"uuid":"<uuid>","fullName":"Lakshmi Rao","preferredName":"Lakshmi","preferredLanguage":"en"}` |

#### PersonController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `POST /api/patients/{patientUuid}/people` | Team · create (`create`) | `PersonCreateRequest` `{"fullName":"Anjali Rao","calledAs":"Anjali","relationship":"DAUGHTER","description":"Visits on Sundays","includeInGames":true}` | `PersonResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","fullName":"Anjali Rao","calledAs":"Anjali"}` |
| `GET /api/patients/{patientUuid}/people` | Team · List records for the selected patient (`findByPatient`) | `—` | `List<PersonResponse>` `[{"uuid":"<uuid>","patientUuid":"<patientUuid>","fullName":"Anjali Rao","calledAs":"Anjali"}]` |
| `GET /api/people/{uuid}` | Team · Read one record (`findByUuid`) | `—` | `PersonResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","fullName":"Anjali Rao","calledAs":"Anjali"}` |
| `PUT /api/people/{uuid}` | Team · update (`update`) | `PersonUpdateRequest` `{"fullName":"Anjali Rao","calledAs":"Anjali","relationship":"DAUGHTER","description":"Visits on Sundays","includeInGames":true}` | `PersonResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","fullName":"Anjali Rao","calledAs":"Anjali"}` |

#### PersonalObjectController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `POST /api/patients/{patientUuid}/objects` | Team · create (`create`) | `PersonalObjectCreateRequest` `{"name":"Keys","category":"PERSONAL_ITEM","usualLocation":"Shelf","description":"A morning outdoors","includeInGames":true}` | `PersonalObjectResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","name":"Keys","category":"PERSONAL_ITEM"}` |
| `GET /api/patients/{patientUuid}/objects` | Team · List records for the selected patient (`findByPatient`) | `—` | `List<PersonalObjectResponse>` `[{"uuid":"<uuid>","patientUuid":"<patientUuid>","name":"Keys","category":"PERSONAL_ITEM"}]` |
| `GET /api/objects/{uuid}` | Team · Read one record (`findByUuid`) | `—` | `PersonalObjectResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","name":"Keys","category":"PERSONAL_ITEM"}` |
| `PUT /api/objects/{uuid}` | Team · update (`update`) | `PersonalObjectUpdateRequest` `{"name":"Keys","category":"PERSONAL_ITEM","usualLocation":"Shelf","description":"A morning outdoors","includeInGames":true}` | `PersonalObjectResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","name":"Keys","category":"PERSONAL_ITEM"}` |

#### PlaceController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `POST /api/patients/{patientUuid}/places` | Team · create (`create`) | `PlaceCreateRequest` `{"name":"Garden","placeType":"PARK","description":"A morning outdoors","includeInGames":true}` | `PlaceResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","name":"Garden","placeType":"PARK"}` |
| `GET /api/patients/{patientUuid}/places` | Team · List records for the selected patient (`findByPatient`) | `—` | `List<PlaceResponse>` `[{"uuid":"<uuid>","patientUuid":"<patientUuid>","name":"Garden","placeType":"PARK"}]` |
| `GET /api/places/{uuid}` | Team · Read one record (`findByUuid`) | `—` | `PlaceResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","name":"Garden","placeType":"PARK"}` |
| `PUT /api/places/{uuid}` | Team · update (`update`) | `PlaceUpdateRequest` `{"name":"Garden","placeType":"PARK","description":"A morning outdoors","includeInGames":true}` | `PlaceResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","name":"Garden","placeType":"PARK"}` |

#### ReminderController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `POST /api/patients/{patientUuid}/reminders` | Team · create (`create`) | `ReminderCreateRequest` `{"category":"HYDRATION","title":"Water","scheduledTime":"10:00","repeatType":"DAILY","escalateAfterMissed":2,"active":true}` | `ReminderResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","category":"HYDRATION","title":"Water"}` |
| `GET /api/patients/{patientUuid}/reminders` | Team · List records for the selected patient (`findByPatient`) | `—` | `List<ReminderResponse>` `[{"uuid":"<uuid>","patientUuid":"<patientUuid>","category":"HYDRATION","title":"Water"}]` |
| `GET /api/reminders/{uuid}` | Team · Read one record (`findByUuid`) | `—` | `ReminderResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","category":"HYDRATION","title":"Water"}` |
| `PUT /api/reminders/{uuid}` | Team · update (`update`) | `ReminderUpdateRequest` `{"category":"HYDRATION","title":"Water","scheduledTime":"10:00","repeatType":"DAILY","escalateAfterMissed":2,"active":true}` | `ReminderResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","category":"HYDRATION","title":"Water"}` |
| `DELETE /api/reminders/{uuid}` | Team · delete (`delete`) | `—` | `204, empty` |
| `POST /api/reminders/{uuid}/responses` | Team · Record a caregiver response (`respond`) | `ReminderResponseRequest` `{"responseType":"TAKEN"}` | `ReminderOccurrenceResponse` `{"uuid":"<uuid>","reminderUuid":"<reminderUuid>","reminderTitle":"Water","category":"HYDRATION"}` |
| `GET /api/reminders/{uuid}/responses` | Team · List occurrence responses (`history`) | `—` | `List<ReminderOccurrenceResponse>` `[{"uuid":"<uuid>","reminderUuid":"<reminderUuid>","reminderTitle":"Water","category":"HYDRATION"}]` |
| `GET /api/patients/{patientUuid}/daily-care?date=2026-01-12` | Team · List care occurrences for a day (`dailyCare`) | `—` | `List<ReminderOccurrenceResponse>` `[{"uuid":"<uuid>","reminderUuid":"<reminderUuid>","reminderTitle":"Water","category":"HYDRATION"}]` |

#### DeviceAuthController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `POST /api/auth/device/pair` | Public · Redeem a one-time code (`pair`) | `PairDeviceRequest` `{"code":"<one-time-code>"}` | `PairedDeviceResponse` `{"deviceUuid":"<deviceUuid>","deviceSecret":"<device-secret>","patient":{},"token":{}}` |
| `POST /api/auth/device/token` | Public · Exchange device credentials (`token`) | `DeviceTokenRequest` `{"deviceUuid":"<deviceUuid>","deviceSecret":"<device-secret>"}` | `TokenResponse` `{"accessToken":"<token>","tokenType":"Bearer","expiresAt":"2026-01-12T06:00:00Z","account":{}}` |

#### PatientDeviceController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `POST /api/patients/{patientUuid}/devices/pairing-code` | Team · create pairing code (`createPairingCode`) | `PairingCodeRequest` `{"label":"Family tablet"}` | `PairingCodeResponse` `{"deviceUuid":"<deviceUuid>","pairingCode":"<one-time-code>","expiresAt":"2026-01-12T06:00:00Z"}` |
| `GET /api/patients/{patientUuid}/devices` | Team · List records for the selected patient (`findByPatient`) | `—` | `List<PatientDeviceResponse>` `[{"uuid":"<uuid>","patientUuid":"<patientUuid>","label":"Family tablet","status":"COMPLETED"}]` |
| `DELETE /api/patients/{patientUuid}/devices/{deviceUuid}` | Team · Revoke access (`revoke`) | `—` | `204, empty` |

#### GameGenerationController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `POST /api/patients/{patientUuid}/games/generate` | Team · generate game (`generateGame`) | `GenerateGameRequest` `{"gameCode":"MEMORY_MATCH","difficulty":1,"languageCode":"en","questionCount":4}` | `GeneratedGameResponse` `{"gameInstanceId":"<gameInstanceId>","gameCode":"MEMORY_MATCH","gameName":"Memory Match","difficulty":1}` |
| `GET /api/patients/{patientUuid}/games/available` | Team · Check content readiness (`getAvailableGames`) | `—` | `List<AvailableGamesResponse>` `[{"gameCode":"MEMORY_MATCH","gameName":"Memory Match","domain":"<domain>","playable":true}]` |

#### GameHintController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `GET /api/patients/{patientUuid}/games/{instanceId}/hint?questionNumber=1&currentLevel=0` | Team · Get the next generic hint (`getHint`) | `—` | `GameHint` `{"level":1,"text":"Try looking for something similar or related.","type":"TEXT"}` |

#### GameResultSubmitController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `POST /api/patients/{patientUuid}/games/submit-result` | Team · submit result (`submitResult`) | `GameResultSubmitRequest` `{"gameCode":"MEMORY_MATCH","difficulty":1,"status":"COMPLETED","durationMs":60000,"score":4,"maxScore":4,"totalQuestions":4,"correctAnswers":4,"mistakes":0,"answerAttempts":4,"hintsUsed":0}` | `GameResultResponse` `{"uuid":"<uuid>","patientUuid":"<patientUuid>","game":{"code":"MEMORY_MATCH"},"cognitiveDomain":"<cognitiveDomain>"}` |

#### MemorySongController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `GET /api/me/songs` | Device · List events with audio (`recordings`) | `—` | `java.util.List<PlayLibrary.Entry>` `[{"id":"<id>","kind":"person","label":"Anjali","context":"daughter","photo":true}]` |
| `PUT /api/patients/{patient}/songs/{event}` | Team · Attach audio to an event (`put`) | `Clip` `{"samples":"<base64-audio>","continuation":"Morning song"}` | `204, empty` |
| `DELETE /api/patients/{patient}/songs/{event}` | Team · Remove media (`remove`) | `—` | `204, empty` |
| `GET /api/me/songs/{event}` | Device · Read audio samples (`listen`) | `—` | `Audio` `{"samples":"<base64-audio>"}` |

#### PatientGameController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `GET /api/me/games` | Device · list (`list`) | `—` | `List<Available>` `[{"code":"MEMORY_MATCH","name":"Memory Match","ready":true}]` |
| `POST /api/me/games/recommendations` | Device · Choose a playable activity (`recommend`) | `—` | `Suggestion` `{"code":"MEMORY_MATCH","difficulty":1,"reason":"Start with familiar memories."}` |
| `POST /api/me/games` | Device · start (`start`) | `Start` `{"code":"MEMORY_MATCH","difficulty":1}` | `Session` `{"id":"<id>","questions":[{"choices":["<choice>"]}]}` |
| `POST /api/me/games/{id}/hint?index=0&level=1` | Device · hint (`hint`) | `—` | `Map<String,String>` `{"hint":"A…"}` |
| `POST /api/me/games/{id}/submit` | Device · submit (`submit`) | `Submission` `{"code":"MEMORY_MATCH","status":"COMPLETED","answers":["<returned choice>"]}` | `Score` `{"uuid":"<uuid>","score":4,"total":4}` |

#### PlayController

| Operation | Access and purpose | Example request body | Example response |
|---|---|---|---|
| `GET /api/me/games/gallery` | Device · List eligible memory entries (`gallery`) | `—` | `List<Entry>` `[{"id":"<id>","kind":"person","label":"Anjali","context":"daughter","photo":true}]` |
| `GET /api/me/games/library` | Device · List game levels and requirements (`library`) | `—` | `List<GameInfo>` `[{"code":"MEMORY_MATCH","name":"Memory Match","levels":[{"number":1,"need":""}]}]` |
| `GET /api/patients/{patient}/games/library` | Team · Check available levels for a patient (`readiness`) | `—` | `List<GameInfo>` `[{"code":"MEMORY_MATCH","name":"Memory Match","levels":[{"number":1,"need":""}]}]` |
| `POST /api/me/games/library/recommendations` | Device · Choose a playable activity (`recommend`) | `—` | `Pick` `{"code":"MEMORY_MATCH","difficulty":1,"reason":"Start with familiar memories."}` |
| `POST /api/me/games/sessions` | Device · start (`start`) | `Start` `{"code":"MEMORY_MATCH","difficulty":1}` | `View` `{"id":"<id>","code":"MEMORY_MATCH","difficulty":1,"revision":0,"status":"PLAYING","index":0}` |
| `POST /api/me/games/sessions/{id}` | Device · Apply one revisioned action (`act`) | `Action` `{"revision":0,"type":"answer","choice":0,"second":1}` | `View` `{"id":"<id>","code":"MEMORY_MATCH","difficulty":1,"revision":1,"status":"PLAYING","index":0}` |


### Errors, retries and validation

| HTTP outcome | Meaning and client response |
|---|---|
| 200, 201, 204 | Read or update succeeded, a record was created, or the operation returned no body. Do not parse JSON from a 204. |
| 400 | Check field validation, pairing code, action shape, date or progress range. The progress range defaults to seven days and allows 1–90. |
| 401 | Missing or expired authentication. Sign in or renew the device token. |
| 403, 404 | Insufficient permission, inaccessible record or unknown identifier. Confirm the selected patient. Do not broaden access automatically. |
| 409 | Possible duplicate, unavailable content, invalid state transition or conflicting submission. Refresh the resource before deciding whether to retry. |
| 413, 415 | Check voice recording size and media type. |
| 429 | Excessive failed attempts. Wait before trying again. |
| 5xx | Inspect the server and provider configuration. A model failure may instead produce a normal exchange carrying fallback text. |

The client represents an offline or failed network request with `ApiError` status 0. This is not an HTTP status sent by Spring. Voice errors can include `{"status":413,"message":"<reason>"}`. Other errors can have an empty or different response body. For a session action, use `answer`, `hint`, `skip` or `stop`. An answer can supply `choice`, `second` for pairs or `spoken` for recall. A stale revision can return the latest view without counting a second answer. For caregiver result recording, preserve the original result UUID on retry.

## 9. User interface and experience

| Entry point | Screen and navigation |
|---|---|
| `/` and unauthenticated caregiver routes | Login and registration, with a separate Patient login choice. The authenticated caregiver shell redirects unmatched routes to Overview. |
| `/overview` | Patient selector, daily status, activity cards, reminders and links to details. |
| `/progress` | Change the reporting window and review aggregate play history and charts. |
| `/daily-care` | Daily occurrences, response actions, schedule management and the reminder form. |
| `/alerts` and `/alerts/:uuid` | Browse alerts by status, open one, review context and act with the required permission. |
| `/patient` | Profile editing, team controls, memory book and device pairing or revocation. |
| `/assistant` | Caregiver conversations, patient selection where appropriate, message history and voice controls. |
| `/me` | Patient connection form followed by Today. Games, Plan, Memories, Help, Family, Music, Assistant and Settings are local screen state inside `DeviceHome`, rather than separate router paths. |
| `/reminder-check.html` | Development fixture for a failed response and retry using fictional content. |

**Navigation and visual design.** The caregiver shell groups repeated tasks around a selected patient. The patient interface uses a greeting, labeled actions, a consistent return control and bottom navigation. Cream surfaces, forest green, warm accents, Playfair Display headings and Source Sans 3 body text give the two views continuity. See `tokens.css`, `heritage.css`, `device.css` and `patientAccess.css`.

**Accessibility.** Patient controls offer light, dark and high contrast modes, normal, large and extra-large text, less motion, optional spoken guidance and simpler navigation. CSS responds to the system reduced-motion setting. At narrow widths, including the 480 px extra-large-text layout, the home grid, album and answer options can stack. Additional rules address very small screens and widths from 900 px. Labeled buttons, pressed states, status messages and visible focus should be tested with a keyboard and screen reader. These provisions do not establish WCAG certification.

**Language support.** The patient selector offers English, తెలుగు (Telugu), हिन्दी (Hindi), தமிழ் (Tamil), ಕನ್ನಡ (Kannada), മലയാളം (Malayalam), मराठी (Marathi) and বাংলা (Bengali). Files in `src/locales/` use language codes en, te, hi, ta, kn, ml, mr and bn. Patient controls, game prompts, settings and demo labels use translations. Caregiver-entered text, personal names, server messages and the caregiver dashboard are not guaranteed to change language. Voice availability also depends on installed voices and provider support. Changing the patient UI language is separate from editing the profile's preferred language.

## 10. Project folder structure

```text
NIVARA/
  README.md                      Root setup, permissions and older API examples
  PROJECT_DOCUMENTATION.md       This review guide
  DEMO.md                        Local walkthrough and staging checklist
  TASKS.md                       Historical work and acceptance checks
  .github/workflows/ci.yml       Automated backend and frontend checks
  demo.mjs                       Populate an isolated demonstration server
  verify-demo.mjs                Exercise a demonstration patient session
  demo-assets/                   Synthetic images, photo sheets and PortraitSheet.java
  push-keys.mjs                  Local key generation utility, keep output private
  qwen_chat.py                   Independent Bedrock experiment
  nivara-backend/
    .env.example                 Configuration template
    pom.xml                      Java dependencies and build
    mvnw, mvnw.cmd, .mvn/        Maven wrapper
    GAMES_MODULE_SUMMARY.md      Earlier generation API notes
    src/main/java/               Server code
    src/main/resources/          Spring settings and Flyway SQL
    src/test/java/               Tests, provider fixtures and demo launcher
  nivara-frontend/
    README.md                    Frontend-specific guidance
    package.json, package-lock.json
    vite.config.ts, tsconfig*.json, .oxlintrc.json
    index.html                   Main browser entry
    reminder-check.html, reminder-check.tsx
    public/                      Static artwork and push worker
    src/                         Components, pages, resources, API and styles
```

### Source file index

`J/` expands to `nivara-backend/src/main/java/com/sih/nivara/`, `T/` to the equivalent `src/test/java/com/sih/nivara/` and `F/` to `nivara-frontend/src/`. Dependencies, build products, private configuration and version control metadata are excluded.

- `F/` — `App.tsx`, `browserSupport.ts`, `index.css`, `main.tsx`
- `F/api/` — `client.ts`, `endpoints.ts`, `usePatientData.ts`
- `F/auth/` — `AuthContext.tsx`, `PatientContext.tsx`, `useAuth.ts`, `usePatients.ts`
- `F/components/` — `AppNav.tsx`, `Brand.tsx`, `CareIcon.tsx`, `GamePhoto.tsx`, `MicButton.tsx`, `PatientSelector.tsx`, `PushControl.tsx`, `ReminderForm.tsx`, `SongClip.tsx`, `StatCard.tsx`, `StatusPill.tsx`, `SyncBadge.tsx`, `charts.tsx`, `formatCard.ts`
- `F/hooks/` — `useRecorder.ts`
- `F/locales/` — `bn.json`, `en.json`, `hi.json`, `kn.json`, `ml.json`, `mr.json`, `ta.json`, `te.json`
- `F/pages/` — `AlertDetailPage.tsx`, `AlertsPage.tsx`, `AssistantPage.tsx`, `DailyCarePage.tsx`, `DailyPlan.tsx`, `DeviceControls.tsx`, `DeviceHome.tsx`, `LoginPage.tsx`, `MatchIt.tsx`, `MemoryBook.tsx`, `MemoryGallery.tsx`, `OverviewPage.tsx`, `PatientAdmin.tsx`, `PatientGames.tsx`, `PatientPage.tsx`, `ProgressPage.tsx`, `device.css`, `patientAccess.css`, `patientPreferences.tsx`, `usePatient.ts`
- `F/styles/` — `app.css`, `heritage.css`, `patient.css`, `tokens.css`
- `F/types/` — `api.ts`
- `nivara-frontend/public/` — `favicon.svg`, `icons.svg`, `paper.svg`, `push.js`, `veranda.png`
- `J/` — `NivaraBackendApplication.java`, `SchedulingConfig.java`
- `J/assistant/controller/` — `AssistantController.java`, `AssistantVoiceController.java`
- `J/assistant/dto/mapper/` — `AssistantMapper.java`
- `J/assistant/dto/request/` — `ConversationStartRequest.java`, `MessageRequest.java`
- `J/assistant/dto/response/` — `ConversationDetailResponse.java`, `ConversationResponse.java`, `MessageExchangeResponse.java`, `MessageResponse.java`, `TranscriptionResponse.java`
- `J/assistant/entity/` — `AssistantConversation.java`, `AssistantMessage.java`
- `J/assistant/entity/enums/` — `AssistantMode.java`, `ConversationStatus.java`, `MessageSender.java`
- `J/assistant/llm/` — `LlmChatRequest.java`, `LlmClient.java`, `LlmConfiguration.java`, `LlmException.java`, `LlmMessage.java`, `LlmProperties.java`, `LlmResponse.java`, `OpenRouterLlmClient.java`, `PlaceholderLlmClient.java`, `ToolCall.java`
- `J/assistant/repository/` — `AssistantConversationRepository.java`, `AssistantMessageRepository.java`
- `J/assistant/service/` — `AssistantContext.java`, `AssistantContextResolver.java`, `AssistantResponder.java`, `AssistantService.java`, `ConversationService.java`, `SystemPrompts.java`, `VoiceService.java`
- `J/assistant/speech/` — `AudioClip.java`, `AudioUploads.java`, `DisabledSpeechClient.java`, `SarvamLanguages.java`, `SarvamSpeechClient.java`, `SpeechAudio.java`, `SpeechClient.java`, `SpeechConfiguration.java`, `SpeechException.java`, `SpeechProperties.java`, `SpeechTextChunks.java`, `SpeechToText.java`, `TextToSpeech.java`, `Transcript.java`
- `J/assistant/tool/` — `AssistantTool.java`, `AssistantToolRegistry.java`, `JsonSchema.java`, `NoArguments.java`, `ToolDefinition.java`, `ToolErrorCode.java`, `ToolException.java`, `ToolExecutor.java`, `ToolInvocation.java`, `ToolResult.java`
- `J/assistant/tool/impl/` — `GetAlertsTool.java`, `GetDailySummaryTool.java`, `GetNextReminderTool.java`, `GetPeopleTool.java`, `GetTodayRemindersTool.java`, `SearchMemoriesTool.java`
- `J/controller/` — `AlertController.java`, `ApiErrors.java`, `AuthController.java`, `BrowserPushController.java`, `DashboardController.java`, `GameController.java`, `GamePhotoController.java`, `GameResultController.java`, `HealthController.java`, `MemoryController.java`, `PatientCaregiverController.java`, `PatientController.java`, `PatientDailyCareController.java`, `PatientHelpController.java`, `PatientSelfController.java`, `PersonController.java`, `PersonalObjectController.java`, `PlaceController.java`, `ReminderController.java`
- `J/device/controller/` — `DeviceAuthController.java`, `PatientDeviceController.java`
- `J/device/dto/mapper/` — `PatientDeviceMapper.java`
- `J/device/dto/request/` — `DeviceTokenRequest.java`, `PairDeviceRequest.java`, `PairingCodeRequest.java`
- `J/device/dto/response/` — `PairedDeviceResponse.java`, `PairingCodeResponse.java`, `PatientDeviceResponse.java`
- `J/device/entity/` — `PatientDevice.java`
- `J/device/repository/` — `PatientDeviceRepository.java`
- `J/device/service/` — `DeviceCredentials.java`, `DeviceSessionValidator.java`, `PatientDeviceService.java`
- `J/dto/mapper/` — `AccountMapper.java`, `AlertMapper.java`, `GameMapper.java`, `GameResultMapper.java`, `MemoryMapper.java`, `PatientCaregiverMapper.java`, `PatientMapper.java`, `PersonMapper.java`, `PersonalObjectMapper.java`, `PlaceMapper.java`, `ReminderMapper.java`
- `J/dto/request/` — `CaregiverAccessUpdateRequest.java`, `CaregiverAssignmentRequest.java`, `GameResultAnswerRequest.java`, `GameResultCreateRequest.java`, `LoginRequest.java`, `MemoryCreateRequest.java`, `MemoryUpdateRequest.java`, `PatientCreateRequest.java`, `PatientUpdateRequest.java`, `PersonCreateRequest.java`, `PersonUpdateRequest.java`, `PersonalObjectCreateRequest.java`, `PersonalObjectUpdateRequest.java`, `PlaceCreateRequest.java`, `PlaceUpdateRequest.java`, `RegisterRequest.java`, `ReminderCreateRequest.java`, `ReminderResponseRequest.java`, `ReminderUpdateRequest.java`
- `J/dto/response/` — `AccountResponse.java`, `ActivityCards.java`, `AlertResponse.java`, `DailySummaryResponse.java`, `DashboardSummaryResponse.java`, `GameResponse.java`, `GameResultAnswerResponse.java`, `GameResultResponse.java`, `GameResultSummaryResponse.java`, `GameSummaryResponse.java`, `MemoryResponse.java`, `PatientCaregiverResponse.java`, `PatientResponse.java`, `PatientSelfResponse.java`, `PersonResponse.java`, `PersonSummaryResponse.java`, `PersonalObjectResponse.java`, `PersonalObjectSummaryResponse.java`, `PlaceResponse.java`, `PlaceSummaryResponse.java`, `ProgressResponse.java`, `ReminderOccurrenceResponse.java`, `ReminderResponse.java`, `TokenResponse.java`
- `J/entity/` — `Alert.java`, `AppUser.java`, `DayOfWeekCodesConverter.java`, `Game.java`, `GameRecommendation.java`, `GameResult.java`, `GameResultAnswer.java`, `Memory.java`, `Patient.java`, `PatientCaregiver.java`, `Person.java`, `PersonalObject.java`, `Place.java`, `Reminder.java`, `ReminderOccurrence.java`
- `J/entity/enums/` — `AccessLevel.java`, `AlertCategory.java`, `AlertSeverity.java`, `AlertStatus.java`, `AlertType.java`, `CognitiveDomain.java`, `CognitiveStage.java`, `DayOfWeekCode.java`, `GameContentSource.java`, `GameResultStatus.java`, `MemorySource.java`, `MemoryType.java`, `ObjectCategory.java`, `PatientResponseType.java`, `PersonalizationType.java`, `PlaceType.java`, `RecommendationStatus.java`, `RelationshipType.java`, `ReminderCategory.java`, `ReminderRepeatType.java`, `ReminderResponseStatus.java`, `TimeOfDay.java`, `UserRole.java`
- `J/game/controller/` — `GameGenerationController.java`, `GameHintController.java`, `GameResultSubmitController.java`, `MemorySongController.java`, `PatientGameController.java`, `PlayController.java`
- `J/game/dto/request/` — `GameAnswerSubmit.java`, `GameResultSubmitRequest.java`, `GenerateGameRequest.java`
- `J/game/dto/response/` — `AvailableGamesResponse.java`, `GameContentReference.java`, `GameHint.java`, `GameMetadata.java`, `GeneratedGameResponse.java`, `GeneratedQuestion.java`, `HintType.java`, `Option.java`
- `J/game/service/` — `GameGenerator.java`, `GameGeneratorFactory.java`, `PatientDecks.java`, `PlayGenerator.java`, `PlayLibrary.java`, `PlayRepository.java`, `PlaySessionService.java`
- `J/game/service/generator/familyrecognition/` — `FamilyRecognitionGenerator.java`
- `J/game/service/generator/matchit/` — `MatchItGenerator.java`
- `J/game/service/generator/memorymatch/` — `MemoryMatchGenerator.java`
- `J/game/service/generator/memorytimeline/` — `MemoryTimelineGenerator.java`
- `J/game/service/generator/revealremember/` — `RevealRememberGenerator.java`
- `J/game/service/generator/speakrecall/` — `SpeakRecallGenerator.java`
- `J/game/service/result/` — `GameResultSubmitService.java`
- `J/repository/` — `AlertRepository.java`, `GameRecommendationRepository.java`, `GameRepository.java`, `GameResultAnswerRepository.java`, `GameResultRepository.java`, `MemoryRepository.java`, `PatientCaregiverRepository.java`, `PatientRepository.java`, `PersonRepository.java`, `PersonalObjectRepository.java`, `PlaceRepository.java`, `ReminderOccurrenceRepository.java`, `ReminderRepository.java`, `UserRepository.java`
- `J/security/` — `AccountJwtAuthenticationConverter.java`, `AuthenticationThrottle.java`, `CurrentPatientProvider.java`, `CurrentUserProvider.java`, `JwtProperties.java`, `JwtTokenService.java`, `LinkedPatientProvider.java`, `SecurityConfig.java`, `SecurityContextCurrentUserProvider.java`
- `J/service/` — `AlertService.java`, `AuthService.java`, `BrowserPushWorker.java`, `DashboardService.java`, `GameRecommendationService.java`, `GameResultAnswerService.java`, `GameResultService.java`, `GameService.java`, `MemoryService.java`, `PatientAccessService.java`, `PatientCaregiverService.java`, `PatientService.java`, `PersonService.java`, `PersonalObjectService.java`, `PlaceService.java`, `ReminderSchedule.java`, `ReminderScheduler.java`, `ReminderService.java`, `UserService.java`
- `nivara-backend/src/main/resources/` — `application.properties`
- `nivara-backend/src/main/resources/db/migration/` — `V10__game_photos.sql`, `V11__event_game_photos.sql`, `V12__memory_song_clips.sql`, `V1__create_accounts_and_caregiver_access.sql`, `V2__create_personal_memory_tables.sql`, `V3__create_games_and_results.sql`, `V4__add_generated_games_to_catalog.sql`, `V5__create_reminders_and_alerts.sql`, `V6__patient_devices_and_help_alerts.sql`, `V7__create_assistant_conversations_and_messages.sql`, `V8__patient_game_rounds.sql`, `V9__browser_push.sql`
- `T/` — `AuthenticationThrottleTest.java`, `DemoAssistant.java`, `DeploymentSmokeTest.java`, `GamePhotoIntegrationTest.java`, `LocalDemo.java`, `NivaraBackendApplicationTests.java`, `PatientGameIntegrationTest.java`, `PlaySessionIntegrationTest.java`
- `T/assistant/` — `AssistantConversationIntegrationTest.java`, `AssistantResponderIntegrationTest.java`, `OpenRouterAssistantIntegrationTest.java`, `VoiceDisabledIntegrationTest.java`, `VoiceIntegrationTest.java`
- `T/assistant/llm/` — `LlmConfigurationTest.java`, `OpenRouterLlmClientTest.java`
- `T/assistant/speech/` — `SarvamSpeechClientTest.java`, `SpeechRulesTest.java`
- `T/assistant/tool/` — `AssistantToolRegistryTest.java`, `ToolExecutorIntegrationTest.java`
- `T/device/` — `PatientDeviceIntegrationTest.java`
- `T/support/` — `EmbeddedPostgresIntegrationTest.java`, `StubOpenRouterServer.java`

## 11. Testing and validation

### Existing checks

`.github/workflows/ci.yml` runs Maven tests under Java 25 and installs the locked frontend dependencies under Node 24 before tests, lint and build. The backend integration harness uses embedded PostgreSQL and migrations. The following examples are names from the test sources, not a claim that a particular run passed.

| Java test file | Example checks or role |
|---|---|
| `AuthenticationThrottleTest.java` | `failedAttemptsAreLimitedSeparately` |
| `DeploymentSmokeTest.java` | `secretsMustBePresentAndLongEnough`, `httpsOriginChecksSingleSchedulerAndColdRestore` |
| `GamePhotoIntegrationTest.java` | `photoIsPrivateAndRemovedFromPlayWhenExcluded` |
| `NivaraBackendApplicationTests.java` | `contextLoads` |
| `PatientGameIntegrationTest.java` | `simultaneousOfflineUploadsStoreOneResult`, `everyGameChecksContentAndRecordsAnAttempt`, `scopedRoundsAndRecommendations` |
| `PlaySessionIntegrationTest.java` | `allLevelsArePlayableAndReplaySafe` |
| `AssistantConversationIntegrationTest.java` | `aPatientTalksToTheAssistantAboutThemselves`, `aPatientCanNeitherChooseNorReachAnotherPatient`, `aCaregiverTalksToTheAssistantWithOrWithoutAPatient` |
| `AssistantResponderIntegrationTest.java` | `aToolCallRunsThroughTheExecutorAndItsResultGoesBackToTheModel`, `severalToolCallsInOneRoundAndAcrossRounds`, `badArgumentsComeBackAsStructuredErrors` |
| `OpenRouterAssistantIntegrationTest.java` | `aPatientsQuestionIsAnsweredWithAToolCallThroughOpenRouter`, `anUnavailableProviderGivesTheFallbackReplyWithoutDetails` |
| `VoiceDisabledIntegrationTest.java` | `voiceIsOffByDefaultAndSaysSo` |
| `VoiceIntegrationTest.java` | `patientVoiceRoundTripAcrossSupportedPlaybackLanguages`, `aPatientSpeaksTheTranscriptIsSentAsAnOrdinaryMessageAndTheReplyIsSpoken`, `theConversationsLanguageReachesBothProvidersAndSafarisFormatIsAccepted` |
| `LlmConfigurationTest.java` | `thePlaceholderIsTheDefault`, `openRouterIsUsedWhenConfiguredWithAKey`, `openRouterWithoutAKeyOrWithAnUnknownProviderRefusesToStart` |
| `OpenRouterLlmClientTest.java` | `sendsAnOpenAiCompatibleRequestWithTheKeyOnlyInTheHeader`, `sendsTheToolsEvenWhenToolsAreTurnedOff`, `readsAFinalAnswerAndWhichModelGaveIt` |
| `SarvamSpeechClientTest.java` | `transcribesWithTheDocumentedMultipartRequest`, `mapsConversationLanguagesToSarvamCodes`, `anEmptyTranscriptMeansNothingWasHeard` |
| `SpeechRulesTest.java` | `languageCodesMapToSarvamsCodes`, `onlyRealAudioInAnAcceptedFormatIsAccepted`, `textIsSplitAtSentenceEndsWithinTheLimit` |
| `AssistantToolRegistryTest.java` | `findsRegisteredToolsByName`, `unknownNamesAreNotFound`, `duplicateNamesAreRejected` |
| `ToolExecutorIntegrationTest.java` | `theSixReadOnlyToolsAreRegisteredWithoutConfirmation`, `theAssistantOffersTheToolsOfTheConversationsMode`, `aPatientReadsTheirOwnRemindersPeopleAndMemories` |
| `PatientDeviceIntegrationTest.java` | `schedulingEscalatesOnlyOnceAndExcludesRevokedPushDevices`, `dailyCareIsScopedAndAnswersAreReplaySafe`, `caregiverPairsADeviceAndThePatientSignsIn` |
| `EmbeddedPostgresIntegrationTest.java` | Shared integration setup or context checks |

`browserSupport.test.mjs` checks microphone denial and manual input, explicit permission for notifications, reconnect cleanup, selection of installed local speech voices and matching translation keys with translated controls. This is a Node test suite, not a full mobile-browser test.

### Reproduce and extend validation

Run each block from the repository root in its own terminal. Use `./mvnw` on Unix.

```powershell
cd nivara-backend
.\mvnw.cmd test
```

```sh
cd nivara-frontend
npm ci
npm test
npm run lint
npm run build
```

With the disposable demo running, `node verify-demo.mjs --local-demo` creates a temporary pairing, writes sample activity and conversation data, checks progress and revokes the pairing. Do not use a production database for this walkthrough.

| Manual scenario | Expected evidence |
|---|---|
| Pair Lakshmi and open Family, then Stories | Five relatives and six event cards in a freshly seeded profile. A different profile must not inherit those photos. |
| Flip cards, request a hint, pause, resume, skip and finish | The UI advances once per accepted action. A replayed revision does not add a second result. Check local Match It separately. |
| Tick an activity, reload, then answer a due reminder | The local check survives in that browser. The actual reminder response is visible to the caregiver. |
| Try eight languages at narrow and desktop widths | Check for clipping, untranslated controls, keyboard order, accessible names and retained preferences after reload. Repeat at extra-large size and high contrast. |
| Disable microphone or deny notifications | Text entry remains available and no push subscription is created without permission. |
| Test provider failure and tool safety | Use provider stubs for timeouts, malformed tool arguments and unavailable tools. Verify fallback, ownership and the absence of unauthorized writes. Review generated facts against the source entries. |
| Try two devices in staging | Pair via HTTPS, background the patient browser, trigger an event, check delivery, inspect the caregiver alert and revoke the device. Record browser and OS versions. |

### Known limitations and troubleshooting

- If the patient sees an empty album, verify the greeting and browser pairing. In the caregiver Memory book check inclusion, active entries and actual photo attachments. Refresh an empty gallery or retry a failed request. Family only shows people. A fresh LocalDemo requires new seed data and pairing.
- In the legacy API, `GameHintController.getHint` generates generic level text without loading the actual instance question. `MemoryMatchGenerator.java` contains a placeholder choice path. The interactive play service uses a different implementation. A catalog entry or a checked task in `TASKS.md` does not prove a playable screen exists.
- `LocalDemo` installs `DemoAssistant.localGuide` for scripted tool selection. The normal placeholder returns a disconnected message. Neither demonstrates live model quality. Stubbed tests do not verify live speech pronunciation, safety or translations.
- Lists can grow without pagination. Rate limits are local to the process. Timer behavior and push delivery need physical device testing. Cloud deployment, backup restoration and real-user accessibility testing remain unverified here.

## 12. Installation and deployment

### Prerequisites and configuration

Use JDK 25, the included Maven wrapper, Node.js 24 with npm and PostgreSQL 13 or later for a persistent setup. The embedded demo does not require an existing server. Run the backend from `nivara-backend/` so the optional `.env` import resolves correctly. Review `.env.example` and `src/main/resources/application.properties`. Never commit secrets or copy them into screenshots. Supply production values through a deployment secret store.

| Variables | Use |
|---|---|
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | PostgreSQL JDBC URL, application role and private password. Use a dedicated database and a role able to apply migrations. |
| `JWT_SECRET` | Required in normal mode. Supply a strong random value of at least 32 bytes. Normal token lifetime is 60 minutes. |
| `CORS_ALLOWED_ORIGINS` | Comma-separated permitted browser origins. Development defaults to `http://localhost:5173`. |
| `VITE_API_BASE_URL` | Browser-visible API origin, default `http://localhost:8080`. Set before the frontend build. Never put credentials in a Vite variable. |
| `LLM_PROVIDER`, `LLM_BASE_URL`, `LLM_MODEL`, `OPENROUTER_API_KEY` | Select `openrouter` for live assistant calls. Otherwise use the default placeholder. Use a trusted HTTPS provider endpoint. |
| `SPEECH_PROVIDER`, `SARVAM_API_KEY`, `SARVAM_BASE_URL`, `SARVAM_STT_MODEL`, `SARVAM_TTS_MODEL`, `SARVAM_TTS_SPEAKER` | Select `sarvam` for live recognition and synthesis. The standard default is `none`. |
| `PUSH_ENABLED`, `PUSH_PUBLIC_KEY`, `PUSH_PRIVATE_KEY`, `PUSH_CONTACT` | Optional VAPID setup. The contact identifies the push operator, for example a monitored mailto URI. Keep the private key server-side. |
| `NIVARA_DEMO_LIVE`, `NIVARA_DEMO_PUSH` | Test launcher switches. The live demo uses backend port 8081 and frontend origin 5174. Follow `DEMO.md` for the alternate configuration. |

### A. Local demonstration with fictional data

Use three terminals from the root. Keep the first two running. The commands below use Windows PowerShell.

```powershell
# Terminal 1
cd nivara-backend
.\mvnw.cmd spring-boot:test-run "-Dspring-boot.run.main-class=com.sih.nivara.LocalDemo"
```

```powershell
# Terminal 2
cd nivara-frontend
npm ci
npm run dev -- --strictPort
```

```powershell
# Terminal 3, after the disposable API starts
node demo.mjs --local-demo
```

Open [Patient management](http://localhost:5173/patient) using the local demo account described in [DEMO.md](DEMO.md). Choose **Lakshmi Rao**, create a pairing code and use it in [Patient login](http://localhost:5173/me) in a second browser profile. Verify the synthetic-data label. Lakshmi has five people, six places, six objects, six events, five reminders and a sample tune. Arun Demo and Mira Demo are additional fictional profiles.

**A LocalDemo restart creates a fresh database and signing key.** Reloading a tab does not. After a server restart repeat the seed and pairing steps. The seed cannot recover manually entered data or previous play history. Do not point the demo script at a persistent deployment.

### B. Persistent local setup

1. Create a PostgreSQL database and an application role using the database administrator's normal tooling. Give the role access to the intended schema. Set the database variables and JWT secret. Use encrypted database transport when required by the host.
2. In `nivara-backend/` run `.\mvnw.cmd spring-boot:run`. Verify Flyway V1 through V12 and Hibernate validation. Check [the health response](http://localhost:8080/api/health). This confirms API reachability only.
3. Start the frontend using terminal 2 above. Register a caregiver, create a patient, add opted-in content and issue a pairing code. Standard migrations seed the game catalog. They do not populate Lakshmi's family automatically.
4. If the server cannot start, check the working directory, Java version, database access, schema permissions and secret configuration. If requests fail only in the browser, compare the exact frontend origin, API URL, protocol and allowed origins.

### C. Proposed production release procedure

This is an operator checklist. No host is assumed and no release is claimed.

1. Provision persistent PostgreSQL, configure backups and rehearse restoration. Review access, data retention and third-party processing before entering personal data.
2. Run the checks in section 11. In the backend use `.\mvnw.cmd clean package`. Deploy the executable JAR from `target/` using Java 25 and `java -jar <application.jar>` with runtime secrets. Use a single active scheduler until coordinated scheduling is available.
3. Set `VITE_API_BASE_URL` to the HTTPS API origin and rebuild with `npm run build`. Serve `nivara-frontend/dist/` over HTTPS with a history fallback to `index.html` for browser routes. Serve static assets and `push.js` as files.
4. Restrict CORS to approved UI origins. Verify TLS, log redaction, upstream request limits, proxy handling and secret rotation. Enable optional providers separately and test with synthetic data.
5. Verify login, role isolation, pairing, memory access, a full game, reminders, help and push on two devices. Monitor failures and scheduled jobs. Keep the previous build and a tested database recovery plan before rollout.

## 13. Innovation and impact

The main design contribution is reuse of a family's own information across activities. A photo of a relative can support browsing, recognition and a conversation about a past event. A generic card game usually needs only images and matching rules. Here a caregiver can supply the relationship, associated memory and permission to include the subject. That makes the activity personally meaningful without requiring a trained model.

A similar link exists between daily tasks and support. A patient can acknowledge a due activity, ask for help or revisit a familiar story from the same interface. The caregiver can inspect the corresponding event rather than relying on a remembered conversation. Suggested evaluation measures include successful task completion, help requests, time to locate a relative and caregiver effort to set up a profile. No outcomes or comparative trial results are claimed.

## 14. Challenges and solutions

| Challenge | Current solution | Remaining boundary |
|---|---|---|
| A patient may struggle with repeated passwords | Pair once and renew access using device credentials. | A shared or lost browser still needs revocation. |
| A selected category may be empty | The gallery opens the first populated category and provides retry controls. | Incorrect pairing or missing source data still requires caregiver action. |
| Repeated taps or network retries can duplicate progress | Server rounds use revisions. Result recording uses stable identities. | Browser-only activities need separate verification. |
| A patient may need more support after difficult rounds | Recent accuracy, hints, mood and preferences influence suggested difficulty. | A small history is noisy and cannot establish cognitive change. |
| A calendar can cross time zones or midnight | Patient-local dates separate recurrence definitions from occurrences. | Check real time zones and clock changes before release. |
| A model can misstate a personal detail | Scoped read tools, bounded exchanges, prompt instructions and fallback text. | Human verification remains necessary. |
| Text length and voice availability vary by language | Resource files, responsive layouts, typed alternatives and reduced motion. | Native-speaker review and assistive technology trials remain important. |

## 15. Future enhancements

These proposals are outside the verified feature set.

1. **Release readiness.** Validate HTTPS, two-device push, backup restoration, secret rotation and scheduler ownership. Add end-to-end browser tests for pairing, memory isolation and remaining game states.
2. **Accessibility and reliability.** Run supervised usability studies with older adults, review translations with native speakers and test screen readers. Consider synchronized routine ticks and explicit cross-device resumption.
3. **Games.** Reconcile the local Match It experience with server reporting, replace legacy placeholder hints and add playable screens only after content-readiness and scoring tests exist.
4. **AI.** Evaluate grounded answers against fictional case sets, measure abstention when evidence is missing and show source references for personal facts. Require explicit confirmation and additional authorization before any future tool can change care data.
5. **Scale.** Add pagination, shared throttling, coordination for scheduled work and observability that avoids storing private prompts. Evaluate media storage costs and retention before changing the current database design.

## 16. Project summary

### Abstract

NIVARA combines a caregiver-managed memory book, six patient activities, daily reminders and a conversational interface. A React frontend communicates with a Java and PostgreSQL backend. The system adapts suggestions using transparent rules and optionally connects to language and speech services. It supports familiar routines and engagement while keeping care decisions with people.

### Explanation for faculty and judges

The strongest demonstration is to follow one piece of information through the system. Add a fictional relative and a photo as a caregiver. Pair the patient browser, find the relative in My family and open a recognition activity. Then acknowledge a scheduled task or request help and show the caregiver's updated view. This demonstrates access control, relational data, personalization and a complete feedback loop.

### Two-minute presentation script

“Imagine opening a memory game and seeing your daughter's face or a place where your family used to gather. That is the idea behind NIVARA. We built it for older adults who need a little support remembering people and following their daily routine, and for the family members who help them.

Let me introduce Lakshmi Rao. She and her family are fictional, so we can demonstrate the application without using anyone's private records.

On the caregiver screen, I can add a relative, a familiar name, a photograph and a memory. I choose whether that information can appear in games. I can also schedule activities and connect a patient browser using a one-time code.

Now we are on Lakshmi's home screen. She can see her next reminder, choose how she feels, look through family photographs or start an activity. If she feels tired, the app can suggest a gentler starting point. She can pause and ask for a hint. Larger text, language choices and simpler navigation help her use the interface at her own pace.

Behind the screen, React communicates with a Spring Boot API. PostgreSQL stores the family information, schedules and recorded game results. The game suggestions use understandable rules based on recent play and help needed. With a language provider enabled, the assistant can use authorized tools to check a reminder or look up a memory. The local demonstration uses a scripted assistant.

Finally, when Lakshmi asks for help, a caregiver can see the alert and follow up. The goal is to make everyday support more familiar and connected. Game results describe engagement. They cannot diagnose a condition. Our next step is to validate that experience with families and across real devices.”
