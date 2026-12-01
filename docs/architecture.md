# Application Architecture

## Overview
The Values Passport application is a Single Page Application (SPA) built with React and TypeScript. It utilizes Firebase for backend services (Authentication and Firestore Database). The architecture emphasizes modular component design, real-time data synchronization, and a clean separation of concerns between UI, data logic, and state management.

## Component Structure

The application's UI is built from a set of modular React components located in the `components/` directory.

### Core Layout & Routing
- **`App.tsx`**: The root component that handles routing, authentication state, and the main layout.
- **`Layout` (within `App.tsx`)**: A wrapper component that provides the consistent navigation bar and footer across the application.
- **`Login.tsx`**: The sign-in page, which handles user authentication against Firebase Auth.
- **`VercelAnalytics.tsx`**: Injects Vercel Web Analytics inside `HashRouter`. Pageviews use React Router pathnames (`/teacher`, `/leaderboard/quiz`, …). `/student/:id` is grouped so Firestore student ids are not sent. The login screen uses a standalone `<Analytics />` because it renders outside the router.

### Student Views
- **`Dashboard.tsx`**: The main view for students, showing their progress and passport. Profile banner includes **Request Stamp** (routed self/peer nominations with rate limits), **My Rewards** (links to Achievements rewards tab; badge when unclaimed tangible rewards exist). Includes **`DailyIntentionCard`** (private daily intention with value/sub-value pickers and polished saved state), **Next Up** planner widget (tick-off checkboxes, urgent-first tasks, due-date pills via [`PlannerItemRow`](../components/PlannerItemRow.tsx)), and **`StampHistorySection`** from [`StampActivityFeed.tsx`](../components/StampActivityFeed.tsx) — scrollable list of all stamps and teacher comments below the grid.
- **`StudentPassport.tsx`**: The core grid view of the values and subjects. It now subscribes to real-time updates, allowing students to see stamps appear instantly. It also supports interactive stamp history viewing via `StampHistoryModal` (per cell).
- **`StampActivityFeed.tsx`**: Reusable feed UI (`StampActivityFeed`, `StampHistorySection`) for chronological stamp + comment display. Optional **`commentsOnly`** mode (teacher student view).
- **`Achievements.tsx`**: Shows a student's earned achievements and progress bars. **My rewards** tab (`?tab=rewards`) lists tangible earned rewards (ready to collect and already claimed). Students reach it from the dashboard **My Rewards** button (badge shows unclaimed count).
- **`Leaderboard.tsx`**: Nested routes under `/leaderboard/*`; passes **`studentId`** when the user has a participation profile. **Students**: `#/leaderboard` → **`SchoolHighlights`**; `#/leaderboard/quiz` and `#/leaderboard/typing` with year filters including **Staff**. **Teachers/admins**: index → **`StudentLeaderboard`** (Wall of Fame); **Quiz** and **Typing** tabs available; **`StudentQuizLeaderboard`** / **`StudentTypingLeaderboard`** with **Staff** filter for teacher scores.
- **`ValuesLearning.tsx`**: The "Values Lab" section — available to **students** and **staff** (linked `students/{id}` profile). **Values Explorer** supports private reflections; **Pop Quiz** and **Speed Type** save scores to Firestore.
- **`components/typing/`**: Speed Type implementation — [`ValuesTypingGame.tsx`](../components/typing/ValuesTypingGame.tsx) (tab shell), [`TypingTest.tsx`](../components/typing/TypingTest.tsx) (solo engine), [`TypingRaceLobby.tsx`](../components/typing/TypingRaceLobby.tsx) / [`TypingRaceLive.tsx`](../components/typing/TypingRaceLive.tsx) (minute-aligned live races). Service layer: [`services/typingGame.ts`](../services/typingGame.ts); passage content: [`data/typingPassages.ts`](../data/typingPassages.ts).
- **`StudentPlanner.tsx`**: Calendar (Term/Month/Week), **My Tasks**, and **My Goals** — available to students and staff with a participation profile.
- **`StudentGoals.tsx`**: Yearly, subject, and life goals plus **fortnightly check-ins** (school-term weeks 1–2, 3–4, …) with private progress notes.

### Teacher Views
- **`TeacherConsole.tsx`**: The main staff workspace: **Award Stamps** (a **sub-value is required** before a stamp can be saved); **Student attention** (fair-recognition dashboard: suggested sort modes, up to 20 students school-wide and up to 5 per year with a view switcher, optional search, links to each student’s Values Passport, total stamp counts — see [`TeacherAttentionPanel`](../components/TeacherAttentionPanel.tsx) and [`studentAttention`](../services/studentAttention.ts)); **Activity**; **Review Requests** (routed stamp requests — academic subjects to subject teachers, locations to homeroom teachers for the student's year; admins see all, teachers see their queue via [`nominationRouting.ts`](../services/nominationRouting.ts)); **Rewards**. Jumping to **Award** from the attention list can preselect a student and prefill subject/value from gaps.
- **`TeacherRewards.tsx`**: A dashboard for teachers to view and manage unclaimed rewards.
- **`StudentDetailView.tsx`**: Tabbed **Values Passport** (default) and **Achievements** for a student opened from the leaderboard, Student attention, or console (admins use the same route). **`#/student/:id`** opens the passport; **`?tab=achievements`** opens achievements. Below the passport grid, **[`StampHistorySection`](../components/StampActivityFeed.tsx)** lists **teacher comments only** (`commentsOnly`), newest first. If the student is **archived**, a banner explains limited access and sign-in restriction until an admin restores them.
- **`TeacherCorner/`**: A directory containing components for the "Values Development" section:
    - **`TeacherCorner.tsx`**: The main container for the Values Development page.
    - **`ValueDeepDive.tsx`**: Detailed resources and prompts for each value.
    - **`ScenarioSimulator.tsx`**: Interactive classroom scenarios for teacher training.
    - **`TeacherInsights.tsx`**: A personal dashboard for teachers to track their awarding habits. Embeds **`TeacherEngagementPanel`**, which shows optional **2026 school values integration** copy (from `valuesIntegrationCalendar2026.ts` + `schoolCalendar.ts`), daily/weekly-style nudges, merged “this week” stats, collapsible reflection, and engagement badges (logic in `services/teacherEngagement.ts`).

### School calendar & integration data (shared modules)
- **`schoolCalendar.ts`**: `SCHOOL_TERMS` and date helpers. **`getTermAndWeekInTerm`** drives planner-style “week in term” behaviour; **`getTermAndIntegrationWeekInTerm`** (with **`getValuesIntegrationWeekAnchor`**) aligns **Term 1** with the printed integration grid (Monday one week before official start week).
- **`valuesIntegrationCalendar2026.ts`**: Segment table and **`getValuesIntegrationFocus(date)`** for teacher copy and the student dashboard strip when the date maps to a segment.

### Admin Views
- **`AdminConsole.tsx`**: A protected dashboard for Super Admins.
    - **Student directory**: Real school students only — **excludes staff participation profiles** (`grade: "Staff"`) created for teacher/admin game access; those rows live in Firestore but are not listed here (see **Staff participation** in [`docs/technical.md`](technical.md)). Search by name or email; **sort** by **grade** (numeric from grade text, e.g. Year 7 → 7), **first name** (first token of full name), or **last login** (`lastLoginAt`), with tie-breakers as implemented in [`AdminConsole.tsx`](../components/AdminConsole.tsx). **Last login** column shows relative time (**Never** when unset), exact datetime on hover, and emerald highlight when within 14 days. **Import Parent Info** opens [`ParentContactImportModal.tsx`](../components/ParentContactImportModal.tsx) to bulk-link parent emails (`EMAIL1`) and names (`TITLE`) from an `.xlsx` or `.csv` roll export by matching `STUDENT_EMAIL` (extra columns are ignored; weekly digest stays off by default). **Duplicate email banner**: when multiple roster rows share the same email, a yellow alert offers **Merge Duplicates** (same action as Data Migration). **Row checkboxes** and a header **select all** (visible rows only) support **bulk Archive** and **bulk Restore**. **Show archived** toggles visibility of soft-archived students (muted rows and an **Archived** badge). Per-row actions: **Edit**, **Archive** or **Restore**, **Reset progress**, and **Delete permanently** (Firestore document removed; distinct from archive).
    - **Teacher Management**: Add/remove staff; **role** per row (`TEACHER` | `ADMIN`); **Subjects taught** and **Homeroom years** for stamp-request routing (edit via pencil icon). **Routing coverage** lists all academic and location subjects; **Routing gaps** warns when a subject or year level has no assigned teacher. Persisted via [`updateTeacher`](../services/dataService.ts) on the `teachers` collection.
    - **System Settings**: Manage dynamic configuration like the active Subjects list.
    - **Family Emails**: [`AdminFamilyRecapEmails.tsx`](../components/admin/AdminFamilyRecapEmails.tsx), [`FamilyRecapEmailCard.tsx`](../components/admin/FamilyRecapEmailCard.tsx), and [`FamilyRecapSendBar.tsx`](../components/admin/FamilyRecapSendBar.tsx) ([`utils/familyRecapEmail.ts`](../utils/familyRecapEmail.ts)) — previews and generates styled year-end family Values Passport recap emails from live student profiles and teacher stamp comments (Tier 1 High, Tier 2 Moderate, Tier 3 Light, or Universal template; Styled App vs Plain Text view; Copy Styled HTML or Plain Text). **Send test** / **Send all** trigger `onFamilyRecapBlastRequested` so Graph delivers the HTML from `noreply-VP@` (not copy/paste).
    - **Sent Emails**: [`AdminSentEmailsTab.tsx`](../components/admin/AdminSentEmailsTab.tsx), [`UnseenStampsCampaignCard.tsx`](../components/admin/UnseenStampsCampaignCard.tsx), [`utils/unseenStampsEmailTemplate.ts`](../utils/unseenStampsEmailTemplate.ts), and [`services/sentEmailsService.ts`](../services/sentEmailsService.ts) — includes the **5+ Unseen Stamps Re-Engagement Campaign** preview and school-wide blast button (`onUnseenEmailBlastRequested`) plus a unified audit log of automated Microsoft Graph emails sent by the app (`unseen_stamps_email_sent`, `achievement_email_sent`, `digest_sent`, `family_recap_sent`) with category/grade filters, opt-in summary KPIs, and inline HTML preview.
    - **Other tabs**: **Analytics** ([`SchoolAnalytics.tsx`](../components/SchoolAnalytics.tsx); participation stats use real students only), **Data Migration** (seed, **merge duplicate student records**, progress reset, legacy teacher name fix), and **Feedback** (submissions list).

### Settings (all roles)
- **`SettingsPage.tsx`**: Routed at `#/settings` (gear in the header). Sections differ by role; includes **email notification preferences** ([`EmailNotificationsSettings.tsx`](../components/EmailNotificationsSettings.tsx)), **avatar** customization ([`AvatarSettingsSection.tsx`](../components/AvatarSettingsSection.tsx)) when the user has a `studentId` (students and staff with a linked participation profile), and **feedback** entry ([`FeedbackSettingsSection.tsx`](../components/FeedbackSettingsSection.tsx)) where applicable.
- **Avatar flow**: [`AvatarSettingsSection`](../components/AvatarSettingsSection.tsx) loads the student doc (cache or Firestore), opens [`AvatarEditor`](../components/AvatarEditor.tsx), and saves via [`updateStudentAvatarConfig`](../services/dataService.ts). **Students** unlock **Randomize** at 1 stamp and full customization at 5; **Staff** (`grade: "Staff"`) get `forceFullCustomization` so they can set a leaderboard avatar without earning stamps. Avatars render on quiz/typing leaderboards through [`LeaderboardFace`](../components/leaderboard/LeaderboardFace.tsx).

### Notification System
- **`NotificationSystem.tsx`**: Contains the complete logic for the notification experience.
    - **`NotificationProvider`**: A Context Provider that manages the state of active toasts and the modal queue. It exposes `addNotification`.
    - **`NotificationController`**: A "headless" logic component that bridges the Data Service and the Notification System. It subscribes to Firestore streams, calculates changes (diffs), and triggers notifications for new stamps, achievements, or rewards. **Staff** participation profiles (`grade: "Staff"`) do **not** receive achievement toasts or achievement email enqueue.
    - **`Toast`**: A lightweight, auto-dismissible notification component for stamps (built with `framer-motion`).
    - **`AchievementModal`**: A full-screen celebration modal with confetti for major milestones (Achievements/Rewards).

### Email notifications (Microsoft Graph + Cloud Functions)
- **Outbound email** is never sent from the browser. **Firebase Cloud Functions** (see [`functions/`](../functions/)) use the **Microsoft Graph** `sendMail` API with an Entra ID **app-only** token (`Mail.Send` application permission). Secrets and parameters are described in [`docs/technical.md`](technical.md).
- **Achievement unlocks**: When [`NotificationController`](../components/NotificationSystem.tsx) detects a newly unlocked achievement, it enqueues a row in Firestore `achievement_email_queue`. A function on that collection sends one transactional email if the student has opted in via `email_preferences/{emailLower}` (`achievementEmailEnabled: true`). Idempotency is stored in `achievement_email_sent`.
- **Stamps waiting reminder**: Scheduled daily (16:00 Sydney) plus on-demand school-wide blast from **Admin Console → Sent Emails** (`onUnseenEmailBlastRequested`). If an active student has **≥ 5** stamps newer than `lastLoginAt` (and has opted in via `unseenStampsEmailEnabled` for the daily schedule, or is included in an admin blast), they receive an app-styled HTML email with value pills, up to 2 teaser teacher comments, a "+ more waiting inside" banner, and a direct passport login CTA. Deduped in `unseen_stamps_email_sent` per login period (`{studentId}_{lastLoginAt}`).
- **Weekly digests**: Each new row in `signatures` appends a summary row to `digest_stamp_events` (written only by the backend). A **scheduled function** (Friday 17:00 Australia/Sydney) sends student, teacher, and parent digests according to preferences and student parent fields, then clears processed stamp events. Deduping uses `digest_sent`.
- **Family Year-in-Review**: Admin **Family Emails** creates `family_recap_blast_requests`; `onFamilyRecapBlastRequested` sends Graph HTML recaps and writes `family_recap_sent`. Test sends do not consume the 2026 idempotency key.
- **In-app settings**: Students and staff open **Settings** (gear in the header, `#/settings`) which includes [`EmailNotificationsSettings`](../components/EmailNotificationsSettings.tsx). Admins manage parent contact fields and consent in **Admin Console → Students**.

## Data Flow & State Management

### Student engagement (private Firestore)
- Collections: **`daily_intentions`**, **`value_reflections`**, **`goal_check_ins`**. Each write includes **`ownerEmail`** (lowercase auth email). Rules use **`authEmailLower()`** (`token.email` or Microsoft **`preferred_username`**) plus **`engagementWriteAllowed`** (`ownerEmail` match or `students/{id}.email` match). Queries filter by `studentId` + `ownerEmail`. Staff have no in-app read path.
- **`daily_intentions`**: Doc id `{studentId}_{dateKey}`; one row per calendar day; optional `coreValue` / `subValue`; **upsert only allowed for today’s `dateKey`**.
- **`value_reflections`**: Append-only creates (no client update/delete).
- **`goal_check_ins`**: One doc per goal per fortnight `periodKey`.
- Logic: [`services/studentEngagement.ts`](../services/studentEngagement.ts) (`getDateKey`, `getFortnightPeriodKey`, `computeEngagementStats`, `dailyIntentionDocId`).
- Achievements: CUSTOM ids (`intention-*`, `reflection-*`, `goal-checkin-*`) in [`calculateStudentAchievements`](../services/dataService.ts). [`NotificationController`](../components/NotificationSystem.tsx) subscribes to engagement collections for unlock toasts.
- **Deploy**: Rule/index changes require `firebase deploy --only firestore:rules,firestore:indexes` (see `firestore.indexes.json` composite indexes on `studentId` + `ownerEmail`).

### 1. Service Layer (`services/dataService.ts`, `services/teacherEngagement.ts`, `services/studentAttention.ts`, `services/avatarUrl.ts`, `services/studentEngagement.ts`, `services/typingGame.ts`)
Firestore access is encapsulated in `dataService.ts`. This service provides:
- **Fetch Functions**: `getDocs` wrappers for one-time data retrieval (e.g., `getStudents`, `getSchoolStudents`, `getAllStudents`, `getAllSignatures`). **`getSchoolStudents()`** — active real students (excludes archived, graduated, and **`grade: "Staff"`** participation profiles); used for **Admin Analytics**, **Teacher Console** pickers, **Student attention**, and peer nomination lists. **`getStudents()`** — active participation profiles **including Staff**; used for **quiz/typing leaderboards** and Wall of Fame inputs. **`getAdminStudentDirectoryFromCache()`** — all real students including archived, excluding Staff; backs **Admin Console → Students**. **`getStudentByEmail()`** / **`resolveStudentForAuthEmail()`** — login resolution (cache → Firestore → optional auto-provision with dedup lock; normalized email). **`mergeAllDuplicateStudentRecords()`** — admin cleanup when the same email has multiple `students` docs (keeps profile with most stamps, reassigns signatures, deletes extras). **`getStudent(id)`** still resolves any record including archived and Staff. **`archiveStudents` / `unarchiveStudents`** update `archived` and `archivedAt` on student documents.
- **Subscription Functions**: `onSnapshot` wrappers for real-time data streams (e.g., `subscribeToSignatures`, `subscribeToPlannerItems`).
- **Mutation Functions**: Functions to write to the database (e.g., `addSignature`, `addPlannerItem`).
- **Business Logic**: Calculations for stats, mastery levels, and achievement unlocking are performed here to ensure consistency across the app.
- **`teacherEngagement.ts`**: Teacher-only engagement metrics, badge rules, and copy helpers. It operates on **`Signature[]` in memory** (no Firestore calls); **`TeacherInsights`** fetches signatures and passes the filtered list into **`TeacherEngagementPanel`**.
- **`studentAttention.ts`**: In-memory **student attention** rows for the teacher **Student attention** tab: recency, 7d stamps vs year median, this-term / all-time value & subject gaps, suggestion strings; `filterStudentsByTeacherGrades` uses each teacher’s optional **`assignedGrades`**; display names listed in `STUDENT_NAMES_EXCLUDED_FROM_ATTENTION` (e.g. **Student Test**) are omitted from the roster for this feature.
- **`avatarUrl.ts`**: **`resolveStudentAvatarUrl`** / **`defaultAvatarUrlForName`** so UI can fall back to a DiceBear URL when `Student.avatar` is missing or not a valid `https` image URL. Used with **`onError`** by [`LeaderboardFace`](../components/leaderboard/LeaderboardFace.tsx) on quiz and typing leaderboards.
- **`typingGame.ts`**: Speed Type — race timing, solo progress, score persistence, live race subscriptions, leaderboard fetch. Passage selection delegates to [`data/typingPassages.ts`](../data/typingPassages.ts).

### 2. Real-Time Updates
The application leverages Firestore's real-time capabilities for key features:
- **Student Passport**: Subscribes to the signatures collection. When a teacher awards a stamp, the student's grid updates immediately without a refresh.
- **Notifications**: The `NotificationController` listens to the same streams. When it detects a new item that wasn't there before (comparing IDs against a `useRef` cache), it triggers a notification.
- **Student Planner**: Tasks added to the planner are immediately synced across devices.

### 3. "Welcome Back" Logic
To handle offline activity:
- The `Student` profile in Firestore tracks a `lastLoginAt` timestamp.
- On app load, `NotificationController` fetches this timestamp.
- It compares the timestamp of incoming signatures against `lastLoginAt`.
- If signatures exist that are newer than the last login, it aggregates them into a single "Welcome Back" summary notification instead of overwhelming the user with individual alerts.
- Finally, it updates `lastLoginAt` to the current time, switching the system to "Real-time Mode" for the rest of the session.

## Security & Access Control

- **Domain Restriction**: Access is restricted to emails ending in the school's domain (configured in `constants.ts`).
- **Role-Based Access**:
    - **Student**: Identified via [`resolveStudentForAuthEmail`](../services/dataService.ts) if their email matches a **non-archived** row in the `students` collection (or **auto-provisioned** once if they are not a teacher/admin and no row exists—Firestore is checked before create to prevent duplicate profiles on concurrent login). Access to Passport, Learning, Achievements, Planner.
    - **Archived student**: If the email matches a student document with **`archived: true`**, the app shows an **account archived** screen (no student routes); this prevents duplicate auto-provision for the same email.
    - **Teacher**: Identified if their email exists in the `teachers` collection. Access to Teacher Console, Values Development, Student Details. On login, [`ensureStaffParticipationStudent`](../services/dataService.ts) auto-creates or links a **`students/{id}`** doc (`grade: "Staff"`) so staff can use **Values Lab**, **My Planner**, and game leaderboards without losing teacher role.
    - **Admin**: Hardcoded bootstrap email and/or `teachers` collection with role `ADMIN`. Full access to Teacher Console plus **Admin Console**; same staff participation profile as teachers.
- **Teachers** are added through **Admin Console → Teachers**, not auto-created on first login.

## Build layout (SPA vs Cloud Functions)
- The Vite app is type-checked from the **root** [`tsconfig.json`](../tsconfig.json), which **`exclude`s the `functions/` directory**. Firebase Cloud Functions live in **`functions/`** with their own `package.json` and [`functions/tsconfig.json`](../functions/tsconfig.json); build them with `npm run build` inside `functions/` (or your Firebase deploy pipeline). This keeps `npm run build` at the repo root (e.g. **Vercel**: `tsc && vite build`) from requiring `firebase-admin` / `firebase-functions` at the app root.
