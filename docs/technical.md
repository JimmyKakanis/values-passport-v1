# Technical Specifications

## Technology Stack
- **Frontend**: React (v18) with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Backend / Database**: Firebase (Auth & Firestore)
- **Routing**: React Router DOM (HashRouter)
- **Animations**: Framer Motion
- **Visual Effects**: React Confetti
- **Icons**: Lucide React
- **Date Handling**: date-fns (v3)

## Data Models

### 1. Core Types (`types.ts`)
- **`Student`**: Basic profile info + `lastLoginAt` (timestamp). Optional **parent / guardian** fields: `parentEmail`, `parentName`, `parentDigestEnabled`, `parentConsentRecordedAt` (used by weekly parent digests when consent is recorded in Admin Console). Optional **`archived`** (boolean) and **`archivedAt`** (Unix ms): when `archived` is true, the account is **soft-retired**—hidden from `getStudents()` / teacher pickers / leaderboard inputs, excluded from student login resolution, and blocked from auto-provisioning a second record for the same email (see **Archived students** below). New students created via `addStudent` persist `archived: false`.
- **`EmailNotificationPreferences`**: Shape stored at `email_preferences/{authEmailLower}` (`role`, digest toggles, `achievementEmailEnabled`, `unseenStampsEmailEnabled`, `frequency`).
- **`Teacher`**: Profile + optional `assignedGrades` (Student Attention scope), `assignedSubjects` (academic stamp request routing), `homeroomGrades` (location/event requests by student year). Editable in Admin Console → Teachers.
- **`Signature`**: Represents a "Stamp". Contains `studentId`, `teacherName`, `subject`, `value`, `subValue` (**required on new stamps**; older rows may omit it), `note` (optional), `timestamp`, and optional `source` (`DIRECT` | `NOMINATION`) for stamps created from nomination approval. [`addSignature`](../services/dataService.ts) rejects writes without a trimmed sub-value (Firestore also cannot store `undefined`, so a missing tag previously failed silently).
- **`Achievement`**: Defines milestones. Types include `TOTAL`, `VALUE`, `SUBJECT_MASTERY`, `FULL_PASSPORT`, and `CUSTOM`.
- **`Nomination`**: A request for a stamp (Self or Peer). Has a status of `PENDING`, `APPROVED`, or `REJECTED`. **Rate limits** (enforced in [`addNomination`](../services/dataService.ts)): one **SELF** request per nominator per calendar week (Monday start); one **PEER** request per nominator per calendar day. All statuses count toward the limit. **Routing** ([`nominationRouting.ts`](../services/nominationRouting.ts)): academic subjects → teachers with that subject in `assignedSubjects`; locations/events ([`LOCATION_SUBJECTS`](../constants.ts)) → teachers with the nominee's grade in `homeroomGrades`. Stored as `studentGrade` and `reviewerEmails` on each doc. Unmatched requests fall back to all staff. Admins see all pending in Teacher Console; teachers see only their queue.
- **`PlannerItem`**: Represents a task or event in the student planner. Contains `studentId`, `title`, `dueDate` (timestamp), `category` (TASK, HOMEWORK, ASSIGNMENT), and `isCompleted`.
- **`DailyIntention`**: Private one-per-day note (`dateKey` `YYYY-MM-DD`, `text` max 280 chars, optional `coreValue` / `subValue`, `ownerEmail`, `createdAt`, `updatedAt`). Doc id `{studentId}_{dateKey}` (sanitized). **Writes only for today’s `dateKey`** ([`upsertDailyIntention`](../services/dataService.ts)).
- **`ValueReflection`**: Private Values Lab entry (`ownerEmail`, `coreValue`, `subValue`, `text` max 2000, `wordCount`, `createdAt`). Created via `addDoc`; no client update/delete.
- **`TypingPassage`**, **`TypingScore`**, **`TypingRunResult`**, **`TypingRace`**, **`TypingRaceParticipant`**, **`TypingLeaderboardEntry`**, **`TypingProgress`**: Speed Type game types in [`types.ts`](../types.ts). Passage content in [`data/typingPassages.ts`](../data/typingPassages.ts); logic in [`services/typingGame.ts`](../services/typingGame.ts). **`TypingScore`** stores **all-time best** adjusted WPM plus optional **fortnight** fields (`fortnightPeriodKey`, `fortnightAdjustedWpm`, …) for achievements. **`TypingProgress`** tracks solo story rotation per fortnight (`periodKey`, `variantIndex` 0–2, `storiesCompleted`).
- **`GoalCheckIn`**: Private fortnightly progress note (`goalId`, `ownerEmail`, `periodKey` e.g. `2026-T1-F3`, `progressText` max 500, `createdAt`, `updatedAt`). One per goal per period.
- **`StudentEngagementStats`**: Client-computed counts for achievement progress (not stored).

### 2. Constants for Core Data
Static, foundational data such as the list of subjects, core values, and achievement definitions live in `constants.ts`. **School term calendar** (`SCHOOL_TERMS`) is shared from [`schoolCalendar.ts`](../schoolCalendar.ts) for the student planner and teacher engagement logic.

## Feature Implementations

### Notification System
The notification system is designed to be unobtrusive yet celebratory.
- **Architecture**: It uses a **Context API** (`NotificationProvider`) to manage the global state of notifications. This allows any component in the app to trigger a notification via `useNotification()`.
- **Controller Pattern**: The `NotificationController` component handles the business logic. It sits at the top level (inside `App.tsx`) and manages Firestore subscriptions.
    - **Diffing**: It maintains `useRef` caches of the previous data state. When new data arrives from Firestore, it calculates the difference (A - B) to identify *new* items.
    - **Debouncing**: Small timeouts are used to stagger notifications if multiple stamps arrive simultaneously (e.g., from a bulk award action).
- **Offline Handling**: On initialization, it compares `signature.timestamp` > `student.lastLoginAt` to determine if a "Welcome Back" summary is needed.
- **Email (achievements)**: The same diff that drives achievement toasts enqueues [`achievement_email_queue`](../services/emailNotificationService.ts) with `serverTimestamp()`. Custom rewards for the student’s grade are loaded so unlock detection matches the Achievements page. **Staff** (`grade: "Staff"`) skip achievement toasts and email enqueue entirely ([`NotificationController`](../components/NotificationSystem.tsx) checks `isStaffParticipantGrade` on the linked profile).

### Email notifications (Firestore + Functions)
- **Client**: [`services/emailNotificationService.ts`](../services/emailNotificationService.ts) — subscribe/save `email_preferences`, enqueue achievement emails.
- **Server**: [`functions/src/index.ts`](../functions/src/index.ts) — `onAchievementEmailQueued`, `onSignatureRecordDigestEvent`, `sendWeeklyDigestEmails`, `sendUnseenStampsEmails` (schedules), `onUnseenEmailBlastRequested` (admin blast on `unseen_email_blast_requests/{reqId}`), and `onFamilyRecapBlastRequested` (Family Year-in-Review send on `family_recap_blast_requests/{reqId}`). Mail is sent as **HTML** via **Microsoft Graph** [`sendMail`](https://learn.microsoft.com/en-us/graph/api/user-sendmail) from [`functions/src/graphMail.ts`](../functions/src/graphMail.ts).
- **Stamps waiting reminder** ([`functions/src/unseenStampsEmail.ts`](../functions/src/unseenStampsEmail.ts) & [`utils/unseenStampsEmailTemplate.ts`](../utils/unseenStampsEmailTemplate.ts)): Daily **16:00 Australia/Sydney**, emails active students (excluding `archived`, `Graduated*`, and `grade: "Staff"`) who have **≥ 5** signatures with `timestamp > students/{id}.lastLoginAt` (same rule as in-app Welcome Back). Uses an app-styled HTML template featuring the emerald/gold header, value count pills, up to **2 teaser teacher comments** (with a "+ X more waiting inside!" callout when additional comments/stamps exist), and an **Open My Values Passport** CTA button. **Opt-in** for the daily schedule via Settings → **Stamps waiting reminder** (`unseenStampsEmailEnabled`). Idempotency: one email per login period in `unseen_stamps_email_sent/{studentId}_{lastLoginAt}`. Requires Firestore composite index on `signatures` (`studentId` + `timestamp`) — see [`firestore.indexes.json`](../firestore.indexes.json).
- **School-wide blast (all eligible, ignore opt-in)**: Triggered directly from **Admin Console → Sent Emails** via [`UnseenStampsCampaignCard.tsx`](../components/admin/UnseenStampsCampaignCard.tsx) (`triggerUnseenStampsEmailBlast` creates a doc in `unseen_email_blast_requests`, which invokes `onUnseenEmailBlastRequested` → `runUnseenStampsEmails(ctx, { requireOptIn: false })`). Returns live send/skip counts and uses the same `unseen_stamps_email_sent` idempotency collection so recipients are not emailed again until they log in and accumulate another 5+ unseen stamps.
- **Family Year-in-Review send**: **Admin Console → Family Emails** (`FamilyRecapSendBar`) writes `family_recap_blast_requests` (`mode: test | all`). `onFamilyRecapBlastRequested` rebuilds the styled recap ([`functions/src/familyRecapEmail.ts`](../functions/src/familyRecapEmail.ts), keep in sync with [`utils/familyRecapEmail.ts`](../utils/familyRecapEmail.ts)) and sends via Graph. **Test** sends the selected student’s recap to an override address with a `[TEST]` subject and does not mark the family sent. **All** emails active school students (not archived / Staff / Graduated) who have a `parentEmail` and at least one stamp; idempotent in `family_recap_sent/{studentId}_2026`. Session-hidden comments are passed on the request. Reply-To uses the page field (default Secondary office).
- **Azure / Microsoft 365 setup** (one-time, with IT):
  1. In **Entra ID** (Azure Portal), register an **app** (single-tenant is typical for a school).
  2. Add an **application** permission: **Microsoft Graph → Mail.Send** (not delegated). **Grant admin consent** for the tenant.
  3. Create a **client secret** (Certificates & secrets) and store it in Firebase:  
     `firebase functions:secrets:set MICROSOFT_GRAPH_CLIENT_SECRET`
  4. Configure function **parameters** (Firebase/Google Cloud Console for each function, or first-deploy prompts):  
     - `MICROSOFT_GRAPH_TENANT_ID` — Directory (tenant) ID  
     - `MICROSOFT_GRAPH_CLIENT_ID` — Application (client) ID  
     - `MICROSOFT_GRAPH_SENDER_UPN` — Mailbox that will send mail (user UPN or shared mailbox UPN, e.g. `noreply@sathyasai.nsw.edu.au`). The mailbox must exist in the tenant; app-only send uses this account as the sender.
  5. Set `APP_PUBLIC_URL` to your live SPA base URL (for links in emails).
- **Local / emulator**: See [`functions/.env.example`](../functions/.env.example) (do not commit real secrets).
- **Deploy**: From the repo root, `firebase deploy --only functions,firestore` after `npm --prefix functions run build` (includes rules and indexes).
- **Rules**: [`firestore.rules`](../firestore.rules) — users may only create their own `achievement_email_queue` rows (studentId must match `students/{id}.email`); server-written audit collections (`achievement_email_sent`, `digest_sent`, `unseen_stamps_email_sent`) allow authenticated reads for the Admin Console **Sent Emails** tab while denying client writes (`allow write: if false`).

### Authentication & roles
- **Provider**: Microsoft 365 (via Firebase Authentication).
- **Security**: 
    - API Keys are stored in `import.meta.env` (Vite Environment Variables).
    - Hardcoded secrets have been removed from the codebase.
    - Fallback mechanism handles browser "Popup Blocked" scenarios gracefully.
- **Domain Locking & External Viewer Authorization**: Students and staff use `@sathyasai.nsw.edu.au` emails. External email addresses (e.g. for board members) are permitted if explicitly added to the `teachers` collection in Firestore (typically with `role: 'VIEWER'`).
- **Role resolution** ([`App.tsx`](../App.tsx)): After `initializeData()` loads the student/teacher caches, order is: **super-admin bootstrap email** → **match in `teachers`** → otherwise (if school domain) treat as **student path**.
  - **Teachers and admins** keep `userRole` `TEACHER` / `ADMIN` and receive a linked **`students/{id}`** participation profile via [`ensureStaffParticipationStudent`](../services/dataService.ts) (`grade: "Staff"`, same email) so they can use **Values Lab**, **My Planner**, game scores, and achievements. **`studentId`** is set for staff when that profile exists.
  - **Board Viewers (`VIEWER`)**: Managed in **Admin Console → Teachers** with `role: 'VIEWER'`. Admins can optionally set a **Custom Initial Password** when adding a staff/viewer (`provisionAuthUserWithPassword` in [`firebaseConfig.ts`](../firebaseConfig.ts) uses an isolated secondary Firebase app instance so the admin's session is not interrupted). Viewers can sign in with school or external emails (via their custom initial password, Microsoft 365, or initial activation via `TEACHER_TEMP_PASSWORD`), do **not** receive a linked `Staff` student participation profile (`studentId` is `null`), are excluded from nomination routing and gap calculations, and have read-only access to **Student Comments** (`#/comments` via [`ViewerCommentsFeed.tsx`](../components/ViewerCommentsFeed.tsx)), **School Highlights / Leaderboards** (`#/leaderboard/*`), and **Settings** (feedback submission).
  - **Students** are identified by email in `students` as before.
- **Staff avatars**: Settings → **Avatar** ([`AvatarSettingsSection`](../components/AvatarSettingsSection.tsx)) uses the linked staff `studentId`. Staff profiles skip stamp unlock gates in [`AvatarEditor`](../components/AvatarEditor.tsx) (`forceFullCustomization`) so teachers/admins can customize their leaderboard avatar immediately; saved `avatar` / `avatarConfig` appear on quiz and typing leaderboards via [`LeaderboardFace`](../components/leaderboard/LeaderboardFace.tsx).

### Staff participation (dual identity)
Teachers and admins do **not** lose console access when they play student-facing features.

| Concern | Behaviour |
|--------|-----------|
| **Role** | `userRole` stays `TEACHER` or `ADMIN` from the `teachers` collection. |
| **Linked profile** | [`ensureStaffParticipationStudent`](../services/dataService.ts) creates or reuses `students/{id}` with the same email and `grade: "Staff"` (`STAFF_PARTICIPANT_GRADE`). |
| **`studentId`** | Set in [`App.tsx`](../App.tsx) after staff login when the linked doc exists. |
| **Routes** | Staff get **Values Lab** (`#/learning`) and **My Planner** (`#/planner`) when `studentId` is set. **My Passport** and **Achievements** nav remain student-only. |
| **Leaderboards** | Quiz and typing tabs visible to all roles; **Staff** filter pill on [`StudentQuizLeaderboard`](../components/leaderboard/StudentQuizLeaderboard.tsx) and [`StudentTypingLeaderboard`](../components/leaderboard/StudentTypingLeaderboard.tsx). Staff excluded from [`buildYearGroupLeaderboard`](../services/dataService.ts) and school highlights year snapshots. |
| **Admin / analytics roster** | Staff participation rows are **not** real students: excluded from **Admin Console → Students** ([`getAdminStudentDirectoryFromCache`](../services/dataService.ts)), **School Analytics** participation counts ([`getSchoolStudents`](../services/dataService.ts)), teacher stamp pickers, and peer nomination lists. Still in Firestore for game scores and leaderboard **Staff** filter via [`getStudents()`](../services/dataService.ts). |
| **Scores & engagement** | Pop quiz, typing scores, planner, reflections, and typing achievements write to the linked student id like any student row. **Achievement unlock toasts and achievement emails are suppressed** for Staff profiles (see **Notification System**). |
| **Avatar** | Settings → Avatar; full unlock for Staff grade (see **Staff avatars** above). |

- **Student login**: [`resolveStudentForAuthEmail`](../services/dataService.ts) resolves in order: in-memory cache ([`getStudentByEmail`](../services/dataService.ts), canonical among duplicates by latest `lastLoginAt`) → Firestore query by normalized email → optional **auto-provision** via [`addStudent`](../services/dataService.ts) (re-checks Firestore; per-email in-flight lock prevents duplicate docs on concurrent auth). Emails stored via [`normalizeStudentEmail`](../services/dataService.ts).
- **Archived students**: `isArchivedStudentEmail` returns true only when **every** roster row for that email is archived. Those users see an **Account archived** full-screen message and cannot open student routes.
- **Duplicate roster cleanup**: [`mergeAllDuplicateStudentRecords`](../services/dataService.ts) — Admin **Data Migration** or **Students** tab banner. Keeps the profile with the most stamps, reassigns signatures/rewards/nominations/planner/goals/quiz/typing data, deletes extra docs.
- **No In-App Password Change**: With Microsoft 365 login, credential management is handled by the identity provider. The Change Password UI has been removed.

### Student roster helpers (data service)
- **`getSchoolStudents()`**: Active **real** students — excludes `archived`, `Graduated*` grades, and **`grade: "Staff"`**. Use for teacher pickers, analytics participation, student attention, peer nominations, school highlights roll counts, and pending reward scans.
- **`getStudents()`**: Active participation profiles **including Staff** — use for quiz/typing leaderboards and [`fetchLeaderboardData`](../services/dataService.ts) where the **Staff** filter is needed.
- **`getAdminStudentDirectoryFromCache()`**: All real students including **archived**, excluding Staff — **Admin Console → Students** tab.
- **`archiveStudents(ids)` / `unarchiveStudents(ids)`**: Update Firestore and the in-memory `cachedStudents` list.
- **`getStudentByEmail()` / `resolveStudentForAuthEmail()`**: Login and student resolution; see **Student login** above.
- **`getStudent(id)`**: Returns any document (including archived and Staff) for deep links and game profiles.
- **`getAllStudents()`**: Raw Firestore read of every `students` document (admin/diagnostics).

### Real-Time Passport
- **Subscriptions**: The `StudentPassport` component uses `onSnapshot` from Firestore. This opens a WebSocket connection that pushes changes immediately.
- **Optimistic UI**: While not strictly "optimistic" (since we wait for the server push), the latency is low enough (~100ms) that it feels instant.
- **Stamp History**: Clicking a cell opens a modal that filters the local signatures state by `subject` and `value`. This avoids an additional network request.

### Speed Type (Values Lab)
- **Location**: **Values Lab** → **Speed Type** tab ([`ValuesLearning.tsx`](../components/ValuesLearning.tsx) → [`ValuesTypingGame.tsx`](../components/typing/ValuesTypingGame.tsx)).
- **UI components**: [`TypingTest.tsx`](../components/typing/TypingTest.tsx) (solo typing engine), [`TypingRaceLobby.tsx`](../components/typing/TypingRaceLobby.tsx) (join next minute-aligned room), [`TypingRaceLive.tsx`](../components/typing/TypingRaceLive.tsx) (countdown + race + results).
- **Modes**: **Solo practice** (passage per student + fortnight via progress) and **live races** (minute-aligned rooms — join lobby, 3s countdown, same passage for all racers in that room).
- **Solo story rotation**: [`typing_progress/{studentId}`](../services/typingGame.ts) stores `periodKey`, `variantIndex` (0–2), and `storiesCompleted`. On **complete**, [`advanceTypingProgress`](../services/typingGame.ts) moves to the next variant (wraps 2 → 0). Exit without finishing keeps the same story. LocalStorage fallback (`values_passport_typing_progress`) if Firestore write fails. New fortnight resets variant tracking when `periodKey` changes.
- **Scoring**: WPM = `(correctChars / 5) / minutes`; **adjusted WPM** = `WPM × (accuracy / 100)`. **Leaderboard** uses each student’s **all-time best** adjusted WPM on `typing_scores/{studentId}` — a new run only replaces the stored score when it beats the previous best (scores do not reset each fortnight). **Fortnight bests** for achievements and engagement are tracked separately on the same doc (`fortnightPeriodKey`, `fortnightAdjustedWpm`, etc.) via [`updateTypingHighScore`](../services/typingGame.ts) and [`computeTypingEngagementSnapshot`](../services/studentEngagement.ts). The Speed Type menu shows **Your best score** (all-time).
- **Passages**: Three variants per school fortnight (`periodKey` e.g. `2026-T1-F2`), themed to values integration; evergreen fallback outside term. Live races pick variant by `raceId % 3` via [`pickRacePassage`](../data/typingPassages.ts).
- **Anti-cheat (client)**: Paste/drop blocked; sequential character entry; keystroke timeline; wrong keys count as errors without advancing. **Server**: Cloud Function [`validateTypingScore`](../functions/src/typingScoreValidation.ts) (Firestore trigger on `typing_scores` create/update) removes docs that fail bounds checks (WPM ≤ 180, consistent adjusted WPM, etc.).
- **Firestore**: `typing_scores/{studentId}` (all-time best + optional fortnight fields); `typing_races/{raceId}` + `participants/{studentId}` (live race state); `typing_progress/{studentId}` (solo rotation). Rules in [`firestore.rules`](../firestore.rules). [`fetchTypingLeaderboard()`](../services/typingGame.ts) reads all score docs (client-side sort); a legacy composite index on `typing_scores` (`periodKey` + `adjustedWpm`) may remain in [`firestore.indexes.json`](../firestore.indexes.json) but is no longer required for the leaderboard query.
- **Leaderboard**: **School** → **Typing** tab (`#/leaderboard/typing`) via [`StudentTypingLeaderboard.tsx`](../components/leaderboard/StudentTypingLeaderboard.tsx); data from [`fetchTypingLeaderboard()`](../services/typingGame.ts) — **all-time** adjusted WPM, newest personal bests retained across fortnights.
- **Deploy**: After changing typing rules or indexes: `firebase deploy --only firestore:rules,firestore:indexes`. After changing validation logic: `cd functions && npm run build && firebase deploy --only functions:validateTypingScore` (or full functions deploy).

### Avatar customization
- **Storage**: `students/{id}.avatar` (DiceBear URL) and optional `avatarConfig` (seed, background, avataaars options). Built with [`buildAvatarUrlFromConfig`](../services/avatarUrl.ts); saved via [`updateStudentAvatarConfig`](../services/dataService.ts).
- **Student unlock gates** ([`AvatarEditor.tsx`](../components/AvatarEditor.tsx)): **Randomize** at ≥ 1 stamp; full option grid at ≥ 5 stamps (`FULL_CUSTOMIZATION_STAMP_THRESHOLD`). Stamp count from [`calculateStats`](../services/dataService.ts) on the student’s signatures.
- **Staff**: [`isStaffParticipantGrade`](../services/dataService.ts) → `forceFullCustomization` in AvatarEditor; no stamp requirement.
- **Where avatars show**: Student dashboard passport banner; quiz/typing leaderboards ([`LeaderboardFace`](../components/leaderboard/LeaderboardFace.tsx)); year-group avatar walls use raw `student.avatar` on [`YearGroupStandings`](../components/leaderboard/YearGroupStandings.tsx).

### Leaderboard, School highlights, and Wall of Fame
- **Nav**: In [`App.tsx`](../App.tsx), the link label is **School** (Building icon) for **students** and **Students** (Bar chart icon) for **teachers and admins**; both target **`/leaderboard`**. The nested route [`Leaderboard.tsx`](../components/Leaderboard.tsx) passes **`studentId`** to leaderboard views when the user has a participation profile (students and staff).
- **Staff participation**: Teachers/admins with a **Staff** profile see **Values Lab** and **My Planner** in the header ([`App.tsx`](../App.tsx)). Quiz and typing leaderboards include a **Staff** year filter ([`StudentQuizLeaderboard.tsx`](../components/leaderboard/StudentQuizLeaderboard.tsx), [`StudentTypingLeaderboard.tsx`](../components/leaderboard/StudentTypingLeaderboard.tsx)). **`STAFF_PARTICIPANT_GRADE`** (`"Staff"`) in [`dataService.ts`](../services/dataService.ts). Staff are **excluded** from year-group cohort maths ([`buildYearGroupLeaderboard`](../services/dataService.ts), [`getSchoolHighlightsPageData`](../services/dataService.ts)).
- **File map (leaderboard folder)**: `Leaderboard.tsx` (routes) · `LeaderboardLayout.tsx` (tabs + chrome) · `SchoolHighlights.tsx` · `GoodNewsFeedList.tsx` · `YearLevelSnapshotCard.tsx` · `YearGroupStandings.tsx` · `StudentQuizLeaderboard.tsx` · `StudentTypingLeaderboard.tsx` · `StudentLeaderboard.tsx` (staff WOF) · `LeaderboardShared.tsx` (filter cards, `getLeaderboardMetricUnit` — `POP_QUIZ` → **pts**, others as documented).

- **Layout** ([`LeaderboardLayout.tsx`](../components/leaderboard/LeaderboardLayout.tsx)): **Students** get tab-specific titles/subtitles (highlights, year groups, **Quiz**, or **Typing** — typing subtitle: all-time best adjusted WPM). **Staff** see **Wall of Fame** on the index tab; **Quiz** / **Typing** tabs show the same student-facing titles when selected. Tabs: **Highlights** / **Students** (staff index) · **Year groups** · **Quiz** · **Typing** (all roles).
- **Student quiz leaderboard** (`#/leaderboard/quiz`): [`StudentQuizLeaderboard.tsx`](../components/leaderboard/StudentQuizLeaderboard.tsx) — [`fetchLeaderboardData('POP_QUIZ')`](../services/dataService.ts); podium + list with search and year filter (**All years**, **Year 7–12**, **Staff**). Logged-in user row highlighted when `studentId` matches.
- **Student typing leaderboard** (`#/leaderboard/typing`): [`StudentTypingLeaderboard.tsx`](../components/leaderboard/StudentTypingLeaderboard.tsx) — [`fetchTypingLeaderboard()`](../services/typingGame.ts); ranked by **all-time best adjusted WPM**; same filters including **Staff**.

- **Student index route** (`#/leaderboard`): **Not** the individual Wall of Fame. [`SchoolHighlights.tsx`](../components/leaderboard/SchoolHighlights.tsx) calls **`getSchoolHighlightsPageData(studentId)`** ([`dataService`](../services/dataService.ts)) — one read of `getAllSignatures` + `getAllClaimedRewards` and roster reload.
  - **Snapshot boards**: Two cards via [`YearLevelSnapshotCard`](../components/leaderboard/YearLevelSnapshotCard.tsx) — **my year** (violet border) when the student’s grade normalises to `Year 7`–`Year 12`, and **Whole school** (blue border). Each card shows the **grade label**, optional **all-time shared stamps total** for that scope (not “on roll” headcount), and **milestone** bullet lines from `milestoneLines` (7-day and cohort story copy). Styling is **larger, higher-contrast type** for titles, stamp line, bullets, and bold numerals. There is no separate “Your year and whole school” page title, no **Each year level** grid on this page, and no 7-day stamp/claim **stat boxes** on these cards.
  - **Feed** ([`GoodNewsFeedList`](../components/leaderboard/GoodNewsFeedList.tsx)): Interleaved list (no names) mixing **7-day** teacher **stamps** and **claimed achievements**, plus **synthetic** rows — **school-wide milestones** and **my year** milestones (from the same `YearLevelSnapshot` logic) and **fun stats** (e.g. highlight value, school totals). Item kinds include `stamp`, `claim`, `schoolMilestone`, `yearMilestone`, `funStat` ([`GoodNewsFeedItem`](../services/dataService.ts), [`getSchoolHighlightsPageData`](../services/dataService.ts)). Section heading: **What is happening at school** (newspaper icon).
  - **Other blocks** on the same page: **Values in focus (school, 7 days)** (horizontal bars by value), **Goals the school worked toward (7 days)** (top claimed types + link to achievements when `studentId` is set), optional empty/highlight footers — as implemented in the component. Earlier **intro paragraphs**, **Values / Goals** subtitle lines, **gentle invitation** strip, and **Each year level** copy were **removed** from this screen.

- **Staff index route** (`#/leaderboard`): Unchanged **Wall of Fame** — [`StudentLeaderboard.tsx`](../components/leaderboard/StudentLeaderboard.tsx) (filters, podium, list); filters in [`leaderboard/LeaderboardShared.tsx`](../components/leaderboard/LeaderboardShared.tsx). **Avatars** on the staff podium and list use [`LeaderboardFace`](../components/leaderboard/LeaderboardFace.tsx): [`resolveStudentAvatarUrl`](../services/avatarUrl.ts) for the `src`, plus `onError` to a name-based DiceBear URL so a missing or broken Firestore `avatar` does not show a broken image. The same component is used on the **student** [`StudentQuizLeaderboard`](../components/leaderboard/StudentQuizLeaderboard.tsx) podium and list. ([`YearGroupStandings`](../components/leaderboard/YearGroupStandings.tsx) avatar wall still uses raw `student.avatar` strings.)

- **Year groups** (`#/leaderboard/year-groups`): [`YearGroupStandings.tsx`](../components/leaderboard/YearGroupStandings.tsx) for all roles. **Rank only** in the public UI — no cohort **average** or **total** stamp numbers for ordering. **Sorting** uses **mean** stamps per student per year in [`buildYearGroupLeaderboard`](../services/dataService.ts) (see `YearGroupLeaderboardRow`: `meanStamps`, plus `totalStamps` / `studentCount` on the row for data/reuse); the mean is **not shown**. **Top six** year groups: **two-row podium** (2nd / 1st / 3rd, then 4th / 5th / 6th). Cards: **place chip** (1st–6th), year name, **full avatar wall** for that year (all students on the roster in leaderboard data, scrollable; [`fetchLeaderboardData`](../services/dataService.ts)), optional **Your stamps** for the logged-in student’s year only, coloured **plinth**; no large **Y7-style** ring badges above the card and no **group/users** icon in the card. **7th place onward**: **Other year groups** table in the same panel, rank + year + **avatar strip**; **Your stamps** column for **students** on their year only. **No** long explanatory **intro** paragraph. [`Leaderboard.tsx`](../components/Leaderboard.tsx) passes **`studentId`** only for **STUDENT** role.

- **Rank display** (staff Wall of Fame only): Table rank reflects the **current filter** (e.g. a value or year), not a single global position.

- **Podium + list**: **Staff** Wall of Fame ([`StudentLeaderboard.tsx`](../components/leaderboard/StudentLeaderboard.tsx)): top 3, then list from rank 4. **Students** on **Quiz** ([`StudentQuizLeaderboard.tsx`](../components/leaderboard/StudentQuizLeaderboard.tsx)) or **Typing** ([`StudentTypingLeaderboard.tsx`](../components/leaderboard/StudentTypingLeaderboard.tsx)): same pattern for quiz scores or adjusted WPM respectively.

- **Visibility**: Student **School** view has no per-student Wall of Fame. **Archived** / **excluded** students: see [`fetchLeaderboardData`](../services/dataService.ts) and **`isStudentShownOnLeaderboard`**; **`reloadStudentsCacheFromFirestore`** before fetch; `initializeData` loads students from Firestore.

### Student attention (teacher dashboard)
- **Location**: **Teacher Console** → **Student attention** tab ([`TeacherAttentionPanel`](../components/TeacherAttentionPanel.tsx)), next to **Award** so staff can move from “who to notice” to awarding quickly.
- **Data**: **No new collections.** On load, **`reloadStudentsCacheFromFirestore`** + **`getAllSignatures`**, then [`buildStudentAttentionRows`](../services/studentAttention.ts)(`students`, `signatures`, `now`). At ~school scale, full-signature read matches the same pattern as [`fetchLeaderboardData`](../services/dataService.ts) (client-side aggregate).
- **Roster scope**: All active **`getSchoolStudents()`** by default, or only grades in the teacher’s Firestore **`assignedGrades`** when that array is non-empty.
- **Limits**: **Whole school** view shows up to **20** students; **per-year** view (Year 7, Year 8, …) shows up to **5** in that year. A **View** control switches one screen at a time. **Search** filters before the limits are applied.
- **Sort modes**: “Needs attention” (composite: never stamped / days since last stamp / 7d count / below peer median / gaps, then name) plus alternatives (stale, peers, gaps) — all client-side.
- **Actions**: **Award** uses current gap heuristics to prefill subject/value when possible; **student name** links to `#/student/:id` (Values Passport tab — default) — see **Student profile (deep link)** below.
- **Exclusions**: Display names in [`STUDENT_NAMES_EXCLUDED_FROM_ATTENTION`](../services/studentAttention.ts) (e.g. **Student Test**) are filtered out of attention rows and cohort stats for this feature.

### Student profile (deep link)
- **Route**: `#/student/:id` — [`StudentDetailView`](../components/StudentDetailView.tsx) (teachers and admins from leaderboard, Student attention, etc.).
- **Tabs**: **Values Passport** is the **default** when no `tab` query is set. **`?tab=achievements`** opens **Achievements**. Tab buttons update the query with `setSearchParams` so refresh and deep links stay consistent.
- **Passport tab**: [`StudentPassport`](../components/StudentPassport.tsx) grid, then **[`StampHistorySection`](../components/StampActivityFeed.tsx)** with **`commentsOnly`** — all teacher comments on that student’s stamps, newest first (subject, value, teacher, date, quoted note). Real-time via `subscribeToSignatures` in `StudentDetailView`.

### Teacher Activity Feed
- **All Activity / My Activity**: Toggle to view all stamps or only stamps awarded by the logged-in teacher. Filtering uses `teacherName` match.
- **Teacher Initials**: Avatar circles show first + last initial (e.g., "JK" for James Kakanis). Honorifics (Mr, Mrs, Ms, Miss, Dr, Prof, Sir, Dame) are excluded.

### Teacher engagement (console)
- **Purpose**: Private, low-pressure prompts, weekly theme copy, impact summaries, and milestone badges for the logged-in teacher. There is no teacher-vs-teacher leaderboard.
- **Data**: Metrics are **derived client-side** from all signatures matching the teacher's `teacherName`, plus legacy rows where `teacherName === "Current Teacher"` (same merge as Teacher Corner insights). Uses `getAllSignatures()` when the Teacher Console loads or after awarding / approving a nomination.
- **Time zones**: Week boundaries use the **browser's local calendar** (Monday-start week via date-fns). NSW staff devices are typically aligned with the school week.
- **Term**: "First stamp this term" uses [`schoolCalendar.ts`](../schoolCalendar.ts) term ranges; stamp timestamps use an inclusive end-of-day on the term's end date.
- **Fortnight**: Rolling **14 calendar days** ending at the end of "today" for the "10 different students" reach badge.
- **Impact snippet**: Last **7 calendar days** (inclusive): unique students stamped; "first stamp from you" counts students whose **earliest** signature from this teacher falls in that window (counted once per student).
- **Bulk awards**: A bulk batch is inferred when two or more signatures share the same teacher, subject, value, sub-value, note, and timestamps within **2 minutes** (aligned with activity feed grouping).
- **Nomination milestone**: Prefer `source === 'NOMINATION'`; older rows use note prefixes `Self-Advocacy` or `Nominated by`.
- **Streaks**: "Steady rhythm" = at least **three Mon–Fri school days** in the current week with at least one stamp. "Fresh lens" = on **each** day you stamped this week, at least one core value appears that was not used on any **earlier** stamped day that week (requires two or more stamped days).
- **Comeback copy**: If the last stamp was **7+ days** ago, a **cosmetic** message says the next stamp counts double toward a personal engagement goal; student points are unchanged.
- **Badge celebrations**: Newly earned badges trigger short confetti once per badge per browser (localStorage under `vp_teacher_badge_toasts_v1`); first load marks existing badges as already seen (`vp_teacher_engagement_init_v1:` + teacher key) so teachers are not spammed on first visit.
- **UI**: [`TeacherEngagementPanel.tsx`](../components/TeacherEngagementPanel.tsx) is embedded in **Values Development → My Insights** ([`TeacherInsights.tsx`](../components/TeacherCorner/TeacherInsights.tsx)). [`TeacherInsights`](../components/TeacherCorner/TeacherInsights.tsx) loads [`getAllSignatures()`](../services/dataService.ts) once on mount, filters to the logged-in teacher (including legacy `Current Teacher` rows), and passes that array into the panel—same filter as the charts below. Logic lives in [`services/teacherEngagement.ts`](../services/teacherEngagement.ts). Optional empty-state prompt strings remain available as `pickAwardEmptyPrompt` / `AWARD_EMPTY_PROMPTS` if reused elsewhere.
- **Milestone strip (copy layout)**: When a **2026 integration** focus exists, the indigo **School values integration** header already shows theme, quote, and events. Inside **Your week & milestones**, the duplicate **weekly** line is omitted; [`pickDailyNudge(teacherKey, now, { compactSchoolFocus: true })`](../services/teacherEngagement.ts) uses short action-only tips so **Today** does not repeat the core/sub value names. **This week** merges 7-day unique-student reach (and optional first-stamp-from-you count) with Mon–Fri active school-day count in one paragraph, plus a single rhythm line (goal: 3+ weekdays).
- **2026 school integration themes**: When the device date is in **2026** and falls in a mapped term week, prompts use the whole-school calendar in [`valuesIntegrationCalendar2026.ts`](../valuesIntegrationCalendar2026.ts) (see below). Otherwise weekly/daily copy falls back to the generic templates.

### Values integration calendar (2026)
- **Data**: [`valuesIntegrationCalendar2026.ts`](../valuesIntegrationCalendar2026.ts) lists segments per `termId` (matching [`SCHOOL_TERMS`](../schoolCalendar.ts)) and inclusive **week-within-term** bounds. Each segment has `coreValue` ([`CoreValue`](../types.ts)), a **display-only** `subValueLabel`, `quote`, and optional `events` (e.g. public holidays or school events).
- **Week index (integration only)**: [`getTermAndIntegrationWeekInTerm(date)`](../schoolCalendar.ts) uses Monday-start weeks from [`getValuesIntegrationWeekAnchor(term)`](../schoolCalendar.ts). **Term 1** uses the Monday **one week before** the official term start week so printed labels (e.g. "Week 9" = Non-Violence in late March) line up; Terms 2–4 use the Monday of the official start week. Badges and planner-style logic still use [`getTermAndWeekInTerm`](../schoolCalendar.ts) from `term.start`.
- **Lookup**: `getValuesIntegrationFocus(date)` returns `null` outside 2026, in holidays between terms, or if `weekInTerm` is not covered by any segment (verify segment ranges against the printed calendar after the first term).
- **Teachers**: Indigo **School values integration** block at the top of [`TeacherEngagementPanel.tsx`](../components/TeacherEngagementPanel.tsx). [`getWeeklyThemeLine`](../services/teacherEngagement.ts) and [`pickDailyNudge`](../services/teacherEngagement.ts) prefer this focus when non-null; the panel suppresses the extra weekly sentence in the green section when the indigo block is shown (see **Milestone strip** above).
- **Students**: [`Dashboard.tsx`](../components/Dashboard.tsx) shows a **This week at school** card when focus exists.
- **Stamps**: Sub-value labels on the calendar are **not** auto-applied to the award form; all 20 sub-value labels from `valuesIntegrationCalendar2026.ts` are included in their respective `CORE_VALUES[...].subValues` catalogs in `constants.ts`. **Award Stamps** and stamp edits require a catalog sub-value before save ([`TeacherConsole.tsx`](../components/TeacherConsole.tsx), [`EditMyStampModal.tsx`](../components/EditMyStampModal.tsx)); [`addSignature`](../services/dataService.ts) rejects empty tags.

### Passport Subjects & Locations
Catalog is defined in [`constants.ts`](../constants.ts) as **`ACADEMIC_SUBJECTS`** + **`LOCATION_SUBJECTS`** (combined into **`SUBJECTS`**). A startup check ensures every subject is in exactly one bucket.

- **Academic subjects** (stamp requests → **`assignedSubjects`** teachers, school-wide): English, Math, Science, Art, Music, Japanese, History, Geography, Technology, PDHPE, EHV, Electives.
- **Locations and events** (stamp requests → **`homeroomGrades`** teachers for the nominee’s year): Homeroom, Study Period, Library, Playground, Sport, Excursions, Assembly, Sports Carnivals, Camp.
- **UI:** [`StudentPassport.tsx`](../components/StudentPassport.tsx) and the student **Request Stamp** modal use these lists (grouped optgroups on the dashboard). [`utils/subjectCatalog.ts`](../utils/subjectCatalog.ts) merges Admin **Settings** subjects for gap detection.

### Stamp requests (nominations)
Students submit via **Request Stamp** on [`Dashboard.tsx`](../components/Dashboard.tsx) (SELF or PEER, subject, value, sub-value, reason).

| Rule | Detail |
|------|--------|
| **Rate limits** | One **SELF** request per nominator per calendar week (Mon start); one **PEER** request per nominator per calendar day. All statuses count. Enforced in [`addNomination`](../services/dataService.ts). |
| **Academic routing** | Teachers with that subject in `assignedSubjects`. |
| **Location routing** | Teachers with the **nominee’s** grade in `homeroomGrades`. |
| **Fallback** | If no match, all staff emails are stored on `reviewerEmails`. |
| **Teacher inbox** | [`getPendingNominations`](../services/dataService.ts) filters by `reviewerEmails` (indexed query + legacy fallback). |
| **Admin inbox** | [`TeacherConsole`](../components/TeacherConsole.tsx) receives `viewerRole` from [`App.tsx`](../App.tsx); admins see **all** pending requests. |
| **Admin setup** | **Teachers** tab: edit **Subjects taught** / **Homeroom years**; **Routing coverage** and amber **Routing gaps** panels. Logic: [`nominationRouting.ts`](../services/nominationRouting.ts), [`subjectCatalog.ts`](../utils/subjectCatalog.ts). |
| **Weekly digest** | [`digestWeekly.ts`](../functions/src/digestWeekly.ts) counts pending requests for each teacher’s queue (admins: all pending). |

**Firestore index** (production): `nominations` — `status` ASC + `reviewerEmails` ARRAY CONTAINS — in [`firestore.indexes.json`](../firestore.indexes.json). Deploy with `firebase deploy --only firestore:indexes`.

### Student engagement achievements
- **CUSTOM** ids (private practice, not stamps): `intention-first`, `intention-5`, `intention-10`, `intention-25`, `intention-50`; `reflection-first`, `reflection-5`, `reflection-10`, `reflection-25`, `reflection-words-250`, `reflection-words-1000`, `reflection-five-values`; `goal-checkin-first`, `goal-checkin-5`, `goal-checkin-10`; **Speed Type**: `typing-first`, `typing-wpm-20`, `typing-wpm-35`, `typing-wpm-50`, `typing-accuracy-95`, `typing-perfect`, `typing-stories-3` (fortnight bests from `typing_scores` fortnight fields + `typing_progress.storiesCompleted` this fortnight).
- **Sub-value collectors** (stamps, IMPOSSIBLE): `subvalues-truth`, `subvalues-love`, `subvalues-peace`, `subvalues-right-conduct`, `subvalues-non-violence` — unlock when the student has at least one stamp in that core value for **each** catalog sub-value in `CORE_VALUES` (case-insensitive tag match on `signature.subValue`). Progress shows `covered / total` (e.g. 12/21 Truth sub-values). Logic: [`countStampedSubValuesForCoreValue`](../services/studentEngagement.ts).
- **Fortnight key**: `{year}-T{termId}-F{ceil(weekInTerm/2)}` via [`getFortnightPeriodKey`](../services/studentEngagement.ts).
- **Reset progress**: `resetStudentProgress` / `resetAllProgress` delete all three engagement collections for affected students.

### Statistics & Achievements
- **Client-Side Calculation**: Given the dataset size (~150 students, ~1000s of signatures), statistics and achievement progress are calculated client-side in `dataService.ts`. Pass optional **`StudentEngagementStats`** into `calculateStudentAchievements` for engagement badges.
- **Efficiency**: Calculations are memoized or run only on data updates to prevent performance bottlenecks.

### Student Planner & Goals
- **View Logic**: Supported views include `Term`, `Month`, and `Week`.
- **Modes**: `Calendar`, **My Tasks**, and **My Goals** (top-level tabs in [`StudentPlanner.tsx`](../components/StudentPlanner.tsx)).
- **My Tasks**: [`PlannerTasksView.tsx`](../components/PlannerTasksView.tsx) — all planner items in three sections (Tasks, Homework, Assignments) via [`groupPlannerItemsByCategory`](../utils/plannerDisplay.ts); incomplete sorted by due date; per-section **Completed (N)** collapse; section **+** opens add modal with category preset.
- **Add item**: [`PlannerAddItemModal.tsx`](../components/PlannerAddItemModal.tsx) — title, due date (`type="date"`), category; calendar defaults to selected day, tasks tab defaults to today.
- **Goals Integration**: Students switch to **My Goals** for yearly/subject/life goals.
    - **Goal Types**: `YEARLY`, `SUBJECT`, and `LIFE` goals.
    - **Persistence**: Goals are stored in the `goals` collection in Firestore, linked by `studentId`.
- **Daily intentions on planner**: [`subscribeToDailyIntentions`](../services/dataService.ts) (composite query `studentId` + `ownerEmail`). Sidebar behaviour by selected date:
    - **Today**: Edit text and Save; optional value/sub-value tags shown if set from dashboard; server rejects non-today `dateKey`.
    - **Past**: Read-only display (tags + bordered quote text); message that past intentions cannot be changed.
    - **Future**: No editor; message that future intentions are not allowed.
- **Dashboard intentions**: [`DailyIntentionCard.tsx`](../components/DailyIntentionCard.tsx) — full value/sub-value pickers, saved-state card UI, link to planner. Same Firestore doc as planner for today.
- **Term Navigation**: The planner defaults to the current term based on `SCHOOL_TERMS` from [`schoolCalendar.ts`](../schoolCalendar.ts).
- **Data Fetching**: Real-time subscription to `planner`, `goals`, and `daily_intentions` in Firestore.
- **Dashboard Next Up**: [`Dashboard.tsx`](../components/Dashboard.tsx) subscribes via `subscribeToPlannerItems`. Up to three incomplete items from [`getNextUpItems`](../utils/plannerDisplay.ts) — overdue first, then due today or this calendar week (Mon–Sun via [`getLocalWeekRange`](../schoolCalendar.ts)), then soonest due. Rows use [`PlannerItemRow`](../components/PlannerItemRow.tsx) with circle checkboxes (`updatePlannerItem` toggles `isCompleted`); due pills from [`formatPlannerDueLabel`](../utils/plannerDisplay.ts) (`Overdue`, `Today`, `Tomorrow`, or `EEE d MMM`).
- **Planner day list**: Same `PlannerItemRow`; incomplete items above completed on the selected day; due pill + category label.
- **UI Architecture**: Uses a Flexbox layout with a fixed sidebar for navigation and a main content area that expands to fit the screen height.

### Stamp history (dashboard & teacher student view)
- [`StampHistorySection`](../components/StampActivityFeed.tsx) on [`Dashboard.tsx`](../components/Dashboard.tsx): all signatures for the student, sorted newest first, with subject, value, sub-value, teacher name, date/time, and teacher comment (or “No comment on this stamp”). Scrollable (`max-h` ~32rem). Empty state when no stamps.
- **Teacher student view**: Same component on [`StudentDetailView`](../components/StudentDetailView.tsx) below the passport with **`commentsOnly`** — only stamps that have a `note`, still newest first.
- Per-cell history remains in [`StudentPassport`](../components/StudentPassport.tsx) via `StampHistoryModal`.

### Student engagement (Firestore client)
- **`getEngagementOwnerEmail()`**: `auth.currentUser.email` or first `providerData` email (lowercase); must align with rules `authEmailLower()`.
- **Subscriptions**: `subscribeToDailyIntentions`, `subscribeToValueReflections`, `subscribeToGoalCheckIns` — permission-denied falls back to empty list in callbacks.
- **`getEngagementDataForStudent`**: Used on dashboard load for achievements; catches errors and returns empty stats so loading never hangs.
- **Mutations**: `upsertDailyIntention`, `addValueReflection`, `upsertGoalCheckIn` return `{ ok, userMessage }` or `{ ok, intention }` with permission-denied hints referencing rules deploy.
- **Admin reset**: `resetStudentProgress` / `resetAllProgress` delete engagement docs for affected students.

### School Analytics (Admin)
- **Aggregated Stats**: Calculates school-wide metrics (total stamps, participation rate, value distribution) by fetching all signatures. **Roster size and participation/login rates** use [`getSchoolStudents()`](../services/dataService.ts) so **staff participation profiles** (`grade: "Staff"`) do not inflate student counts.
- **Visualizations**: Uses `recharts` for data visualization (Bar charts for values, Line charts for trends).
- **Performance**: Fetches all data on load. For larger datasets (>5000 signatures), this should be migrated to server-side aggregation or Firebase Extensions (e.g., "Aggregate Counters").

## Security Rules (Firestore)
- **Engagement collections** (`daily_intentions`, `value_reflections`, `goal_check_ins`): Student-only read/write via `ownerEmail` and/or `isOwnStudentData(studentId)`. Field validators (`validDailyIntentionData`, etc.) enforce sizes and required keys. **`authEmailLower()`** supports Microsoft tokens where email is on `preferred_username`.
- **Speed Type** (`typing_scores`, `typing_races`, `typing_progress`): Authenticated read; writes require `isOwnStudentData(studentId)` (or `participantId` for race participants). Score docs validate WPM/accuracy bounds on create/update. See [`firestore.rules`](../firestore.rules).
- **General (stamps, planner, goals, etc.)**: Authenticated read/write as documented in [`firestore.rules`](../firestore.rules); teachers award stamps; students write planner/goals.
- **Email / digest collections**: Client create rules for queues/preferences, `unseen_email_blast_requests`, and `family_recap_blast_requests`; server-written audit collections (`achievement_email_sent`, `unseen_stamps_email_sent`, `digest_sent`, `family_recap_sent`) allow authenticated read access for the Admin Console **Sent Emails** tab and deny client writes (`allow write: if false`).
- **Deploy**: After rule or index changes, run `firebase deploy --only firestore:rules,firestore:indexes` before testing in production. Current composite indexes include `signatures` (studentId + timestamp), engagement collections (studentId + ownerEmail), and **`nominations` (status + reviewerEmails)** for the teacher Review Requests inbox. A legacy **`typing_scores` (periodKey + adjustedWpm)** index may remain but is not required for the all-time typing leaderboard.

## Deployment
- The app is configured for deployment on **Vercel** or **Firebase Hosting**.
- **Build Command**: `npm run build` (runs `tsc && vite build`).
- **Vercel Web Analytics**: Enabled on the `values-passport-v1` project. The SPA injects `@vercel/analytics` via [`VercelAnalytics`](../components/VercelAnalytics.tsx) (authenticated routes) and a bare `<Analytics />` on [`Login.tsx`](../components/Login.tsx). Student detail URLs are sent as `/student/:id`. Events are production-only; after deploy, a `/_vercel/insights/view` request should return 2xx.
- **Root TypeScript scope**: [`tsconfig.json`](../tsconfig.json) **`exclude`s `functions/`**. The SPA does not type-check Firebase Cloud Functions; those use [`functions/tsconfig.json`](../functions/tsconfig.json) and dependencies under **`functions/package.json`**. This prevents Vercel (or any root `tsc`) from failing on `firebase-admin` / `firebase-functions` imports.
- **Cloud Functions**: From `functions/`, run `npm run build` before `firebase deploy --only functions` (see **Email notifications** above).
- **Configuration**:
    - `vercel.json` (if applicable) for Vercel.
    - `firebase.json` and `.firebaserc` for Firebase Hosting and CLI operations.
- The output `dist` folder is static and can be deployed to any static host.

### Admin Console (student directory) — behaviour summary
- **Roster**: Lists **real students only** ([`getAdminStudentDirectoryFromCache`](../services/dataService.ts)); staff participation profiles (`grade: "Staff"`) are hidden. **Duplicate email banner** when two or more visible rows share an email; **Merge Duplicates** runs [`mergeAllDuplicateStudentRecords`](../services/dataService.ts) (also on **Data Migration** tab).
- **Parent contact import**: **Import Parent Info** opens [`ParentContactImportModal.tsx`](../components/ParentContactImportModal.tsx) ([`utils/studentParentImport.ts`](../utils/studentParentImport.ts) + [`bulkUpdateStudentParentContacts`](../services/dataService.ts)). Accepts school roll `.xlsx` (parsed client-side via `DecompressionStream` + `DOMParser`) or `.csv` files, matches rows by `STUDENT_EMAIL`, imports `EMAIL1` (`parentEmail`) and `TITLE` (`parentName`), ignores extra columns (`SURNAME`, `PREF_NAME`, `HOUSE`, `EMAIL2`, `DOB`, etc.), and leaves `parentDigestEnabled` off by default.
- **Sort**: Click **Name** (first-name order), **Grade** (numeric from grade string), or **Last login** (`lastLoginAt`; students who have never signed in sort as `0`); click again to reverse. Inactive columns participate as secondary sort.
- **Last login**: Read-only column from `Student.lastLoginAt` (Unix ms on the Firestore student doc). Updated when a student opens the app via [`updateLastLogin`](../services/dataService.ts) from [`NotificationSystem.tsx`](../components/NotificationSystem.tsx) after the Welcome Back check. Shows **Never** when unset; otherwise relative text (e.g. “3 days ago”) with full datetime on hover. **Emerald** styling when login was within the last **14 days** (same window as Analytics **logged in recently**).
- **Selection**: Per-row checkbox; header selects/deselects all **currently visible** rows (respects search + **Show archived**). Bulk **Archive** / **Restore** counts only rows that are active vs archived.
- **Permanent delete**: Removes the Firestore `students` document; distinct from archive. Confirmation copy directs admins to prefer archive when removing access only.
- **Family Emails tab**: [`AdminFamilyRecapEmails.tsx`](../components/admin/AdminFamilyRecapEmails.tsx), [`FamilyRecapEmailCard.tsx`](../components/admin/FamilyRecapEmailCard.tsx), [`FamilyRecapCommentItem.tsx`](../components/admin/FamilyRecapCommentItem.tsx), [`FamilyRecapSendBar.tsx`](../components/admin/FamilyRecapSendBar.tsx), and [`utils/familyRecapEmail.ts`](../utils/familyRecapEmail.ts). Loads active school students (`getSchoolStudents`) and `getAllSignatures()`, orders comments **newest first**, caps displayed comments at **10** (`MAX_RECAP_COMMENTS`), and enforces a maximum of **1 self-nominated** (`Self-Advocacy:`) and **2 peer-nominated** (`Nominated by ...:`) comments per email. Admins can click any comment in the preview to edit and save its wording directly to Firestore (`updateSignatureAsStaff`), strip nomination prefixes in one click, or hide/swap out comments (which automatically promotes the next newest eligible comment). Shows sender (`noreply-VP@sathyasai.nsw.edu.au`) and Secondary School Reply-To (`schooloffice_d@sathyasai.nsw.edu.au`). **Send test** and **Send all family recaps** trigger `onFamilyRecapBlastRequested` (Graph HTML send); copy/mailto remain available.
- **Sent Emails tab**: [`AdminSentEmailsTab.tsx`](../components/admin/AdminSentEmailsTab.tsx), [`UnseenStampsCampaignCard.tsx`](../components/admin/UnseenStampsCampaignCard.tsx), [`utils/unseenStampsEmailTemplate.ts`](../utils/unseenStampsEmailTemplate.ts), and [`services/sentEmailsService.ts`](../services/sentEmailsService.ts). Includes a **5+ Unseen Stamps Re-Engagement Campaign** card at the top (showing eligible student counts, a live preview drawer of each student's styled email with their teaser comments, and a **Send Unseen Reminders Now** button backed by `onUnseenEmailBlastRequested`), followed by a unified chronological audit log of all automated outbound emails recorded in `unseen_stamps_email_sent`, `achievement_email_sent`, `digest_sent`, and `family_recap_sent`.
