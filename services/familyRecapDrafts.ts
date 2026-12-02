import { collection, deleteDoc, doc, getDocs, setDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { FamilyRecapDraft } from '../types';
import { FAMILY_RECAP_YEAR } from '../utils/familyRecapEmail';

export function familyRecapDraftDocId(studentId: string, year = FAMILY_RECAP_YEAR): string {
  return `${studentId}_${year}`.replace(/[/.#$\[\]]/g, '_');
}

function parseDraft(id: string, data: Record<string, unknown>): FamilyRecapDraft | null {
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
    year: typeof data.year === 'string' ? data.year : FAMILY_RECAP_YEAR,
    excludedCommentIds: excluded,
    orderedCommentIds: ordered,
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
    updatedByEmail: typeof data.updatedByEmail === 'string' ? data.updatedByEmail : undefined,
  };
}

export async function fetchFamilyRecapDrafts(): Promise<Record<string, FamilyRecapDraft>> {
  const map: Record<string, FamilyRecapDraft> = {};
  try {
    const snap = await getDocs(collection(db, 'family_recap_drafts'));
    snap.docs.forEach((docSnap) => {
      const parsed = parseDraft(docSnap.id, docSnap.data() as Record<string, unknown>);
      if (parsed) map[parsed.studentId] = parsed;
    });
  } catch (err) {
    console.warn('Could not read family_recap_drafts:', err);
  }
  return map;
}

export async function saveFamilyRecapDraft(draft: FamilyRecapDraft): Promise<void> {
  await setDoc(doc(db, 'family_recap_drafts', familyRecapDraftDocId(draft.studentId, draft.year)), {
    studentId: draft.studentId,
    year: draft.year,
    excludedCommentIds: draft.excludedCommentIds,
    orderedCommentIds: draft.orderedCommentIds,
    updatedAt: draft.updatedAt,
    updatedByEmail: draft.updatedByEmail || '',
  });
}

export async function deleteFamilyRecapDraft(studentId: string): Promise<void> {
  await deleteDoc(doc(db, 'family_recap_drafts', familyRecapDraftDocId(studentId)));
}
