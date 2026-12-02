import { CoreValue, Signature, Student } from '../types';

/** Physical Values Badge: stamps required in that core value. */
export const VALUE_MASTER_STAMP_THRESHOLD = 20;

/** Physical Values Badge: distinct subjects/settings required in that core value. */
export const VALUE_MASTER_SETTING_THRESHOLD = 6;

/** Physical stock on hand per core value. */
export const VALUE_MASTER_BADGE_STOCK_PER_VALUE = 50;

/** Halfway to 20 stamps — used for the admin “getting close” list. */
export const VALUE_MASTER_CLOSE_STAMP_THRESHOLD = 10;

export const VALUE_MASTER_CORE_VALUES: CoreValue[] = [
  CoreValue.TRUTH,
  CoreValue.LOVE,
  CoreValue.PEACE,
  CoreValue.RIGHT_CONDUCT,
  CoreValue.NON_VIOLENCE,
];

export const VALUE_MASTER_ACHIEVEMENT_ID: Record<CoreValue, string> = {
  [CoreValue.TRUTH]: 'master-truth',
  [CoreValue.LOVE]: 'master-love',
  [CoreValue.PEACE]: 'master-peace',
  [CoreValue.RIGHT_CONDUCT]: 'master-right-conduct',
  [CoreValue.NON_VIOLENCE]: 'master-non-violence',
};

export interface ValueMasterProgress {
  value: CoreValue;
  stampCount: number;
  uniqueSettings: number;
  stampsNeeded: number;
  settingsNeeded: number;
  isEarned: boolean;
  isClose: boolean;
}

export interface StudentValueMasterRow {
  studentId: string;
  name: string;
  grade: string;
  byValue: Record<CoreValue, ValueMasterProgress>;
  earnedCount: number;
  closeCount: number;
  totalStamps: number;
}

export function coreValueFromMasterAchievementId(id: string): CoreValue | undefined {
  switch (id) {
    case 'master-truth':
      return CoreValue.TRUTH;
    case 'master-love':
      return CoreValue.LOVE;
    case 'master-peace':
      return CoreValue.PEACE;
    case 'master-right-conduct':
      return CoreValue.RIGHT_CONDUCT;
    case 'master-non-violence':
      return CoreValue.NON_VIOLENCE;
    default:
      return undefined;
  }
}

export function getValueMasterProgress(
  signatures: Signature[],
  value: CoreValue
): ValueMasterProgress {
  const valueSigs = signatures.filter((s) => s.value === value);
  const stampCount = valueSigs.length;
  const uniqueSettings = new Set(valueSigs.map((s) => s.subject)).size;
  const isEarned =
    stampCount >= VALUE_MASTER_STAMP_THRESHOLD &&
    uniqueSettings >= VALUE_MASTER_SETTING_THRESHOLD;
  return {
    value,
    stampCount,
    uniqueSettings,
    stampsNeeded: Math.max(0, VALUE_MASTER_STAMP_THRESHOLD - stampCount),
    settingsNeeded: Math.max(0, VALUE_MASTER_SETTING_THRESHOLD - uniqueSettings),
    isEarned,
    isClose: !isEarned && stampCount >= VALUE_MASTER_CLOSE_STAMP_THRESHOLD,
  };
}

export function buildStudentValueMasterRow(
  student: Student,
  signatures: Signature[]
): StudentValueMasterRow {
  const byValue = {} as Record<CoreValue, ValueMasterProgress>;
  let earnedCount = 0;
  let closeCount = 0;
  for (const value of VALUE_MASTER_CORE_VALUES) {
    const progress = getValueMasterProgress(signatures, value);
    byValue[value] = progress;
    if (progress.isEarned) earnedCount += 1;
    if (progress.isClose) closeCount += 1;
  }
  return {
    studentId: student.id,
    name: student.name,
    grade: student.grade,
    byValue,
    earnedCount,
    closeCount,
    totalStamps: signatures.length,
  };
}

export function buildValueMasterSchoolRows(
  students: Student[],
  signatures: Signature[]
): StudentValueMasterRow[] {
  const byStudent = new Map<string, Signature[]>();
  for (const sig of signatures) {
    const list = byStudent.get(sig.studentId);
    if (list) list.push(sig);
    else byStudent.set(sig.studentId, [sig]);
  }
  return students.map((student) =>
    buildStudentValueMasterRow(student, byStudent.get(student.id) ?? [])
  );
}

export function remainingNeedsLabel(progress: ValueMasterProgress): string {
  if (progress.isEarned) return 'Earned';
  const parts: string[] = [];
  if (progress.stampsNeeded > 0) {
    parts.push(`${progress.stampsNeeded} more stamp${progress.stampsNeeded === 1 ? '' : 's'}`);
  }
  if (progress.settingsNeeded > 0) {
    parts.push(
      `${progress.settingsNeeded} more setting${progress.settingsNeeded === 1 ? '' : 's'}`
    );
  }
  return parts.join(', ');
}
