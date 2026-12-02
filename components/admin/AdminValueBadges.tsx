import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Loader2, Medal, Search, Sparkles } from 'lucide-react';
import { CoreValue } from '../../types';
import { CORE_VALUES, SCHOOL_GRADES } from '../../constants';
import {
  getAllSignatures,
  getSchoolStudents,
  isStudentShownOnLeaderboard,
  reloadStudentsCacheFromFirestore,
} from '../../services/dataService';
import {
  VALUE_MASTER_BADGE_STOCK_PER_VALUE,
  VALUE_MASTER_CLOSE_STAMP_THRESHOLD,
  VALUE_MASTER_CORE_VALUES,
  VALUE_MASTER_SETTING_THRESHOLD,
  VALUE_MASTER_STAMP_THRESHOLD,
  buildValueMasterSchoolRows,
  remainingNeedsLabel,
  type StudentValueMasterRow,
  type ValueMasterProgress,
} from '../../utils/valueMasterBadges';

const VALUE_SHORT: Record<CoreValue, string> = {
  [CoreValue.TRUTH]: 'Truth',
  [CoreValue.LOVE]: 'Love',
  [CoreValue.PEACE]: 'Peace',
  [CoreValue.RIGHT_CONDUCT]: 'Right Conduct',
  [CoreValue.NON_VIOLENCE]: 'Non-Violence',
};

function closenessRank(progress: ValueMasterProgress): number {
  return progress.stampsNeeded + progress.settingsNeeded * 2;
}

export const AdminValueBadges: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<StudentValueMasterRow[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [gradeFilter, setGradeFilter] = useState<string>('ALL');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await reloadStudentsCacheFromFirestore();
      const signatures = await getAllSignatures();
      const roster = getSchoolStudents().filter(isStudentShownOnLeaderboard);
      setRows(buildValueMasterSchoolRows(roster, signatures));
      setLoading(false);
    };
    void load();
  }, []);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return rows.filter((row) => {
      if (gradeFilter !== 'ALL' && row.grade !== gradeFilter) return false;
      if (!q) return true;
      return row.name.toLowerCase().includes(q) || row.grade.toLowerCase().includes(q);
    });
  }, [rows, searchTerm, gradeFilter]);

  const earnedByValue = useMemo(() => {
    const map = {} as Record<CoreValue, StudentValueMasterRow[]>;
    for (const value of VALUE_MASTER_CORE_VALUES) {
      map[value] = filtered.filter((row) => row.byValue[value].isEarned);
    }
    return map;
  }, [filtered]);

  const closeItems = useMemo(() => {
    const items: { row: StudentValueMasterRow; progress: ValueMasterProgress }[] = [];
    for (const row of filtered) {
      for (const value of VALUE_MASTER_CORE_VALUES) {
        const progress = row.byValue[value];
        if (progress.isClose) items.push({ row, progress });
      }
    }
    return items.sort((a, b) => closenessRank(a.progress) - closenessRank(b.progress));
  }, [filtered]);

  const tableRows = useMemo(
    () =>
      [...filtered].sort((a, b) => {
        if (b.earnedCount !== a.earnedCount) return b.earnedCount - a.earnedCount;
        if (b.closeCount !== a.closeCount) return b.closeCount - a.closeCount;
        return b.totalStamps - a.totalStamps;
      }),
    [filtered]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-emerald-800">
        <Loader2 className="animate-spin h-8 w-8 mr-2" /> Loading badge progress...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <Award className="text-emerald-700" /> Values Badges
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Earn a badge with <strong>{VALUE_MASTER_STAMP_THRESHOLD} stamps</strong> in that value across
          at least <strong>{VALUE_MASTER_SETTING_THRESHOLD} subjects/settings</strong>. Getting close
          starts at {VALUE_MASTER_CLOSE_STAMP_THRESHOLD}+ stamps. Stock: {VALUE_MASTER_BADGE_STOCK_PER_VALUE} per value.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[12rem]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search students..."
            className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm"
          />
        </div>
        <select
          value={gradeFilter}
          onChange={(e) => setGradeFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="ALL">All years</option>
          {SCHOOL_GRADES.map((grade) => (
            <option key={grade} value={grade}>
              {grade}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {VALUE_MASTER_CORE_VALUES.map((value) => {
          const earned = earnedByValue[value].length;
          const remaining = Math.max(0, VALUE_MASTER_BADGE_STOCK_PER_VALUE - earned);
          return (
            <div
              key={value}
              className={`rounded-xl border p-4 ${CORE_VALUES[value].color}`}
            >
              <div className="text-xs font-bold uppercase tracking-wide">{VALUE_SHORT[value]}</div>
              <div className="mt-2 text-2xl font-extrabold tabular-nums">{earned}</div>
              <div className="text-xs mt-1">
                awarded · {remaining} of {VALUE_MASTER_BADGE_STOCK_PER_VALUE} left
              </div>
            </div>
          );
        })}
      </div>

      <section>
        <h3 className="font-bold text-gray-900 flex items-center gap-2 mb-3">
          <Medal size={18} className="text-emerald-700" /> Earned badges ({filtered.filter((r) => r.earnedCount > 0).length} students)
        </h3>
        {filtered.every((r) => r.earnedCount === 0) ? (
          <p className="text-sm text-gray-500 bg-gray-50 border border-gray-100 rounded-lg p-4">
            No students have earned a Values Badge yet.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
            {filtered
              .filter((row) => row.earnedCount > 0)
              .sort((a, b) => b.earnedCount - a.earnedCount)
              .map((row) => (
                <li key={row.studentId} className="px-4 py-3 flex flex-wrap items-center gap-2 bg-white">
                  <Link to={`/student/${row.studentId}`} className="font-semibold text-emerald-800 hover:underline">
                    {row.name}
                  </Link>
                  <span className="text-xs text-gray-500">{row.grade}</span>
                  <div className="flex flex-wrap gap-1 ml-auto">
                    {VALUE_MASTER_CORE_VALUES.filter((v) => row.byValue[v].isEarned).map((value) => (
                      <span
                        key={value}
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${CORE_VALUES[value].color}`}
                      >
                        {VALUE_SHORT[value]}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="font-bold text-gray-900 flex items-center gap-2 mb-3">
          <Sparkles size={18} className="text-amber-600" /> Getting close ({closeItems.length})
        </h3>
        {closeItems.length === 0 ? (
          <p className="text-sm text-gray-500 bg-gray-50 border border-gray-100 rounded-lg p-4">
            No students currently have {VALUE_MASTER_CLOSE_STAMP_THRESHOLD}+ stamps in a value without earning the badge.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
            {closeItems.map(({ row, progress }) => (
              <li
                key={`${row.studentId}-${progress.value}`}
                className="px-4 py-3 flex flex-wrap items-center gap-2 bg-white"
              >
                <Link to={`/student/${row.studentId}`} className="font-semibold text-emerald-800 hover:underline">
                  {row.name}
                </Link>
                <span className="text-xs text-gray-500">{row.grade}</span>
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${CORE_VALUES[progress.value].color}`}>
                  {VALUE_SHORT[progress.value]}
                </span>
                <span className="text-sm text-gray-700 tabular-nums">
                  {progress.stampCount}/{VALUE_MASTER_STAMP_THRESHOLD} stamps · {progress.uniqueSettings}/{VALUE_MASTER_SETTING_THRESHOLD} settings
                </span>
                <span className="text-xs text-amber-800 ml-auto">{remainingNeedsLabel(progress)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="font-bold text-gray-900 mb-3">All students ({tableRows.length})</h3>
        <div className="overflow-x-auto border border-gray-200 rounded-xl">
          <table className="w-full text-sm text-left min-w-[720px]">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Year</th>
                {VALUE_MASTER_CORE_VALUES.map((value) => (
                  <th key={value} className="px-3 py-3 whitespace-nowrap">
                    {VALUE_SHORT[value]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row) => (
                <tr key={row.studentId} className="border-t border-gray-100">
                  <td className="px-4 py-2">
                    <Link to={`/student/${row.studentId}`} className="font-medium text-emerald-800 hover:underline">
                      {row.name}
                    </Link>
                  </td>
                  <td className="px-4 py-2 text-gray-500 whitespace-nowrap">{row.grade}</td>
                  {VALUE_MASTER_CORE_VALUES.map((value) => {
                    const progress = row.byValue[value];
                    return (
                      <td key={value} className="px-3 py-2 tabular-nums">
                        <span
                          className={
                            progress.isEarned
                              ? 'font-bold text-emerald-800'
                              : progress.isClose
                                ? 'font-semibold text-amber-800'
                                : 'text-gray-600'
                          }
                          title={remainingNeedsLabel(progress)}
                        >
                          {progress.stampCount}/{progress.uniqueSettings}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-gray-400 mt-2">
          Each cell is stamps / unique settings. Green = earned. Amber = getting close.
        </p>
      </section>
    </div>
  );
};
