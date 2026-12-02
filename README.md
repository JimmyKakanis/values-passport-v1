# Values Passport

## Overview

The **Values Passport** is a gamified positive behaviour support system for Sathya Sai College. It replaces traditional paper-based "values passports" with an engaging, interactive digital web application.

- **For Students:** A digital "Passport" that tracks signatures (stamps) for demonstrating core values (Truth, Love, Peace, Right Conduct, Non-Violence). It features real-time updates, achievement unlocking, leaderboards, and a learning lab.
- **For Teachers:** A powerful console to award stamps, manage nominations, view student progress, and access professional development resources regarding values education.
- **Security:** Integrated with Microsoft 365 Authentication and Firebase for secure, domain-locked access.
- **Admin:** Student directory with search, sort by grade, first name, or last login, **Last login** column (relative time; 14-day highlight), multi-select, **archive** (soft-remove from lists and sign-in) vs **permanent delete**, and optional **Show archived** to restore.
- **Settings:** In-app **Settings** (`#/settings`) for email notification preferences, **avatar customization** (students and staff with a linked profile), and feedback—see `docs/architecture.md` and `docs/technical.md`.

## Features

### 📌 Student dashboard (2026)
- When the device date is in **2026** and a school integration theme applies, students may see a **This week at school** card aligned with the college’s printed values-integration calendar.
- **Daily intention** (private): set one intention **per calendar day** with optional core value and sub-value. **Edit on the dashboard** (`DailyIntentionCard`) or **Planner** sidebar when **today** is selected. **Past days** are view-only; **future days** cannot be set ahead of time. Amber dots on the planner mark days that have an intention.
- **Stamp history**: full-width **Stamp history** below the passport lists all stamps and teacher comments, newest first (replaces the old five-item sidebar widget).
- **Request Stamp:** Self-nomination (one per week) or friend nomination (one per day). Requests route to the right teacher inbox — academic subjects to subject teachers, locations/events to homeroom teachers for the student’s year (see **Teacher Console** below).
- **Values Lab reflections** (private): save reflections in Values Explorer; unlock practice-based achievements (counts and word totals).
- **Values Lab Speed Type**: solo typing practice and live minute-aligned races; **all-time** high scores on **`#/leaderboard/typing`** (adjusted WPM; fortnight passages and achievements still rotate each school fortnight).
- **Fortnightly goal check-ins** (private): in **Planner → My Goals**, note progress each school fortnight (term weeks 1–2, 3–4, …).

### 🌟 Real-Time Gamification
- **Instant Feedback:** Students receive a "New Stamp" notification the moment a teacher awards it, complete with the teacher's note and specific sub-value focus.
- **Achievements:** An automated system tracks progress and unlocks badges (e.g., "The Optimist", "Subject Explorer") when milestones are met.
- **Celebrations:** Full-screen celebratory animations and confetti when students unlock major achievements or earn rewards.
- **Welcome Back Summaries:** If a student is offline, the app summarizes what they earned while away upon their next login.

### 📚 Student Portal
- **My Passport:** A visual grid showing mastery levels across **Academic Subjects** and **Locations & Events**. Locations include Homeroom, Study Period, Library, Playground, Sport, Excursions, Assembly, Sports Carnivals, and Camp. Click any cell to see stamps for that cell, or use **Stamp history** on the dashboard for a single chronological feed of everything.
- **My Goals:** A goal-setting area where students can create and track Yearly, Subject-specific, and Personal Life goals.
- **Values Lab:** A learning hub with definitions, sub-values, resources, Pop Quiz, and **Speed Type** (solo + live races).
- **Leaderboard / School:** **Students** — **`#/leaderboard`** (**School highlights**), **`#/leaderboard/year-groups`** (**Year group standings**; podium + your-year stamp), **`#/leaderboard/quiz`** (**Quiz leaderboard**; pop-quiz high scores, search/year filters, your row highlighted), **`#/leaderboard/typing`** (**Typing leaderboard**; **all-time** best adjusted WPM from Speed Type). **Teachers/admins** — header nav **Students** → **`#/leaderboard`** (**Wall of Fame** on the index tab); **Quiz** and **Typing** tabs for game leaderboards with a **Staff** year filter. Staff with linked profiles can appear on quiz/typing boards. Roster is refreshed from Firestore when the leaderboard loads. Optional **hide from leaderboard only** for test accounts (`excludeFromLeaderboard` or `LEADERBOARD_HIDDEN_STUDENT_EMAILS` in `constants.ts`). See `docs/technical.md` for details.

### 👨‍🏫 Teacher Console & staff participation
- **Staff game profile:** Teachers and admins keep their **Teacher** / **Admin** role but get a linked **`students/{id}`** doc (`grade: "Staff"`) on login so they can use **Values Lab** (Pop Quiz, Speed Type), **My Planner**, and appear on **Quiz** / **Typing** leaderboards. **Settings → Avatar** lets staff customize their leaderboard face immediately (no stamp unlock gates). Staff are excluded from year-group cohort maths. See `docs/technical.md` (**Authentication & roles**, **Staff participation**).
- **Quick Awarding:** Award stamps to individual students or bulk groups in seconds. Teachers must choose a **sub-value** (the specific quality recognised) before the stamp is saved.
- **Student attention:** A staff-only “fair recognition” view: who is due for a stamp, 7d peer context, and subject/value gaps, with a switch between whole school (capped) and one year at a time. Links open each student’s **Values Passport**; **Award** can jump over with a prefilled form when gaps suggest it. (See `docs/technical.md`.)
- **Activity Feed:** View all recent stamps or filter to "My Activity" (stamps you awarded). Teacher avatars show initials (e.g., JK).
- **Nomination Review:** Approve or reject student **Request Stamp** submissions. Teachers see only requests routed to them; **admins** see the full school queue. Routing: academic subjects → teachers with that subject assigned; locations/events → homeroom teachers for the nominee’s year (configured in Admin Console → Teachers).
- **Teacher Corner:** A dedicated professional development section with:
  - **Scenario Simulator:** Practise handling classroom situations.
  - **Value Deep Dives:** Resources and discussion prompts.
  - **Insights:** Track your own awarding habits, plus **Your week & milestones** (private prompts, impact summary, engagement badges, and optional **2026 whole-school values integration** theme when the date falls in a mapped term week).
- **Student Details:** View any student's full profile, passport (default tab), and achievement history. **`#/student/:id`** opens the **Values Passport** with a **Teacher comments** feed below the grid (newest first). Use **`?tab=achievements`** for the achievements tab. Archived students show an explanatory banner when opened by staff.

### Admin Console
- **Student directory:** Real students only (staff participation profiles with `grade: "Staff"` are hidden — they remain in Firestore for Values Lab / game leaderboards). Search, sort (grade, name, or last login), **Last login** column with relative timestamps, **duplicate email** alert with **Merge Duplicates**, bulk or single **Archive** / **Restore**, **Import Parent Info** (`.xlsx` / `.csv` upload matching `STUDENT_EMAIL` to import `EMAIL1` and `TITLE`), parent fields for weekly digests, reset progress, and permanent delete when required.
- **Family Emails:** Generate and preview app-styled **2026 Family Year-in-Review** emails (`AdminFamilyRecapEmails`, `FamilyRecapEmailCard`, `FamilyRecapSendBar`, `utils/familyRecapEmail.ts`) with teacher comments capped at 10 (max 3 per teacher, 1 self-nominated, 2 peer-nominated; interleaved so the same teacher is never three-in-a-row), saved drafts for hide / randomise / drag-reorder (`family_recap_drafts`), inline click-to-edit comment saving, tiered or universal templates, Secondary School `Reply-To` (`schooloffice_d@sathyasai.nsw.edu.au`), rich HTML / plain-text copy, and **in-app send** (test to yourself, then school-wide via Microsoft Graph `onFamilyRecapBlastRequested`). School send: hard-refresh Family Emails → check **Ready to send** → **Send all family recaps** once → confirm in **Sent Emails**. Details in [`docs/technical.md`](docs/technical.md).
- **Student Emails:** Second-person **2026 wrap-up** to each student’s school email (`AdminStudentWrapupEmails`, `StudentWrapupEmailCard`, `utils/studentWrapupEmail.ts`) — you-voice copy, snapshot, **5** teacher shout-outs (same mix/hide/randomise/drag drafts as family), login CTA, Year 10 growth close. **Send test** / **Send all** via `onStudentWrapupBlastRequested`. Skips 0-stamp students and missing school emails. Preview ships with the SPA; real send needs Functions + Firestore deployed.
- **Sent Emails & Re-Engagement Campaign:** View a unified chronological audit log of all automated Microsoft Graph emails (`AdminSentEmailsTab`, `services/sentEmailsService.ts`) across **Stamps Waiting** reminders, **Achievement Unlocked** notifications, **Weekly Digests** (student, teacher, parent), **Family Year-in-Review**, and **Student 2026 Wrap-up** sends with inline HTML previews. Includes the **5+ Unseen Stamps Re-Engagement Campaign** card (`UnseenStampsCampaignCard`, `utils/unseenStampsEmailTemplate.ts`) to preview each eligible student's styled email (featuring value pills, up to 2 teaser teacher comments, and a login CTA) and trigger a school-wide blast via `onUnseenEmailBlastRequested`.
- **Badges:** Track physical Values Badges (**20 stamps** in a value across **at least 6 subjects/settings**). See who has earned a badge, who is getting close (10+ stamps), and remaining stock vs 50 per value.
- **Analytics:** Participation and login rates count **school students only** (Staff profiles excluded).
- **Data Migration:** Includes **Merge Duplicate Students** when the same email has multiple roster rows (moves stamps onto one profile and deletes extras).
- **Teachers, Board Viewers & routing:** Authorize staff or external board viewers; set **role** (`TEACHER` | `ADMIN` | `VIEWER`, with optional custom initial password provisioning on creation); assign **Subjects taught** (academic stamp requests) and **Homeroom years** (location/event requests). **VIEWER** users get read-only access to the **Positive Student Comments** feed (`#/comments`, `ViewerCommentsFeed.tsx`) and **School Highlights / Leaderboards**.
- **Subjects list:** Maintain the dynamic subject list used on stamp forms (in addition to the built-in catalog in `constants.ts`).

## Getting Started

### Prerequisites
- Node.js (v18+)
- npm

### Installation

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/JimmyKakanis/values-passport-v1.git
    cd values-passport-v1
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Configure Firebase:**
    - Create a file `firebaseConfig.ts` in the `src` folder (or root, depending on structure).
    - Paste your Firebase configuration keys.

4.  **Run Development Server:**
    ```bash
    npm run dev
    ```

## Project Structure
- `components/`: React UI components (Dashboard, Passport, Console, Notifications, Settings, ViewerCommentsFeed, **VercelAnalytics**, etc.) and `components/admin/` (`AdminFamilyRecapEmails`, `AdminStudentWrapupEmails`, `FamilyRecapEmailCard`, `StudentWrapupEmailCard`, `FamilyRecapSendBar`, `StudentWrapupSendBar`, `FamilyRecapCommentItem`, `AdminSentEmailsTab`, `UnseenStampsCampaignCard`).
- `services/`: Data handling and Firebase integration (`dataService.ts`), **`sentEmailsService.ts`** (sent email audit log + unseen stamps / family recap / student wrap-up blast triggers), **`familyRecapDrafts.ts`** (Family Emails hide/order drafts), **`studentWrapupDrafts.ts`** (Student Emails hide/order drafts), **`typingGame.ts`** (Speed Type scores, races, solo progress), **`nominationRouting.ts`** (stamp request routing), **`emailNotificationService.ts`** (preferences + achievement email queue), **`teacherEngagement.ts`** (teacher-only metrics, copy, and badges), **`studentAttention.ts`** (teacher “student attention” dashboard metrics; no extra backend), **`avatarUrl.ts`** (safe DiceBear URLs and fallbacks for leaderboard faces).
- `components/typing/`: Speed Type UI (solo practice, live race lobby/live test, Values Lab shell).
- `utils/`: **`subjectCatalog.ts`** (subject partition helpers and Admin routing gap detection), **`familyRecapEmail.ts`** (year-end family email builder), **`studentWrapupEmail.ts`** (student 2026 wrap-up builder), **`unseenStampsEmailTemplate.ts`** (app-styled 5+ unseen stamps & teaser comments email builder), **`studentParentImport.ts`** (`.xlsx`/`.csv` parent contact parser).
- `functions/`: **Firebase Cloud Functions** (Node.js 22; weekly digests, achievement email worker, unseen stamps daily reminder & admin blast trigger `onUnseenEmailBlastRequested`, Family Year-in-Review send `onFamilyRecapBlastRequested`, Student wrap-up send `onStudentWrapupBlastRequested`, Microsoft Graph `sendMail`). Built separately from the SPA; excluded from root `tsc`—see `docs/technical.md`.
- `schoolCalendar.ts`: Shared term dates and helpers (planner week index vs **integration** week index for the 2026 calendar).
- `valuesIntegrationCalendar2026.ts`: Whole-school integration themes by term week (2026).
- `data/`: Static content resources.
- `docs/`: Comprehensive documentation.

## Build & deploy (quick)
- **Frontend (Vercel / static host):** `npm install` then `npm run build` → `dist/`.
- **Firestore (rules + indexes):** After changing `firestore.rules` or `firestore.indexes.json`, deploy from the repo root:
  ```bash
  firebase deploy --only firestore:rules,firestore:indexes
  ```
  Required for: daily intentions, reflections, goal check-ins; **teacher stamp-request inbox** (composite index on `nominations`: `status` + `reviewerEmails`). Indexes may show **Building** in the Firebase Console for a few minutes after deploy; the app falls back to client-side filtering until **Enabled**.
- **Functions:** `cd functions && npm install && npm run build`; deploy with `firebase deploy --only functions` when digest, email worker, or **`validateTypingScore`** code changes. After Speed Type rule/index changes, deploy Firestore separately: `firebase deploy --only firestore:rules,firestore:indexes`.

## Technologies
- **Frontend:** React, TypeScript, Tailwind CSS, Vite
- **Backend:** Firebase (Auth, Firestore), optional **Cloud Functions** + Microsoft Graph for mail
- **Libraries:** Framer Motion (Animations), React Confetti, Lucide React (Icons)

## License
[License Name]
