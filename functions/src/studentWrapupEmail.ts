/**
 * Student 2026 wrap-up HTML builder for Cloud Functions.
 * Keep in sync with utils/studentWrapupEmail.ts (SPA preview).
 */

import { escapeHtml } from "./mail";
import {
  DEFAULT_SECONDARY_REPLY_TO_EMAIL,
  FAMILY_RECAP_YEAR,
  getRecapTier,
  selectRecapComments,
  type RecapEmailOptions,
  type RecapSignature,
  type RecapTemplateMode,
  type RecapTier,
} from "./familyRecapEmail";

export const STUDENT_WRAPUP_YEAR = FAMILY_RECAP_YEAR;
export const MAX_STUDENT_WRAPUP_COMMENTS = 5;
export const DEFAULT_WRAPUP_APP_URL = "https://sathyasai-valuespassport.com";

export interface WrapupStudent {
  id: string;
  name: string;
  grade: string;
  email?: string;
}

export interface StudentWrapupEmailOptions {
  templateMode: RecapTemplateMode;
  includeStampCounts: boolean;
  prioritizeIndividualNotes: boolean;
  excludedCommentIds?: Set<string>;
  orderedCommentIds?: string[];
  replyToEmail?: string;
  appUrl?: string;
}

export interface BuiltStudentWrapup {
  subjectLine: string;
  htmlBody: string;
  studentEmail: string;
  firstName: string;
  totalStamps: number;
  commentsCount: number;
  tier: RecapTier;
}

const VALUE_HEX: Record<string, { bg: string; text: string; border: string }> = {
  Truth: { bg: "#dbeafe", text: "#1e3a8a", border: "#bfdbfe" },
  Love: { bg: "#fce7f3", text: "#831843", border: "#fbcfe8" },
  Peace: { bg: "#ccfbf1", text: "#134e4a", border: "#99f6e4" },
  "Right Conduct": { bg: "#d1fae5", text: "#064e3b", border: "#a7f3d0" },
  "Non-Violence": { bg: "#ffedd5", text: "#7c2d12", border: "#fed7aa" },
};

function getStudentFirstName(fullName: string): string {
  const trimmed = (fullName || "").trim();
  const spaceIdx = trimmed.indexOf(" ");
  return spaceIdx === -1 ? trimmed : trimmed.slice(0, spaceIdx);
}

function isYear10Grade(grade: string): boolean {
  return /year\s*10\b/i.test(grade);
}

function listPhrase(items: string[], limit = 3): string {
  const slice = items.slice(0, limit);
  if (slice.length === 0) return "";
  if (slice.length === 1) return slice[0];
  if (slice.length === 2) return `${slice[0]} and ${slice[1]}`;
  return `${slice.slice(0, -1).join(", ")}, and ${slice[slice.length - 1]}`;
}

function formatCommentDate(timestamp: number): string {
  if (!timestamp || timestamp <= 0) return STUDENT_WRAPUP_YEAR;
  try {
    return new Date(timestamp).toLocaleDateString("en-AU", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Australia/Sydney",
    });
  } catch {
    return STUDENT_WRAPUP_YEAR;
  }
}

function wrapupSelectionOptions(options: StudentWrapupEmailOptions): RecapEmailOptions {
  return {
    templateMode: options.templateMode,
    includeStampCounts: options.includeStampCounts,
    prioritizeIndividualNotes: options.prioritizeIndividualNotes,
    excludedCommentIds: options.excludedCommentIds,
    orderedCommentIds: options.orderedCommentIds,
    replyToEmail: options.replyToEmail,
    maxComments: MAX_STUDENT_WRAPUP_COMMENTS,
  };
}

export function buildStudentWrapupEmail(
  student: WrapupStudent,
  studentSignatures: RecapSignature[],
  bulkSignatureIds: Set<string>,
  options: StudentWrapupEmailOptions
): BuiltStudentWrapup {
  const firstName = getStudentFirstName(student.name) || "there";
  const studentEmail = (student.email || "").trim();
  const replyToEmail = (options.replyToEmail || DEFAULT_SECONDARY_REPLY_TO_EMAIL).trim();
  const appUrl = (options.appUrl || DEFAULT_WRAPUP_APP_URL).replace(/\/+$/, "");
  const passportLink = `${appUrl}/#/`;

  const sortedSigs = [...studentSignatures].sort((a, b) => b.timestamp - a.timestamp);
  const totalStamps = sortedSigs.length;
  const tier = getRecapTier(totalStamps);
  const effectiveTier: Exclude<RecapTier, "NONE"> | "UNIVERSAL" =
    options.templateMode === "AUTO" ? (tier === "NONE" ? "LIGHT" : tier) : options.templateMode;

  const valueCountsMap = new Map<string, number>();
  const subjectSet = new Set<string>();
  for (const sig of sortedSigs) {
    if (sig.value) valueCountsMap.set(sig.value, (valueCountsMap.get(sig.value) ?? 0) + 1);
    if (sig.subject) subjectSet.add(sig.subject);
  }
  const valueCounts = [...valueCountsMap.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count);
  const subjects = [...subjectSet];
  const allCommentsNewestFirst = sortedSigs.filter((s) => Boolean(s.note && s.note.trim()));
  const comments = selectRecapComments(
    allCommentsNewestFirst,
    bulkSignatureIds,
    wrapupSelectionOptions(options)
  );

  const topValuesPhrase = listPhrase(valueCounts.slice(0, 2).map((v) => v.value));
  const settingsPhrase = listPhrase(subjects, 3);
  const year10 = isYear10Grade(student.grade);

  let subjectLine = `${firstName}, your 2026 Values Passport wrap-up`;
  let introParagraphs: string[] = [];
  let closingParagraphs: string[] = [];

  if (effectiveTier === "HIGH") {
    subjectLine = `${firstName} — what a 2026 Values Passport year`;
    introParagraphs = [
      `Hi ${firstName} — what a year.`,
      `In ${student.grade} you were recognised${settingsPhrase ? ` across ${settingsPhrase}` : " across the school"}${topValuesPhrase ? `, with a real strength in ${topValuesPhrase}` : ""}.`,
      `Here are a few moments teachers wanted you to remember.`,
    ];
    closingParagraphs = [
      year10
        ? `You showed real growth this year. Rest well over the holidays — your passport will be here when you want to look back on what you built.`
        : `Rest well over the holidays. Your passport is here whenever you want to look back on the year you built.`,
    ];
  } else if (effectiveTier === "MODERATE") {
    const countPhrase = options.includeStampCounts
      ? `You earned ${totalStamps} Values Passport stamps${subjects.length ? ` across ${subjects.length} subjects and school settings` : ""}`
      : `Teachers recognised you${subjects.length ? ` across ${subjects.length} subjects and school settings` : " across the school"}`;
    introParagraphs = [
      `Hi ${firstName}.`,
      `As 2026 wraps up, we wanted you to see what teachers noticed about you this year in ${student.grade}.`,
      `${countPhrase}${topValuesPhrase ? `, with particular strengths in ${topValuesPhrase}` : ""}.`,
      `Here are a few shout-outs they wanted you to keep.`,
    ];
    closingParagraphs = [
      year10
        ? `These moments show the growth you had this year. Enjoy the break — you can open your passport any time.`
        : `Take a look at these shout-outs, then enjoy the break. You can open your passport any time.`,
    ];
  } else if (effectiveTier === "LIGHT") {
    subjectLine = `A moment from your 2026 Values Passport, ${firstName}`;
    introParagraphs = [
      `Hi ${firstName}.`,
      `This year in ${student.grade}, teachers looked for genuine moments where you showed our values — Truth, Love, Peace, Right Conduct, and Non-Violence.`,
      comments.length > 0
        ? `Here ${comments.length === 1 ? "is one of those moments" : "are a few of those moments"} they wanted you to remember.`
        : `Your stamps this year are part of that story, even when there wasn’t a written comment.`,
    ];
    closingParagraphs = [
      year10
        ? `These moments show the growth you had this year. Have a restful holiday — your passport will be here when you come back.`
        : `Have a restful holiday. Your Values Passport is yours to keep growing.`,
    ];
  } else {
    introParagraphs = [
      `Hi ${firstName}.`,
      `As the 2026 school year comes to a close, here is a wrap-up of your Values Passport from ${student.grade}.`,
      `Teachers awarded stamps when they saw you put our five core values into practice.`,
    ];
    closingParagraphs = [`Open your passport to see the full year. Have a great break.`];
  }

  const htmlBody = buildInlineHtml({
    firstName,
    grade: student.grade,
    replyToEmail,
    passportLink,
    introParagraphs,
    closingParagraphs,
    totalStamps,
    valueCounts,
    subjects,
    comments,
  });

  return {
    subjectLine,
    htmlBody,
    studentEmail,
    firstName,
    totalStamps,
    commentsCount: comments.length,
    tier,
  };
}

function buildInlineHtml(params: {
  firstName: string;
  grade: string;
  replyToEmail: string;
  passportLink: string;
  introParagraphs: string[];
  closingParagraphs: string[];
  totalStamps: number;
  valueCounts: { value: string; count: number }[];
  subjects: string[];
  comments: RecapSignature[];
}): string {
  const {
    firstName,
    grade,
    replyToEmail,
    passportLink,
    introParagraphs,
    closingParagraphs,
    totalStamps,
    valueCounts,
    subjects,
    comments,
  } = params;

  const valuePillsHtml = valueCounts
    .map(({ value, count }) => {
      const palette = VALUE_HEX[value] || { bg: "#f3f4f6", text: "#1f2937", border: "#e5e7eb" };
      return `<span style="display:inline-block;margin:3px 6px 3px 0;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:700;background:${palette.bg};color:${palette.text};border:1px solid ${palette.border};">${escapeHtml(`${value}: ${count}`)}</span>`;
    })
    .join("");

  const commentsHtml = comments
    .map((c) => {
      const palette = VALUE_HEX[c.value] || { bg: "#f3f4f6", text: "#1f2937", border: "#e5e7eb" };
      const sub = c.subValue
        ? `<span style="display:inline-block;margin-left:6px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#eff6ff;color:#1e40af;">${escapeHtml(c.subValue)}</span>`
        : "";
      return `<div style="margin-bottom:14px;padding:14px 16px;border-radius:12px;background:#f9fafb;border:1px solid #e5e7eb;"><div style="margin-bottom:6px;"><span style="font-weight:700;color:#111827;font-size:14px;">${escapeHtml(c.subject)}</span><span style="display:inline-block;margin-left:8px;padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700;background:${palette.bg};color:${palette.text};border:1px solid ${palette.border};">${escapeHtml(c.value)}</span>${sub}<span style="float:right;font-size:12px;color:#6b7280;">${escapeHtml(formatCommentDate(c.timestamp))}</span></div><div style="font-size:12px;color:#4b5563;margin-bottom:8px;">${escapeHtml(c.teacherName)} noticed</div><div style="background:#ffffff;border-left:3px solid #10b981;padding:10px 12px;border-radius:0 8px 8px 0;font-size:14px;color:#374151;line-height:1.5;">&ldquo;${escapeHtml((c.note || "").trim())}&rdquo;</div></div>`;
    })
    .join("");

  const introHtml = introParagraphs
    .map((p) => `<p style="font-size:15px;line-height:1.6;color:#374151;margin:0 0 14px 0;">${escapeHtml(p)}</p>`)
    .join("");
  const closingHtml = closingParagraphs
    .map((p) => `<p style="font-size:15px;line-height:1.6;color:#374151;margin:16px 0 0 0;">${escapeHtml(p)}</p>`)
    .join("");
  const shoutOutHeading =
    comments.length > 0
      ? `<h3 style="font-size:16px;font-weight:800;color:#1e3a8a;margin:24px 0 12px 0;">What teachers noticed about you</h3>${commentsHtml}`
      : "";

  return `<div style="max-width:680px;margin:0 auto;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2937;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;"><div style="background:#065f46;color:#ffffff;padding:22px 28px;border-bottom:4px solid #facc15;"><div style="font-size:20px;font-weight:800;letter-spacing:-0.01em;">Sathya Sai College</div><div style="font-size:11px;color:#a7f3d0;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;margin-top:2px;">Values Passport &bull; Your 2026 Wrap-up</div></div><div style="padding:28px;">${introHtml}<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:18px 20px;margin:20px 0;"><div style="font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:#065f46;margin-bottom:10px;">Your 2026 snapshot (${escapeHtml(grade)})</div><div style="font-size:14px;color:#1f2937;margin-bottom:10px;"><strong>Stamps this year:</strong> ${totalStamps}</div><div style="margin-bottom:10px;">${valuePillsHtml}</div><div style="font-size:13px;color:#4b5563;"><strong>Recognised in:</strong> ${escapeHtml(subjects.join(", ") || "None recorded")}</div></div>${shoutOutHeading}${closingHtml}<div style="text-align:center;margin:26px 0 8px 0;"><a href="${escapeHtml(passportLink)}" style="display:inline-block;background:#059669;color:#ffffff;font-weight:800;font-size:15px;padding:14px 28px;border-radius:999px;text-decoration:none;border-bottom:3px solid #047857;">Open your Values Passport &rarr;</a><div style="font-size:12px;color:#6b7280;margin-top:8px;">Sign in with your school Microsoft 365 account.</div></div><div style="margin-top:24px;padding-top:16px;border-top:1px solid #e5e7eb;font-size:14px;color:#374151;">${escapeHtml(firstName)}, keep being you.<br/><strong style="color:#065f46;">Sathya Sai College Secondary Team</strong><div style="font-size:12px;color:#6b7280;margin-top:6px;">Questions? ${escapeHtml(replyToEmail)}</div></div></div></div>`;
}
