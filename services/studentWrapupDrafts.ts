import { collection, deleteDoc, doc, getDocs, setDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { StudentWrapupDraft } from '../types';
import { STUDENT_WRAPUP_YEAR } from '../utils/studentWrapupEmail';

export function studentWrapupDraftDocId(studentId: string, year = STUDENT_WRAPUP_YEAR): string {
  return `${studentId}_${year}`.replace(/[/.#$\[\]]/g, '_');
}

function parseDraft(id: string, data: Record<string, unknown>): StudentWrapupDraft | null {
  const studentId = typeof data.studentId === 'string' ? data.studentId : id.replace(/_2026$/, '');
  if (!studentId) return null;
  const excluded = Array.isArray(data.excludedCommentIds)
    ? data.excludedCommentIds.filter((item): item is string => typeof item === 'string')
    : [];
  const ordered = Array.isArray(data.orderedCommentIds)
    ? data.orderedCommentIds.filter((item): item is string => typeof item === 'string')
    : [];
  return {
    studentId,
    year: typeof data.year === 'string' ? data.year : STUDENT_WRAPUP_YEAR,
    excludedCommentIds: excluded,
    orderedCommentIds: ordered,
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
    updatedByEmail: typeof data.updatedByEmail === 'string' ? data.updatedByEmail : undefined,
  };
}

export async function fetchStudentWrapupDrafts(): Promise<Record<string, StudentWrapupDraft>> {
  const map: Record<string, StudentWrapupDraft> = {};
  try {
    const snap = await getDocs(collection(db, 'student_wrapup_drafts'));
    snap.docs.forEach((docSnap) => {
      const parsed = parseDraft(docSnap.id, docSnap.data() as Record<string, unknown>);
      if (parsed) map[parsed.studentId] = parsed;
    });
  } catch (err) {
    console.warn('Could not read student_wrapup_drafts:', err);
  }
  return map;
}

export async function saveStudentWrapupDraft(draft: StudentWrapupDraft): Promise<void> {
  await setDoc(doc(db, 'student_wrapup_drafts', studentWrapupDraftDocId(draft.studentId, draft.year)), {
    studentId: draft.studentId,
    year: draft.year,
    excludedCommentIds: draft.excludedCommentIds,
    orderedCommentIds: draft.orderedCommentIds,
    updatedAt: draft.updatedAt,
    updatedByEmail: draft.updatedByEmail || '',
  });
}

export async function deleteStudentWrapupDraft(studentId: string): Promise<void> {
  await deleteDoc(doc(db, 'student_wrapup_drafts', studentWrapupDraftDocId(studentId)));
}
