import * as admin from "firebase-admin";
import {
  acquireGraphAccessToken,
  sendMailWithGraph,
  type GraphMailConfig,
} from "./graphMail";
import { buildBulkSignatureIdSet, DEFAULT_SECONDARY_REPLY_TO_EMAIL, type RecapSignature, type RecapTemplateMode } from "./familyRecapEmail";
import {
  buildStudentWrapupEmail,
  DEFAULT_WRAPUP_APP_URL,
  STUDENT_WRAPUP_YEAR,
  type WrapupStudent,
} from "./studentWrapupEmail";

const SEND_GAP_MS = 250;
const RETRY_GAP_MS = 1000;

export interface StudentWrapupSendContext {
  graph: GraphMailConfig;
  appUrl?: string;
}

export type StudentWrapupSendMode = "test" | "all";

export interface StudentWrapupSendOptions {
  mode: StudentWrapupSendMode;
  studentId?: string;
  overrideToEmail?: string;
  templateMode: RecapTemplateMode;
  includeStampCounts: boolean;
  prioritizeIndividualNotes: boolean;
  replyToEmail?: string;
  excludedCommentIdsByStudent?: Record<string, string[]>;
  orderedCommentIdsByStudent?: Record<string, string[]>;
  requestedByEmail?: string;
}

export interface StudentWrapupSendResult {
  sent: number;
  skippedNoStudentEmail: number;
  skippedNoStamps: number;
  skippedArchived: number;
  skippedAlreadySent: number;
  skippedNotFound: number;
  failed: number;
  failedStudentIds: string[];
}

interface RawStudentDoc {
  name?: string;
  grade?: string;
  email?: string;
  archived?: boolean;
}

interface RawSignatureDoc {
  studentId?: string;
  subject?: string;
  value?: string;
  subValue?: string;
  teacherName?: string;
  note?: string;
  timestamp?: number;
}

const db = () => admin.firestore();

export function studentWrapupSentDocId(studentId: string): string {
  return `${studentId}_${STUDENT_WRAPUP_YEAR}`.replace(/[/.#$\[\]]/g, "_");
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isIneligibleRosterStudent(student: RawStudentDoc): boolean {
  const gradeStr = String(student.grade || "").trim().toLowerCase();
  return student.archived === true || gradeStr === "staff" || gradeStr.startsWith("graduated");
}

function parseTemplateMode(raw: unknown): RecapTemplateMode {
  if (raw === "HIGH" || raw === "MODERATE" || raw === "LIGHT" || raw === "UNIVERSAL") {
    return raw;
  }
  return "AUTO";
}

function toWrapupStudent(id: string, data: RawStudentDoc): WrapupStudent {
  return {
    id,
    name: String(data.name || "Student"),
    grade: String(data.grade || ""),
    email: typeof data.email === "string" ? data.email : undefined,
  };
}

function toRecapSignature(id: string, data: RawSignatureDoc): RecapSignature | null {
  if (!data.subject || !data.value) return null;
  return {
    id,
    subject: String(data.subject),
    value: String(data.value),
    subValue: typeof data.subValue === "string" ? data.subValue : undefined,
    teacherName: String(data.teacherName || "Teacher"),
    note: typeof data.note === "string" ? data.note : undefined,
    timestamp: typeof data.timestamp === "number" ? data.timestamp : 0,
  };
}

async function sendWithRetry(
  accessToken: string,
  senderUpn: string,
  to: string,
  subject: string,
  htmlBody: string,
  replyTo: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const first = await sendMailWithGraph(accessToken, senderUpn, to, subject, htmlBody, replyTo);
  if (first.ok) return first;
  await sleep(RETRY_GAP_MS);
  return sendMailWithGraph(accessToken, senderUpn, to, subject, htmlBody, replyTo);
}

function parseStringIdMap(raw: unknown): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return result;
  for (const [sid, ids] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.isArray(ids)) {
      result[sid] = ids.filter((id): id is string => typeof id === "string");
    }
  }
  return result;
}

export function parseStudentWrapupRequest(data: Record<string, unknown>): StudentWrapupSendOptions {
  return {
    mode: data.mode === "test" ? "test" : "all",
    studentId: typeof data.studentId === "string" ? data.studentId : undefined,
    overrideToEmail:
      typeof data.overrideToEmail === "string" && data.overrideToEmail.trim()
        ? data.overrideToEmail.trim()
        : undefined,
    templateMode: parseTemplateMode(data.templateMode),
    includeStampCounts: data.includeStampCounts !== false,
    prioritizeIndividualNotes: data.prioritizeIndividualNotes !== false,
    replyToEmail:
      typeof data.replyToEmail === "string" && data.replyToEmail.trim()
        ? data.replyToEmail.trim()
        : undefined,
    excludedCommentIdsByStudent: parseStringIdMap(data.excludedCommentIdsByStudent),
    orderedCommentIdsByStudent: parseStringIdMap(data.orderedCommentIdsByStudent),
    requestedByEmail: typeof data.requestedByEmail === "string" ? data.requestedByEmail : undefined,
  };
}

export async function runStudentWrapupEmails(
  ctx: StudentWrapupSendContext,
  options: StudentWrapupSendOptions
): Promise<StudentWrapupSendResult> {
  const result: StudentWrapupSendResult = {
    sent: 0,
    skippedNoStudentEmail: 0,
    skippedNoStamps: 0,
    skippedArchived: 0,
    skippedAlreadySent: 0,
    skippedNotFound: 0,
    failed: 0,
    failedStudentIds: [],
  };

  const tokenRes = await acquireGraphAccessToken(ctx.graph);
  if (!tokenRes.ok) {
    throw new Error(tokenRes.error);
  }

  const accessToken = tokenRes.accessToken;
  const senderUpn = ctx.graph.senderUpn;
  const replyToEmail = (
    options.replyToEmail ||
    ctx.graph.replyTo ||
    DEFAULT_SECONDARY_REPLY_TO_EMAIL
  ).trim();
  const appUrl = (ctx.appUrl || DEFAULT_WRAPUP_APP_URL).replace(/\/+$/, "");
  const now = Date.now();

  const [studentsSnap, sigsSnap, sentSnap, draftsSnap] = await Promise.all([
    db().collection("students").get(),
    db().collection("signatures").get(),
    db().collection("student_wrapup_sent").get(),
    db().collection("student_wrapup_drafts").get(),
  ]);

  const draftsByStudent = new Map<string, { excludedCommentIds: string[]; orderedCommentIds: string[] }>();
  draftsSnap.docs.forEach((d) => {
    const data = d.data() as {
      studentId?: string;
      year?: string;
      excludedCommentIds?: unknown;
      orderedCommentIds?: unknown;
    };
    const studentId =
      typeof data.studentId === "string" && data.studentId ? data.studentId : d.id.replace(/_2026$/, "");
    if (!studentId) return;
    if (data.year && data.year !== STUDENT_WRAPUP_YEAR) return;
    draftsByStudent.set(studentId, {
      excludedCommentIds: Array.isArray(data.excludedCommentIds)
        ? data.excludedCommentIds.filter((id): id is string => typeof id === "string")
        : [],
      orderedCommentIds: Array.isArray(data.orderedCommentIds)
        ? data.orderedCommentIds.filter((id): id is string => typeof id === "string")
        : [],
    });
  });

  const alreadySentIds = new Set<string>();
  sentSnap.docs.forEach((d) => {
    const data = d.data() as { isTest?: boolean; kind?: string };
    if (data.isTest === true || data.kind === "student_wrapup_test") return;
    alreadySentIds.add(d.id);
  });

  const studentsById = new Map<string, WrapupStudent>();
  const rawById = new Map<string, RawStudentDoc>();
  studentsSnap.docs.forEach((docSnap) => {
    const raw = docSnap.data() as RawStudentDoc;
    rawById.set(docSnap.id, raw);
    studentsById.set(docSnap.id, toWrapupStudent(docSnap.id, raw));
  });

  const signatures: RecapSignature[] = [];
  const sigsByStudent = new Map<string, RecapSignature[]>();
  sigsSnap.docs.forEach((docSnap) => {
    const raw = docSnap.data() as RawSignatureDoc;
    const studentId = typeof raw.studentId === "string" ? raw.studentId : "";
    const parsed = toRecapSignature(docSnap.id, raw);
    if (!parsed || !studentId) return;
    signatures.push(parsed);
    const list = sigsByStudent.get(studentId) ?? [];
    list.push(parsed);
    sigsByStudent.set(studentId, list);
  });

  const bulkSignatureIds = buildBulkSignatureIdSet(signatures);

  const targetIds: string[] =
    options.mode === "test"
      ? options.studentId
        ? [options.studentId]
        : []
      : studentsSnap.docs.map((d) => d.id);

  if (options.mode === "test" && targetIds.length === 0) {
    result.skippedNotFound++;
    return result;
  }

  if (options.mode === "test" && !options.overrideToEmail) {
    result.skippedNoStudentEmail++;
    return result;
  }

  for (const studentId of targetIds) {
    const raw = rawById.get(studentId);
    const student = studentsById.get(studentId);
    if (!raw || !student) {
      result.skippedNotFound++;
      continue;
    }

    if (isIneligibleRosterStudent(raw)) {
      result.skippedArchived++;
      continue;
    }

    const sigs = sigsByStudent.get(studentId) ?? [];
    if (options.mode === "all" && sigs.length < 1) {
      result.skippedNoStamps++;
      continue;
    }

    const studentEmail = (student.email || "").trim();
    const toEmail =
      options.mode === "test" && options.overrideToEmail ? options.overrideToEmail : studentEmail;

    if (!toEmail) {
      result.skippedNoStudentEmail++;
      continue;
    }

    if (options.mode === "all") {
      const sentId = studentWrapupSentDocId(studentId);
      if (alreadySentIds.has(sentId)) {
        result.skippedAlreadySent++;
        continue;
      }
    }

    const draft = draftsByStudent.get(studentId);
    const excludedList = draft?.excludedCommentIds ?? options.excludedCommentIdsByStudent?.[studentId] ?? [];
    const orderedList = draft?.orderedCommentIds ?? options.orderedCommentIdsByStudent?.[studentId] ?? [];
    const recap = buildStudentWrapupEmail(student, sigs, bulkSignatureIds, {
      templateMode: options.templateMode,
      includeStampCounts: options.includeStampCounts,
      prioritizeIndividualNotes: options.prioritizeIndividualNotes,
      excludedCommentIds: new Set(excludedList),
      orderedCommentIds: orderedList,
      replyToEmail,
      appUrl,
    });

    const subject = options.mode === "test" ? `[TEST] ${recap.subjectLine}` : recap.subjectLine;
    const sendResult = await sendWithRetry(
      accessToken,
      senderUpn,
      toEmail,
      subject,
      recap.htmlBody,
      replyToEmail
    );

    if (!sendResult.ok) {
      console.error(`Student wrap-up email failed for ${studentId}:`, sendResult.error);
      result.failed++;
      result.failedStudentIds.push(studentId);
      continue;
    }

    const isTest = options.mode === "test";
    const sentId = isTest
      ? `test_${studentId}_${now}`.replace(/[/.#$\[\]]/g, "_")
      : studentWrapupSentDocId(studentId);

    await db()
      .collection("student_wrapup_sent")
      .doc(sentId)
      .set({
        studentId,
        studentName: student.name,
        studentGrade: student.grade,
        studentEmail,
        toEmail,
        subject,
        htmlBody: recap.htmlBody,
        totalStamps: recap.totalStamps,
        commentsCount: recap.commentsCount,
        sentAt: now,
        year: STUDENT_WRAPUP_YEAR,
        kind: isTest ? "student_wrapup_test" : "student_wrapup",
        isTest,
        requestedByEmail: options.requestedByEmail || "",
      });

    result.sent++;
    if (options.mode === "all") {
      alreadySentIds.add(sentId);
      await sleep(SEND_GAP_MS);
    }
  }

  return result;
}
