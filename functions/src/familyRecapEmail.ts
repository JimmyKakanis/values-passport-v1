/**
 * Family Year-in-Review HTML builder for Cloud Functions.
 * Keep in sync with utils/familyRecapEmail.ts (SPA preview).
 */

import { escapeHtml } from "./mail";

export const FAMILY_RECAP_YEAR = "2026";
export const DEFAULT_SECONDARY_REPLY_TO_EMAIL = "schooloffice_d@sathyasai.nsw.edu.au";

export const MAX_RECAP_COMMENTS = 10;
export const MAX_SELF_NOMINATED_COMMENTS = 1;
export const MAX_PEER_NOMINATED_COMMENTS = 2;
export const MAX_COMMENTS_PER_TEACHER = 3;

export type RecapTier = "HIGH" | "MODERATE" | "LIGHT" | "NONE";
export type RecapTemplateMode = "AUTO" | "HIGH" | "MODERATE" | "LIGHT" | "UNIVERSAL";
export type CommentNominationKind = "TEACHER" | "SELF" | "PEER";

export interface RecapStudent {
  id: string;
  name: string;
  grade: string;
  parentName?: string;
  parentEmail?: string;
}

export interface RecapSignature {
  id: string;
  subject: string;
  value: string;
  subValue?: string;
  teacherName: string;
  note?: string;
  timestamp: number;
}

export interface RecapEmailOptions {
  templateMode: RecapTemplateMode;
  includeStampCounts: boolean;
  prioritizeIndividualNotes: boolean;
  excludedCommentIds?: Set<string>;
  orderedCommentIds?: string[];
  replyToEmail?: string;
  maxComments?: number;
}

export interface BuiltFamilyRecap {
  subjectLine: string;
  htmlBody: string;
  parentEmail: string;
  parentSalutation: string;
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

export function getRecapTier(stampCount: number): RecapTier {
  if (stampCount >= 25) return "HIGH";
  if (stampCount >= 8) return "MODERATE";
  if (stampCount >= 1) return "LIGHT";
  return "NONE";
}

export function getCommentNominationKind(sig: { note?: string }): CommentNominationKind {
  const note = (sig.note || "").trim();
  if (/^self-advocacy\s*:/i.test(note)) return "SELF";
  if (/^nominated by\s+/i.test(note)) return "PEER";
  return "TEACHER";
}

function getStudentFirstName(fullName: string): string {
  const trimmed = (fullName || "").trim();
  const spaceIdx = trimmed.indexOf(" ");
  return spaceIdx === -1 ? trimmed : trimmed.slice(0, spaceIdx);
}

function isYear10Grade(grade: string): boolean {
  return /year\s*10\b/i.test(grade);
}

function nextYearGradeLabel(grade: string): string | null {
  const match = grade.match(/Year\s+(\d+)/i);
  if (!match) return null;
  const num = parseInt(match[1], 10);
  if (num >= 7 && num <= 9) return `Year ${num + 1}`;
  return null;
}

function teacherKey(sig: { teacherName: string }): string {
  return (sig.teacherName || "").trim().toLowerCase() || "teacher";
}

function recapCommentCap(options?: { maxComments?: number }): number {
  const n = options?.maxComments;
  return typeof n === "number" && n > 0 ? n : MAX_RECAP_COMMENTS;
}

function wouldMakeThreeInARow<T extends { teacherName: string }>(result: T[], next: T): boolean {
  if (result.length < 2) return false;
  const key = teacherKey(next);
  return teacherKey(result[result.length - 1]) === key && teacherKey(result[result.length - 2]) === key;
}

function interleaveTeachers<T extends { teacherName: string }>(comments: T[]): T[] {
  if (comments.length <= 2) return [...comments];
  const remaining = [...comments];
  const result: T[] = [];
  while (remaining.length > 0) {
    const idx = remaining.findIndex((c) => !wouldMakeThreeInARow(result, c));
    const pick = idx === -1 ? 0 : idx;
    result.push(remaining.splice(pick, 1)[0]);
  }
  return result;
}

function resolveOrderedComments<T extends { id: string; note?: string }>(
  allWithNotes: T[],
  orderedCommentIds: string[],
  excludedCommentIds?: Set<string>
): T[] {
  const byId = new Map(allWithNotes.map((s) => [s.id, s]));
  const excluded = excludedCommentIds ?? new Set<string>();
  return orderedCommentIds
    .map((id) => byId.get(id))
    .filter((s): s is T => Boolean(s && s.note?.trim() && !excluded.has(s.id)));
}

export function fillCommentsToMax<T extends { id: string; note?: string; teacherName: string }>(
  current: T[],
  allWithNotesNewestFirst: T[],
  bulkSignatureIds: Set<string>,
  options: Pick<RecapEmailOptions, "prioritizeIndividualNotes" | "excludedCommentIds" | "maxComments">
): T[] {
  const max = recapCommentCap(options);
  if (current.length >= max) return current.slice(0, max);

  const excluded = options.excludedCommentIds ?? new Set<string>();
  const used = new Set(current.map((c) => c.id));
  const teacherCounts = new Map<string, number>();
  let selfCount = 0;
  let peerCount = 0;
  for (const sig of current) {
    teacherCounts.set(teacherKey(sig), (teacherCounts.get(teacherKey(sig)) ?? 0) + 1);
    const kind = getCommentNominationKind(sig);
    if (kind === "SELF") selfCount++;
    else if (kind === "PEER") peerCount++;
  }

  let candidatePool = allWithNotesNewestFirst.filter((s) => !excluded.has(s.id) && !used.has(s.id));
  if (options.prioritizeIndividualNotes && allWithNotesNewestFirst.length > 4) {
    const individualOnly = candidatePool.filter((s) => !bulkSignatureIds.has(s.id));
    if (individualOnly.length >= 3) {
      const bulkOnly = candidatePool.filter((s) => bulkSignatureIds.has(s.id));
      candidatePool = [...individualOnly, ...bulkOnly];
    }
  }

  const result = [...current];
  const tryAdd = (sig: T, ignoreTeacherCap: boolean): boolean => {
    if (result.length >= max) return false;
    if (result.some((c) => c.id === sig.id)) return false;
    const kind = getCommentNominationKind(sig);
    if (kind === "SELF" && selfCount >= MAX_SELF_NOMINATED_COMMENTS) return false;
    if (kind === "PEER" && peerCount >= MAX_PEER_NOMINATED_COMMENTS) return false;
    const key = teacherKey(sig);
    if (!ignoreTeacherCap && (teacherCounts.get(key) ?? 0) >= MAX_COMMENTS_PER_TEACHER) return false;
    result.push(sig);
    teacherCounts.set(key, (teacherCounts.get(key) ?? 0) + 1);
    if (kind === "SELF") selfCount++;
    else if (kind === "PEER") peerCount++;
    return true;
  };

  for (const sig of candidatePool) tryAdd(sig, false);
  if (result.length < max) {
    for (const sig of candidatePool) tryAdd(sig, true);
  }
  return result;
}

export function buildBulkSignatureIdSet(allSignatures: RecapSignature[]): Set<string> {
  const groups = new Map<string, RecapSignature[]>();
  for (const sig of allSignatures) {
    const noteKey = (sig.note || "").trim().toLowerCase();
    if (!noteKey) continue;
    const timeBucket = Math.floor((sig.timestamp || 0) / (5 * 60 * 1000));
    const key = `${sig.teacherName}|${sig.subject}|${sig.value}|${noteKey}|${timeBucket}`;
    const list = groups.get(key) ?? [];
    list.push(sig);
    groups.set(key, list);
  }
  const bulkIds = new Set<string>();
  for (const list of groups.values()) {
    if (list.length >= 3) {
      for (const s of list) bulkIds.add(s.id);
    }
  }
  return bulkIds;
}

function formatCommentDate(timestamp: number): string {
  if (!timestamp || timestamp <= 0) return FAMILY_RECAP_YEAR;
  try {
    return new Date(timestamp).toLocaleDateString("en-AU", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Australia/Sydney",
    });
  } catch {
    return FAMILY_RECAP_YEAR;
  }
}

export function selectRecapComments(
  allWithNotesNewestFirst: RecapSignature[],
  bulkSignatureIds: Set<string>,
  options: Pick<RecapEmailOptions, "prioritizeIndividualNotes" | "excludedCommentIds" | "orderedCommentIds" | "maxComments">
): RecapSignature[] {
  const max = recapCommentCap(options);
  const excluded = options.excludedCommentIds ?? new Set<string>();
  const orderedIds = (options.orderedCommentIds ?? []).filter(Boolean);
  if (orderedIds.length > 0) {
    const ordered = resolveOrderedComments(allWithNotesNewestFirst, orderedIds, excluded);
    if (ordered.length > 0) {
      return fillCommentsToMax(ordered, allWithNotesNewestFirst, bulkSignatureIds, options);
    }
  }

  const available = allWithNotesNewestFirst.filter((s) => !excluded.has(s.id));

  let candidatePool = available;
  if (options.prioritizeIndividualNotes && available.length > 4) {
    const individualOnly = available.filter((s) => !bulkSignatureIds.has(s.id));
    if (individualOnly.length >= 3) {
      const bulkOnly = available.filter((s) => bulkSignatureIds.has(s.id));
      candidatePool = [...individualOnly, ...bulkOnly];
    }
  }

  const selected: RecapSignature[] = [];
  const teacherCounts = new Map<string, number>();
  let selfCount = 0;
  let peerCount = 0;

  for (const sig of candidatePool) {
    if (selected.length >= max) break;
    const kind = getCommentNominationKind(sig);
    if (kind === "SELF") {
      if (selfCount >= MAX_SELF_NOMINATED_COMMENTS) continue;
      selfCount++;
    } else if (kind === "PEER") {
      if (peerCount >= MAX_PEER_NOMINATED_COMMENTS) continue;
      peerCount++;
    }
    const key = teacherKey(sig);
    if ((teacherCounts.get(key) ?? 0) >= MAX_COMMENTS_PER_TEACHER) continue;
    teacherCounts.set(key, (teacherCounts.get(key) ?? 0) + 1);
    selected.push(sig);
  }

  return interleaveTeachers(selected);
}

export function buildFamilyRecapEmail(
  student: RecapStudent,
  studentSignatures: RecapSignature[],
  bulkSignatureIds: Set<string>,
  options: RecapEmailOptions
): BuiltFamilyRecap {
  const firstName = getStudentFirstName(student.name);
  const parentSalutation = student.parentName?.trim() || `Family of ${student.name}`;
  const parentEmail = student.parentEmail?.trim() || "";
  const replyToEmail = (options.replyToEmail || DEFAULT_SECONDARY_REPLY_TO_EMAIL).trim();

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
  const comments = selectRecapComments(allCommentsNewestFirst, bulkSignatureIds, options);

  const topValuesNames = valueCounts
    .slice(0, 2)
    .map((v) => v.value)
    .join(" and ");
  const nextGrade = nextYearGradeLabel(student.grade);

  let subjectLine = `${firstName}’s 2026 Values Passport Year-in-Review — Sathya Sai College`;
  let introParagraphs: string[] = [];
  let closingParagraphs: string[] = [];

  if (effectiveTier === "HIGH") {
    subjectLine = `Celebrating ${firstName}’s 2026 Values Passport Journey — Sathya Sai College`;
    introParagraphs = [
      `As we bring the 2026 school year to a close at Sathya Sai College, we want to share a special recap of ${firstName}’s progress in our Values Passport program.`,
      `Throughout ${student.grade}, teachers across the college have consistently recognised ${firstName} for living out our core Human Values — Truth, Love, Peace, Right Conduct, and Non-Violence — both in the classroom and in the wider school community.`,
    ];
    closingParagraphs = [
      `Thank you for the partnership and support you provide at home in nurturing these qualities. We encourage you to read through these comments with ${firstName} over the holidays and celebrate the character they bring to our school community every day.`,
    ];
  } else if (effectiveTier === "MODERATE") {
    subjectLine = `${firstName}’s 2026 Values Passport Recap & Teacher Comments`;
    const countPhrase = options.includeStampCounts
      ? `earned ${totalStamps} Values Passport stamps across ${subjects.length} subjects and school settings`
      : `was recognised across ${subjects.length} subjects and school settings`;
    introParagraphs = [
      `As we wrap up the 2026 school year at Sathya Sai College, we are delighted to share a look back at ${firstName}’s journey with the Values Passport this year in ${student.grade}.`,
      `The Values Passport isn't just about counting points — it is about noticing and celebrating the everyday moments where students choose kindness, integrity, calm, and responsibility. This year, ${firstName} ${countPhrase}${topValuesNames ? `, with particular strengths in ${topValuesNames}` : ""}.`,
    ];
    closingParagraphs = [
      `Every one of these moments reflects the positive spirit ${firstName} brings to ${student.grade}. We hope you enjoy sharing these reflections together as a family and celebrating ${firstName}’s growth this year.`,
    ];
  } else if (effectiveTier === "LIGHT") {
    subjectLine = `Moments of Character: ${firstName}’s 2026 Values Passport Reflections`;
    introParagraphs = [
      `As we conclude the 2026 school year at Sathya Sai College, we wanted to share some special reflections from ${firstName}’s teachers recorded in the Values Passport during ${student.grade}.`,
      `Throughout the year, our staff look for genuine moments where students demonstrate our core Human Values — Truth, Love, Peace, Right Conduct, and Non-Violence — whether through a quiet act of kindness, steady focus in class, or lending a hand to others.`,
    ];
    closingParagraphs = [
      isYear10Grade(student.grade)
        ? `Every one of these moments reflects the positive spirit ${firstName} has shown this year. We hope you enjoy sharing these reflections together as a family and celebrating ${firstName}’s growth.`
        : nextGrade
          ? `As ${firstName} steps into ${nextGrade} next year, we look forward to seeing them continue to build confidence, use the Values Passport to set personal goals, and share their strengths across the school.`
          : `We thank ${firstName} for the positive moments shared with our school community this year and wish them every success ahead.`,
      `Thank you for your ongoing support of our school community, and we wish your family a peaceful and happy holiday break.`,
    ];
  } else {
    subjectLine = `${firstName}’s 2026 Values Passport Year-in-Review`;
    introParagraphs = [
      `As the 2026 school year comes to a close at Sathya Sai College, we would like to share a recap of ${firstName}’s Values Passport from ${student.grade}.`,
      `Over the course of the year, our teachers have awarded stamps to recognise moments where ${firstName} put our five core Human Values — Truth, Love, Peace, Right Conduct, and Non-Violence — into practice.`,
    ];
    closingParagraphs = [
      `We encourage you to share these moments with ${firstName} as you reflect on the year together. Thank you for partnering with us to nurture character, kindness, and excellence in our students.`,
    ];
  }

  const showCountsInSnapshot = options.includeStampCounts && effectiveTier !== "LIGHT";
  const htmlBody = buildInlineHtmlEmail({
    firstName,
    grade: student.grade,
    parentSalutation,
    replyToEmail,
    introParagraphs,
    closingParagraphs,
    showCountsInSnapshot,
    totalStamps,
    valueCounts,
    subjects,
    comments,
  });

  return {
    subjectLine,
    htmlBody,
    parentEmail,
    parentSalutation,
    firstName,
    totalStamps,
    commentsCount: comments.length,
    tier,
  };
}

function buildInlineHtmlEmail(params: {
  firstName: string;
  grade: string;
  parentSalutation: string;
  replyToEmail: string;
  introParagraphs: string[];
  closingParagraphs: string[];
  showCountsInSnapshot: boolean;
  totalStamps: number;
  valueCounts: { value: string; count: number }[];
  subjects: string[];
  comments: RecapSignature[];
}): string {
  const {
    firstName,
    grade,
    parentSalutation,
    replyToEmail,
    introParagraphs,
    closingParagraphs,
    showCountsInSnapshot,
    totalStamps,
    valueCounts,
    subjects,
    comments,
  } = params;

  const valuePillsHtml = valueCounts
    .map(({ value, count }) => {
      const palette = VALUE_HEX[value] || { bg: "#f3f4f6", text: "#1f2937", border: "#e5e7eb" };
      const label = showCountsInSnapshot ? `${value}: ${count}` : value;
      return `<span style="display:inline-block;margin:3px 6px 3px 0;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:700;background:${palette.bg};color:${palette.text};border:1px solid ${palette.border};">${escapeHtml(label)}</span>`;
    })
    .join("");

  const commentsHtml = comments
    .map((c) => {
      const palette = VALUE_HEX[c.value] || { bg: "#f3f4f6", text: "#1f2937", border: "#e5e7eb" };
      const sub = c.subValue
        ? `<span style="display:inline-block;margin-left:6px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#eff6ff;color:#1e40af;">${escapeHtml(c.subValue)}</span>`
        : "";
      return `<div style="margin-bottom:14px;padding:14px 16px;border-radius:12px;background:#f9fafb;border:1px solid #e5e7eb;"><div style="margin-bottom:6px;"><span style="font-weight:700;color:#111827;font-size:14px;">${escapeHtml(c.subject)}</span><span style="display:inline-block;margin-left:8px;padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700;background:${palette.bg};color:${palette.text};border:1px solid ${palette.border};">${escapeHtml(c.value)}</span>${sub}<span style="float:right;font-size:12px;color:#6b7280;">${escapeHtml(formatCommentDate(c.timestamp))}</span></div><div style="font-size:12px;color:#4b5563;margin-bottom:8px;">Awarded by <strong>${escapeHtml(c.teacherName)}</strong></div><div style="background:#ffffff;border-left:3px solid #10b981;padding:10px 12px;border-radius:0 8px 8px 0;font-size:14px;color:#374151;line-height:1.5;">&ldquo;${escapeHtml((c.note || "").trim())}&rdquo;</div></div>`;
    })
    .join("");

  const introHtml = introParagraphs
    .map((p) => `<p style="font-size:15px;line-height:1.6;color:#374151;margin:0 0 14px 0;">${escapeHtml(p)}</p>`)
    .join("");
  const closingHtml = closingParagraphs
    .map((p) => `<p style="font-size:15px;line-height:1.6;color:#374151;margin:16px 0 0 0;">${escapeHtml(p)}</p>`)
    .join("");
  const stampLine = showCountsInSnapshot
    ? `<div style="font-size:14px;color:#1f2937;margin-bottom:10px;"><strong>Total Stamps Earned:</strong> ${totalStamps}</div>`
    : "";

  return `<div style="max-width:680px;margin:0 auto;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2937;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;"><div style="background:#065f46;color:#ffffff;padding:22px 28px;border-bottom:4px solid #facc15;"><div style="font-size:20px;font-weight:800;letter-spacing:-0.01em;">Sathya Sai College</div><div style="font-size:11px;color:#a7f3d0;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;margin-top:2px;">Values Passport &bull; 2026 Family Year-in-Review</div></div><div style="padding:28px;"><p style="font-size:15px;margin:0 0 16px 0;">Dear <strong>${escapeHtml(parentSalutation)}</strong>,</p>${introHtml}<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:18px 20px;margin:20px 0;"><div style="font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:#065f46;margin-bottom:10px;">${escapeHtml(firstName)}’s 2026 Values Passport (${escapeHtml(grade)})</div>${stampLine}<div style="margin-bottom:10px;">${valuePillsHtml}</div><div style="font-size:13px;color:#4b5563;"><strong>Settings Recognised:</strong> ${escapeHtml(subjects.join(", ") || "None recorded")}</div></div><h3 style="font-size:16px;font-weight:800;color:#1e3a8a;margin:24px 0 12px 0;">Teacher Comments &amp; Recognition Notes</h3>${commentsHtml}${closingHtml}<div style="margin-top:24px;padding-top:16px;border-top:1px solid #e5e7eb;font-size:14px;color:#374151;">Warm regards,<br/><strong style="color:#065f46;">Sathya Sai College Secondary Team</strong><div style="font-size:12px;color:#6b7280;margin-top:6px;">Replies to this email are directed to the Secondary School office: <a href="mailto:${escapeHtml(replyToEmail)}" style="color:#065f46;">${escapeHtml(replyToEmail)}</a></div></div></div></div>`;
}
