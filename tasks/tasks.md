# Current Tasks

## In Progress


## Recently completed
- [x] **Values Badge threshold + Admin Badges tab** — Option B: 20 stamps + 6 settings per value; Admin **Badges** tab for earned / close / inventory (`utils/valueMasterBadges.ts`, `AdminValueBadges.tsx`)
- [x] **Student 2026 wrap-up emails** — Admin **Student Emails** tab: you-voice wrap-up to `student.email`, 5 comments, login CTA, Year 10 growth close, drafts + `onStudentWrapupBlastRequested` / `student_wrapup_sent`
- [x] **Family Emails drafts, teacher mix, Year 10 sign-off** — persist hide/randomise/drag-reorder in `family_recap_drafts`; max 3 comments per teacher with no three-in-a-row; Year 10 LIGHT growth-this-year closing
- [x] **Family Year-in-Review in-app send** — test-to-me and send-all on Family Emails via `onFamilyRecapBlastRequested` / Microsoft Graph, with `family_recap_sent` audit in Sent Emails; school-send checklist in `docs/technical.md`
- [x] **Vercel Web Analytics** — `@vercel/analytics` on login + authenticated routes; hash-router pageviews; student ids redacted as `/student/:id`
- [x] **Required sub-value on teacher stamp awards** — Award Stamps cannot be submitted without a sub-value; `addSignature` rejects empty tags (fixes silent Firestore `undefined` write failures); Edit stamp modal also requires a sub-value
- [x] **Styled Unseen Stamps Re-Engagement Email & Admin Blast** — app-styled HTML template with teaser teacher comments (`utils/unseenStampsEmailTemplate.ts`, `functions/src/unseenStampsEmail.ts`), `onUnseenEmailBlastRequested` Cloud Function, `UnseenStampsCampaignCard.tsx` preview & send UI, and school-wide blast sent to 15 eligible students
- [x] **Admin Sent Emails tab** — `AdminSentEmailsTab` (`components/admin/AdminSentEmailsTab.tsx`) and `fetchSentEmailsAdminOverview` (`services/sentEmailsService.ts`) under **Admin Console → Sent Emails**; read-only Firestore rules deployed for `achievement_email_sent`, `unseen_stamps_email_sent`, `digest_sent`, `achievement_email_queue`, and `email_preferences`
- [x] **Family Emails refinements & Secondary Reply-To** — newest-first comments, max 10 cap, max 1 self-nomination & max 2 peer-nomination cap, inline comment editing + swap/hide (`FamilyRecapCommentItem.tsx`), and Secondary School `replyTo` (`schooloffice_d@sathyasai.nsw.edu.au`) in `functions/src/graphMail.ts`
- [x] **Family Year-in-Review Email Generator (Admin Console)** — `AdminFamilyRecapEmails`, `FamilyRecapEmailCard`, and `utils/familyRecapEmail.ts` under **Admin Console → Family Emails** (styled app preview, plain-text view, tiered/universal templates, one-click rich HTML + plain-text copy)
- [x] **2026 integration sub-values in passport catalog** — added all missing 2026 values integration sub-values to `CORE_VALUES` in `constants.ts`
- [x] **Parent contact Excel/CSV import** — `ParentContactImportModal`, `utils/studentParentImport.ts`, `bulkUpdateStudentParentContacts` in `AdminConsole` → Students
- [x] **Duplicate student login fix** — `resolveStudentForAuthEmail`, Firestore dedup on `addStudent`, admin merge tool (see `docs/technical.md`)
- [x] **Staff excluded from student directory & analytics** — `getSchoolStudents`, `getAdminStudentDirectoryFromCache` (see `docs/technical.md`)
- [x] **Documentation** (2026-09) — duplicate login fix, staff roster filtering, typing leaderboard, teacher student passport + comments feed (README, `docs/*`)
- [x] **Documentation** (2026-09) — all-time typing leaderboard, teacher student passport + comments feed, staff achievement notification skip (README, `docs/technical.md`, `docs/architecture.md`, `docs/status.md`)
- [x] **Teacher student passport UX** — default Values Passport tab; teacher comments below passport (`StampHistorySection` commentsOnly)
- [x] **All-time typing leaderboard** — personal best adjusted WPM persists across fortnights; fortnight score fields for achievements
- [x] **Staff achievement notifications off** — no achievement toasts/emails for Staff grade profiles
- [x] **Documentation** (2026-08) — Speed Type, staff participation, staff avatars, deploy notes (README, `docs/technical.md`, `docs/architecture.md`, `docs/status.md`)
- [x] **Speed Type game** — Values Lab tab (solo + live races), fortnight passages, solo story rotation (`typing_progress`), typing leaderboard, Firestore rules/indexes, `validateTypingScore` function; **typing achievements** (see `docs/technical.md`)
- [x] **Staff participation** — linked Staff profiles for teachers/admins: Values Lab, Planner, quiz/typing leaderboards, Staff filter (see `docs/technical.md`)
- [x] **Staff avatar profiles** — Settings → Avatar with full unlock for Staff grade (see `docs/technical.md`)
- [x] **Documentation** — stamp request routing, subject catalog, rate limits, Firestore index deploy (README, `docs/technical.md`, `docs/architecture.md`)
- [x] **Stamp request routing** — subject/homeroom teacher routing + Admin assignment UI (see `docs/technical.md`)
- [x] **Stamp request rate limits** — one self-request per week, one friend nomination per day (see `docs/technical.md`)
- [x] Student engagement (intentions, reflections, goal check-ins) + stamp history + planner intention rules (see `docs/status.md`)
- [x] Teacher nav **Students** label; admin Student Directory **Last login** column (see `docs/status.md`)

## Backlog
- [ ] PDF Export for Passports
- [ ] Push Notifications (Native/PWA)
- [ ] School Year / Term Rollover Logic
- [ ] Term 2–3 F1–F2 typing passages (content gap in `data/typingPassages.ts`)
