
export enum CoreValue {
  TRUTH = 'Truth',
  LOVE = 'Love',
  PEACE = 'Peace',
  RIGHT_CONDUCT = 'Right Conduct',
  NON_VIOLENCE = 'Non-Violence'
}

export interface ValueDefinition {
  id: CoreValue;
  color: string;
  icon: string; // Lucide icon name
  description: string;
  behaviours: string[];
  subValues: string[]; // Added sub-values list
}

export type Subject = 
  | 'English' 
  | 'Math' 
  | 'Science' 
  | 'Art' 
  | 'Music' 
  | 'Japanese' 
  | 'History' 
  | 'Geography' 
  | 'Technology' 
  | 'PDHPE'
  | 'EHV'
  | 'Study Period'
  | 'Electives'
  | 'Library'
  | 'Playground' 
  | 'Homeroom'
  | 'Sport'
  | 'Excursions'
  | 'Assembly'
  | 'Sports Carnivals'
  | 'Camp'
  | string;

export interface Student {
  id: string;
  name: string;
  email: string;
  grade: string;
  avatar: string;
  avatarConfig?: {
    seed: string;
    backgroundColor?: string;
    [key: string]: any; // Allow other properties for DiceBear config
  };
  lastLoginAt?: number;
  /** Parent / guardian (email-only; no app login) */
  parentEmail?: string;
  parentName?: string;
  /** When set with parentEmail, weekly parent digest may be sent (Cloud Function). */
  parentDigestEnabled?: boolean;
  /** Unix ms when school recorded consent to contact this parent. */
  parentConsentRecordedAt?: number;
  /** When true, hidden from teacher pickers and leaderboard; student cannot sign in as active. */
  archived?: boolean;
  /** Unix ms when the account was archived (optional audit). */
  archivedAt?: number;
  /** When true, still appears in teacher pickers but is omitted from Wall of Fame / year-group standings. */
  excludeFromLeaderboard?: boolean;
}

/** Firestore `email_preferences/{emailLower}` — doc id = auth email lowercased */
export interface EmailNotificationPreferences {
  email: string;
  role: 'STUDENT' | 'TEACHER';
  achievementEmailEnabled: boolean;
  /** Email when 5+ stamps exist since the student's last login (scheduled job). */
  unseenStampsEmailEnabled: boolean;
  studentDigestEnabled: boolean;
  teacherDigestEnabled: boolean;
  /** Reserved for future daily digests; weekly job uses studentDigestEnabled / teacherDigestEnabled. */
  frequency: 'WEEKLY' | 'DAILY';
  updatedAt: number;
}

export type UserRole = 'STUDENT' | 'TEACHER' | 'ADMIN' | 'VIEWER';

export type FeedbackKind = 'feedback' | 'suggestion';

export interface FeedbackSubmission {
  id: string;
  submitterRole: UserRole;
  submitterEmail: string;
  kind: FeedbackKind;
  message: string;
  createdAt: number;
}

export interface Teacher {
  id?: string;
  name: string;
  email: string;
  role: UserRole;
  assignedGrades?: string[]; // Grades this teacher is responsible for (Student Attention scope)
  /** Academic subjects this teacher receives stamp requests for (school-wide). */
  assignedSubjects?: Subject[];
  /** Year levels this teacher receives location/event stamp requests for. */
  homeroomGrades?: string[];
}

export interface CustomReward {
  id: string;
  teacherId: string;
  teacherName: string;
  title: string;
  description: string;
  reward: string;
  targetGrades: string[];
  targetSubject?: Subject; // Optional: Only applies to this subject
  criteria: {
    type: 'TOTAL' | 'VALUE' | 'SUBJECT_MASTERY'; // Added SUBJECT_MASTERY support
    threshold: number;
    value?: CoreValue;
    subject?: Subject; // Used if type is SUBJECT_MASTERY
    subValue?: string; // Optional sub-value
  };
  isActive: boolean;
  createdAt: number;
}


export interface SystemSettings {
  id: string; // usually 'global-settings'
  subjects: string[];
}

export type SignatureSource = 'DIRECT' | 'NOMINATION';

export interface Signature {
  id: string;
  studentId: string;
  teacherName: string;
  subject: Subject;
  value: CoreValue;
  subValue?: string; // Required on new stamps; older rows may omit it
  timestamp: number;
  note?: string;
  /** Set for new stamps; older rows may omit (use note heuristics for nominations). */
  source?: SignatureSource;
}

export type NominationType = 'SELF' | 'PEER';
export type NominationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Nomination {
  id: string;
  studentId: string; // Who receives the point
  nominatorId: string; // Who asked for it
  nominatorName: string;
  type: NominationType;
  subject: Subject;
  value: CoreValue;
  subValue?: string; // Required on new requests; older rows may omit it
  reason: string;
  status: NominationStatus;
  timestamp: number;
  /** Nominee's grade at submit time — used for homeroom routing. */
  studentGrade?: string;
  /** Lowercase teacher emails who should review this request. */
  reviewerEmails?: string[];
}

export type AchievementType = 'TOTAL' | 'VALUE' | 'SUBJECT_MASTERY' | 'FULL_PASSPORT' | 'CUSTOM';
export type AchievementDifficulty = 'BEGINNER' | 'EASY' | 'MEDIUM' | 'CHALLENGING' | 'IMPOSSIBLE' | 'LEGEND';

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  reward: string;
  icon: string;
  type: AchievementType;
  difficulty: AchievementDifficulty;
  target?: string | number; // Threshold for TOTAL, Subject Name for SUBJECT_MASTERY, Value Name for VALUE
  threshold?: number; // Count required for VALUE, TOTAL, or Mastery Level
}

export interface ClaimedReward {
  id: string;
  studentId: string;
  achievementId: string;
  teacherName: string;
  timestamp: number;
}

export interface StudentAchievement extends AchievementDefinition {
  isUnlocked: boolean;
  currentProgress: number;
  maxProgress: number;
  unlockedAt?: number;
  isClaimed?: boolean;
}

export type PlannerCategory = 'ASSIGNMENT' | 'HOMEWORK' | 'TASK';

export interface PlannerItem {
  id: string;
  studentId: string;
  title: string;
  dueDate: number; // timestamp
  category: PlannerCategory;
  isCompleted: boolean;
  createdAt: number;
}

export type GoalType = 'YEARLY' | 'SUBJECT' | 'LIFE';

export interface Goal {
  id: string;
  studentId: string;
  type: GoalType;
  title: string;
  subject?: string;
  isCompleted: boolean;
  createdAt: number;
}

/** One private intention per calendar day (local dateKey). */
export interface DailyIntention {
  id: string;
  studentId: string;
  /** Lowercase auth email — used by Firestore rules for private access. */
  ownerEmail: string;
  dateKey: string;
  text: string;
  coreValue?: CoreValue;
  subValue?: string;
  createdAt: number;
  updatedAt: number;
}

/** Private Values Lab reflection entry. */
export interface ValueReflection {
  id: string;
  studentId: string;
  ownerEmail: string;
  coreValue: CoreValue;
  subValue: string;
  text: string;
  wordCount: number;
  createdAt: number;
}

/** Fortnightly goal progress note (school-term aligned periodKey). */
export interface GoalCheckIn {
  id: string;
  goalId: string;
  studentId: string;
  ownerEmail: string;
  periodKey: string;
  progressText: string;
  createdAt: number;
  updatedAt: number;
}

/** Aggregated counts for engagement achievements (computed client-side). */
export interface StudentEngagementStats {
  intentionCount: number;
  reflectionCount: number;
  totalReflectionWords: number;
  coreValuesReflected: number;
  goalCheckInCount: number;
  /** Speed Type: student has a saved fortnight score. */
  typingHasScore: boolean;
  /** Speed Type: best adjusted WPM this fortnight. */
  typingBestAdjustedWpm: number;
  /** Speed Type: best accuracy on a saved run this fortnight. */
  typingBestAccuracy: number;
  /** Speed Type: solo stories completed this fortnight. */
  typingStoriesCompleted: number;
}

/** Speed typing passage (fortnightly themed content). */
export interface TypingPassage {
  id: string;
  periodKey: string;
  variantIndex: 0 | 1 | 2;
  coreValue: CoreValue;
  title: string;
  text: string;
}

export interface KeystrokeLogEntry {
  key: string;
  at: number;
}

/** Result of a completed typing run (solo or race). */
export interface TypingRunResult {
  passageId: string;
  periodKey: string;
  wpm: number;
  accuracy: number;
  adjustedWpm: number;
  durationMs: number;
  correctCharacters: number;
  totalTypedCharacters: number;
  keystrokeLog: KeystrokeLogEntry[];
  completedAt: number;
}

/** Best typing high score stored in Firestore (all-time best for leaderboard; fortnight fields for achievements). */
export interface TypingScore {
  studentId: string;
  periodKey: string;
  passageId: string;
  wpm: number;
  accuracy: number;
  adjustedWpm: number;
  durationMs: number;
  completedAt: number;
  /** Best adjusted WPM in the current school fortnight (achievements / engagement). */
  fortnightPeriodKey?: string;
  fortnightAdjustedWpm?: number;
  fortnightWpm?: number;
  fortnightAccuracy?: number;
}

export type TypingRaceStatus = 'lobby' | 'countdown' | 'active' | 'finished';

export interface TypingRace {
  raceId: string;
  periodKey: string;
  passageId: string;
  status: TypingRaceStatus;
  startsAt: number;
  createdAt: number;
}

export type TypingRaceParticipantStatus = 'joined' | 'typing' | 'finished';

export interface TypingRaceParticipant {
  studentId: string;
  displayName: string;
  grade: string;
  status: TypingRaceParticipantStatus;
  progress: number;
  wpm?: number;
  accuracy?: number;
  adjustedWpm?: number;
  finishedAt?: number;
  lastProgressAt?: number;
}

/** Row for the typing leaderboard UI. */
export interface TypingLeaderboardEntry {
  student: Student;
  wpm: number;
  accuracy: number;
  adjustedWpm: number;
  periodKey: string;
}

/** Which of the three fortnight passages a student is on (solo mode). */
export interface TypingProgress {
  studentId: string;
  periodKey: string;
  /** 0, 1, or 2 — the passage index to show next */
  variantIndex: number;
  /** Solo completions this fortnight (for achievements). */
  storiesCompleted?: number;
  updatedAt: number;
}

export type SentEmailKind =
  | 'UNSEEN_STAMPS'
  | 'ACHIEVEMENT'
  | 'STUDENT_DIGEST'
  | 'TEACHER_DIGEST'
  | 'PARENT_DIGEST'
  | 'FAMILY_RECAP'
  | 'STUDENT_WRAPUP';

export interface SentEmailLogEntry {
  id: string;
  kind: SentEmailKind;
  sentAt: number;
  recipientEmail: string;
  recipientName: string;
  recipientRoleLabel: string;
  studentId?: string;
  studentName?: string;
  studentGrade?: string;
  subject: string;
  summary: string;
  htmlPreview: string;
  isSchoolBlast?: boolean;
  periodId?: string;
  achievementId?: string;
  unseenCount?: number;
}

export interface QueuedAchievementEmailEntry {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  achievementId: string;
  achievementTitle: string;
  requestedAt: number;
}

export interface EligibleUnseenRecipient {
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentGrade: string;
  lastLoginAt: number;
  unseenCount: number;
  unseenCommentsCount: number;
  alreadySentForLoginWindow: boolean;
  subjectLine: string;
  htmlBody: string;
}

export interface UnseenBlastRunSummary {
  sent: number;
  skippedAlreadySent: number;
  skippedBelowThreshold: number;
  skippedNoEmail: number;
  skippedNotOptedIn: number;
  skippedArchived: number;
  failed: number;
}

export interface FamilyRecapBlastRunSummary {
  sent: number;
  skippedNoParentEmail: number;
  skippedNoStamps: number;
  skippedArchived: number;
  skippedAlreadySent: number;
  skippedNotFound: number;
  failed: number;
  failedStudentIds: string[];
}

export type FamilyRecapBlastMode = 'test' | 'all';

export interface FamilyRecapDraft {
  studentId: string;
  year: string;
  excludedCommentIds: string[];
  orderedCommentIds: string[];
  updatedAt: number;
  updatedByEmail?: string;
}

export interface FamilyRecapBlastRequest {
  mode: FamilyRecapBlastMode;
  studentId?: string;
  overrideToEmail?: string;
  templateMode: 'AUTO' | 'HIGH' | 'MODERATE' | 'LIGHT' | 'UNIVERSAL';
  includeStampCounts: boolean;
  prioritizeIndividualNotes: boolean;
  replyToEmail: string;
  excludedCommentIdsByStudent: Record<string, string[]>;
  orderedCommentIdsByStudent?: Record<string, string[]>;
  requestedByEmail?: string;
}

export interface StudentWrapupDraft {
  studentId: string;
  year: string;
  excludedCommentIds: string[];
  orderedCommentIds: string[];
  updatedAt: number;
  updatedByEmail?: string;
}

export type StudentWrapupBlastMode = 'test' | 'all';

export interface StudentWrapupBlastRequest {
  mode: StudentWrapupBlastMode;
  studentId?: string;
  overrideToEmail?: string;
  templateMode: 'AUTO' | 'HIGH' | 'MODERATE' | 'LIGHT' | 'UNIVERSAL';
  includeStampCounts: boolean;
  prioritizeIndividualNotes: boolean;
  replyToEmail: string;
  excludedCommentIdsByStudent: Record<string, string[]>;
  orderedCommentIdsByStudent?: Record<string, string[]>;
  requestedByEmail?: string;
}

export interface StudentWrapupBlastRunSummary {
  sent: number;
  skippedNoStudentEmail: number;
  skippedNoStamps: number;
  skippedArchived: number;
  skippedAlreadySent: number;
  skippedNotFound: number;
  failed: number;
  failedStudentIds: string[];
}

export interface SentEmailsAdminOverview {
  sentEmails: SentEmailLogEntry[];
  queuedEmails: QueuedAchievementEmailEntry[];
  eligibleUnseenRecipients: EligibleUnseenRecipient[];
  optInStats: {
    achievementOptInCount: number;
    unseenStampsOptInCount: number;
    studentDigestOptInCount: number;
    teacherDigestOptInCount: number;
    parentDigestEnabledCount: number;
  };
  permissionDenied?: boolean;
}

