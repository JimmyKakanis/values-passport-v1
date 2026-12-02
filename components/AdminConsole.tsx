import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  BarChart2,
  Users, 
  GraduationCap, 
  BookOpen, 
  Plus, 
  Search, 
  Trash2, 
  Edit2, 
  Save, 
  X,
  Shield,
  Loader2,
  AlertTriangle,
  RotateCcw,
  MessageSquare,
  ArrowUp,
  ArrowDown,
  Archive,
  ArchiveRestore,
  LogIn,
  FileSpreadsheet,
  Mail,
  Send,
  Award
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { Student, Teacher, SystemSettings, FeedbackSubmission, UserRole, Subject } from '../types';
import { 
  getAllStudents, 
  getAdminStudentDirectoryFromCache,
  reloadStudentsCacheFromFirestore,
  getAllTeachers, 
  getSystemSettings, 
  addStudent, 
  updateStudent, 
  deleteStudent,
  archiveStudents,
  unarchiveStudents,
  addTeacher,
  removeTeacher,
  updateTeacher,
  updateSubjects,
  seedDatabase,
  resetAllProgress,
  resetStudentProgress,
  migrateTeacherName,
  mergeAllDuplicateStudentRecords,
  isStaffParticipantGrade,
  getAllFeedbackSubmissions
} from '../services/dataService';
import { SCHOOL_GRADES } from '../constants';
import { provisionAuthUserWithPassword } from '../firebaseConfig';
import {
  getEffectiveSubjectCatalog,
  getAcademicSubjectsForCatalog,
  getLocationSubjectsForCatalog,
  getNominationRoutingGaps,
} from '../utils/subjectCatalog';

import { SchoolAnalytics } from './SchoolAnalytics';
import { ParentContactImportModal } from './ParentContactImportModal';
import { AdminFamilyRecapEmails } from './admin/AdminFamilyRecapEmails';
import { AdminStudentWrapupEmails } from './admin/AdminStudentWrapupEmails';
import { AdminSentEmailsTab } from './admin/AdminSentEmailsTab';
import { AdminValueBadges } from './admin/AdminValueBadges';

type StudentDirectorySortKey = 'firstName' | 'grade' | 'lastLogin';

const TWO_WEEKS_MS = 14 * 24 * 60 * 60 * 1000;

function formatStudentLastLogin(ts?: number): { label: string; title: string; recent: boolean } {
  if (typeof ts !== 'number' || ts <= 0) {
    return { label: 'Never', title: 'This student has not signed in yet', recent: false };
  }
  const date = new Date(ts);
  return {
    label: formatDistanceToNow(date, { addSuffix: true }),
    title: format(date, 'MMM d, yyyy h:mm a'),
    recent: Date.now() - ts <= TWO_WEEKS_MS,
  };
}

function gradeSortValue(grade: string): number {
  const digits = grade.replace(/\D/g, '');
  return digits ? parseInt(digits, 10) : 0;
}

function firstNameFromFullName(fullName: string): string {
  const t = fullName.trim();
  const space = t.indexOf(' ');
  return (space === -1 ? t : t.slice(0, space)).toLowerCase();
}

export const AdminConsole: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'ANALYTICS' | 'STUDENTS' | 'BADGES' | 'FAMILY_EMAILS' | 'STUDENT_EMAILS' | 'SENT_EMAILS' | 'TEACHERS' | 'SETTINGS' | 'MIGRATION' | 'FEEDBACK'>('ANALYTICS');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Data States
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);

  // Student Management State
  const [searchTerm, setSearchTerm] = useState('');
  const [studentSortKey, setStudentSortKey] = useState<StudentDirectorySortKey>('grade');
  const [studentSortDir, setStudentSortDir] = useState<'asc' | 'desc'>('asc');
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [isImportParentsOpen, setIsImportParentsOpen] = useState(false);
  const [newStudent, setNewStudent] = useState<Partial<Student>>({ name: '', email: '', grade: '' });
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [showArchivedStudents, setShowArchivedStudents] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const selectAllStudentsRef = useRef<HTMLInputElement>(null);

  // Teacher Management State
  const [newTeacher, setNewTeacher] = useState<Partial<Teacher>>({ name: '', email: '', role: 'TEACHER' });
  const [newTeacherPassword, setNewTeacherPassword] = useState('');
  const [isAddTeacherOpen, setIsAddTeacherOpen] = useState(false);
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [assignmentDraft, setAssignmentDraft] = useState<{
    assignedSubjects: Subject[];
    homeroomGrades: string[];
  }>({ assignedSubjects: [], homeroomGrades: [] });

  // Settings Management State
  const [newSubject, setNewSubject] = useState('');

  const [feedbackSubmissions, setFeedbackSubmissions] = useState<FeedbackSubmission[]>([]);

  // Load Initial Data
  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      if (activeTab === 'STUDENTS') {
        const ok = await reloadStudentsCacheFromFirestore();
        const roster = ok
          ? getAdminStudentDirectoryFromCache()
          : (await getAllStudents()).filter((s) => !isStaffParticipantGrade(s.grade));
        setStudents(roster);
      } else if (activeTab === 'TEACHERS') {
        const [data, settingsData] = await Promise.all([
          getAllTeachers(),
          getSystemSettings(),
        ]);
        setTeachers(data);
        if (settingsData) setSettings(settingsData);
      } else if (activeTab === 'SETTINGS') {
        const data = await getSystemSettings();
        setSettings(data);
      } else if (activeTab === 'FEEDBACK') {
        const data = await getAllFeedbackSubmissions();
        setFeedbackSubmissions(data);
      }
      // Analytics, Badges, and email tabs fetch their own data internally
    } catch (err) {
      console.error(err);
      setError('Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  const handleSeed = async () => {
    setLoading(true);
    try {
      const result = await seedDatabase();
      if (result.success) {
        setSuccess('Database seeded successfully!');
        loadData();
      } else {
        setError(`Failed to seed database: ${result.error}`);
      }
    } catch (err: any) {
      setError(`Error during seeding: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleResetProgress = async () => {
    if (!window.confirm("Are you sure you want to RESET ALL SCORES AND STAMPS? This will delete all student progress but keep student accounts. This cannot be undone.")) return;

    setLoading(true);
    try {
      const result = await resetAllProgress();
      if (result.success) {
        setSuccess('All progress (stamps, rewards, scores) has been reset!');
        loadData();
      } else {
        setError(`Failed to reset progress: ${result.error}`);
      }
    } catch (err: any) {
      setError(`Error during reset: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleResetStudent = async (student: Student) => {
    if(!window.confirm(`Are you sure you want to RESET progress for ${student.name}? This will delete all their stamps, rewards, quiz scores, and private engagement entries (intentions, reflections, goal check-ins).`)) return;
    
    setLoading(true);
    const result = await resetStudentProgress(student.id);
    setLoading(false);
    
    if (result.success) {
        setSuccess(`Progress reset for ${student.name}`);
        loadData();
    } else {
        setError(`Failed to reset student: ${result.error}`);
    }
  };


  const handleFixLegacyTeacherName = async () => {
    if(!window.confirm('This will update all stamps from "Current Teacher" to "Mr Aaron Shepherd". Continue?')) return;
    
    setLoading(true);
    const result = await migrateTeacherName("Current Teacher", "Mr Aaron Shepherd");
    setLoading(false);

    if (result.success) {
        setSuccess(`Successfully migrated ${result.count} signatures to Mr Aaron Shepherd`);
    } else {
        setError('Migration failed');
    }
  };

  const handleMergeDuplicateStudents = async () => {
    if (
      !window.confirm(
        'Merge duplicate student records that share the same email? Stamps and progress will be moved onto one profile per email, then extra rows are deleted.'
      )
    ) {
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    const result = await mergeAllDuplicateStudentRecords();
    setLoading(false);

    if (result.success) {
      setSuccess(
        result.groupsMerged > 0
          ? `Merged ${result.groupsMerged} duplicate group(s); removed ${result.recordsRemoved} extra record(s). ${result.details.join(' ')}`
          : 'No duplicate student emails found.'
      );
      await reloadStudentsCacheFromFirestore();
      setStudents(getAdminStudentDirectoryFromCache());
    } else {
      setError(result.error || 'Duplicate merge failed');
    }
  };

  // Student Handlers
  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudent.name || !newStudent.email || !newStudent.grade) return;
    
    setLoading(true);
    const studentToAdd: Omit<Student, 'id'> = {
        name: newStudent.name,
        email: newStudent.email,
        grade: newStudent.grade,
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${newStudent.name.replace(' ', '')}&backgroundColor=b6e3f4`,
        ...(newStudent.parentEmail?.trim()
          ? {
              parentEmail: newStudent.parentEmail.trim(),
              parentName: newStudent.parentName?.trim() || undefined,
              parentDigestEnabled: !!newStudent.parentDigestEnabled,
              parentConsentRecordedAt: newStudent.parentConsentRecordedAt,
            }
          : {}),
    };

    if (studentToAdd.parentDigestEnabled && studentToAdd.parentEmail && !studentToAdd.parentConsentRecordedAt) {
      setLoading(false);
      setError('Parent weekly digest requires consent. Record consent or leave parent digest off.');
      return;
    }

    const result = await addStudent(studentToAdd);
    setLoading(false);
    
    if (result) {
        setSuccess('Student added successfully');
        setNewStudent({
          name: '',
          email: '',
          grade: '',
          parentEmail: undefined,
          parentName: undefined,
          parentDigestEnabled: undefined,
          parentConsentRecordedAt: undefined,
        });
        setIsAddStudentOpen(false);
        loadData();
    } else {
        setError('Failed to add student');
    }
  };

  const handleUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    
    setLoading(true);
    if (editingStudent.parentDigestEnabled && editingStudent.parentEmail?.trim() && !editingStudent.parentConsentRecordedAt) {
        setLoading(false);
        setError('Parent weekly digest requires a consent timestamp. Click “Record parent consent” or disable parent digest.');
        return;
    }

    const result = await updateStudent(editingStudent.id, {
        name: editingStudent.name,
        email: editingStudent.email,
        grade: editingStudent.grade,
        parentEmail: editingStudent.parentEmail?.trim() || undefined,
        parentName: editingStudent.parentName?.trim() || undefined,
        parentDigestEnabled: !!editingStudent.parentDigestEnabled,
        parentConsentRecordedAt: editingStudent.parentConsentRecordedAt,
    });
    setLoading(false);

    if (result) {
        setSuccess('Student updated successfully');
        setEditingStudent(null);
        loadData();
    } else {
        setError('Failed to update student');
    }
  };

  const handleDeleteStudent = async (id: string) => {
    if(!window.confirm('Permanently delete this student and their document? This cannot be undone. Use Archive if you only want to remove access and hide them from lists.')) return;
    
    setLoading(true);
    const result = await deleteStudent(id);
    setLoading(false);
    
    if (result) {
        setSuccess('Student deleted');
        loadData();
    } else {
        setError('Failed to delete student');
    }
  };

  const handleArchiveSelectedStudents = async () => {
    const ids = selectedStudentIds.filter((id) => {
      const s = students.find((x) => x.id === id);
      return s && !s.archived;
    });
    if (ids.length === 0) return;
    if (
      !window.confirm(
        `Archive ${ids.length} student${ids.length === 1 ? '' : 's'}? They will be hidden from teacher lists and the leaderboard and cannot sign in until restored.`
      )
    ) {
      return;
    }
    setLoading(true);
    setError('');
    const result = await archiveStudents(ids);
    setLoading(false);
    if (result.success) {
      setSuccess(`Archived ${ids.length} student${ids.length === 1 ? '' : 's'}.`);
      setSelectedStudentIds((prev) => prev.filter((id) => !ids.includes(id)));
      loadData();
    } else {
      setError(result.error || 'Failed to archive students.');
    }
  };

  const handleRestoreSelectedStudents = async () => {
    const ids = selectedStudentIds.filter((id) => {
      const s = students.find((x) => x.id === id);
      return s?.archived;
    });
    if (ids.length === 0) return;
    setLoading(true);
    setError('');
    const result = await unarchiveStudents(ids);
    setLoading(false);
    if (result.success) {
      setSuccess(`Restored ${ids.length} student${ids.length === 1 ? '' : 's'}.`);
      setSelectedStudentIds((prev) => prev.filter((id) => !ids.includes(id)));
      loadData();
    } else {
      setError(result.error || 'Failed to restore students.');
    }
  };

  const handleArchiveOneStudent = async (student: Student) => {
    if (student.archived) return;
    if (
      !window.confirm(
        `Archive ${student.name}? They will be hidden from teacher lists and cannot sign in until restored.`
      )
    ) {
      return;
    }
    setLoading(true);
    setError('');
    const result = await archiveStudents([student.id]);
    setLoading(false);
    if (result.success) {
      setSuccess(`Archived ${student.name}.`);
      setSelectedStudentIds((prev) => prev.filter((id) => id !== student.id));
      setEditingStudent((e) => (e?.id === student.id ? null : e));
      loadData();
    } else {
      setError(result.error || 'Failed to archive student.');
    }
  };

  const handleRestoreOneStudent = async (student: Student) => {
    if (!student.archived) return;
    setLoading(true);
    setError('');
    const result = await unarchiveStudents([student.id]);
    setLoading(false);
    if (result.success) {
      setSuccess(`Restored ${student.name}.`);
      setSelectedStudentIds((prev) => prev.filter((id) => id !== student.id));
      loadData();
    } else {
      setError(result.error || 'Failed to restore student.');
    }
  };

  // Teacher Handlers
  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeacher.name || !newTeacher.email) return;

    const trimmedPassword = newTeacherPassword.trim();
    if (trimmedPassword && trimmedPassword.length < 6) {
      setError('Initial password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    const roleToSave: UserRole =
      newTeacher.role === 'ADMIN' || newTeacher.role === 'VIEWER' ? newTeacher.role : 'TEACHER';

    let authProvisionNote = '';
    if (trimmedPassword) {
      const authResult = await provisionAuthUserWithPassword(newTeacher.email, trimmedPassword);
      if (!authResult.ok) {
        setLoading(false);
        setError(authResult.error || 'Could not create initial password for this email.');
        return;
      }
      authProvisionNote = authResult.alreadyExisted
        ? ' (Login account already existed; existing password kept.)'
        : ' with custom initial password.';
    }

    const result = await addTeacher({
        name: newTeacher.name,
        email: newTeacher.email.trim(),
        role: roleToSave
    } as Teacher);
    setLoading(false);

    if (result) {
        setSuccess(
          `${roleToSave === 'VIEWER' ? 'Viewer' : 'Teacher'} added successfully${authProvisionNote}`
        );
        setNewTeacher({ name: '', email: '', role: 'TEACHER' });
        setNewTeacherPassword('');
        setIsAddTeacherOpen(false);
        loadData();
    } else {
        setError('Failed to add user');
    }
  };

  const handleRemoveTeacher = async (id: string) => {
    if(!window.confirm('Are you sure you want to remove this teacher? They will lose access immediately.')) return;
    
    setLoading(true);
    const result = await removeTeacher(id);
    setLoading(false);

    if (result) {
        setSuccess('Teacher removed');
        loadData();
    } else {
        setError('Failed to remove teacher');
    }
  };

  const handleTeacherRoleChange = async (teacher: Teacher, role: UserRole) => {
    if (!teacher.id || role === teacher.role) return;
    setLoading(true);
    setError('');
    const ok = await updateTeacher(teacher.id, { role });
    setLoading(false);
    if (ok) {
      setSuccess(`Updated ${teacher.name} to ${role}. They should refresh or sign in again to see all admin menu items.`);
      loadData();
    } else {
      setError('Failed to update teacher role.');
    }
  };

  const openTeacherAssignments = (teacher: Teacher) => {
    if (!teacher.id) return;
    setEditingTeacherId(teacher.id);
    setAssignmentDraft({
      assignedSubjects: teacher.assignedSubjects ?? [],
      homeroomGrades: teacher.homeroomGrades ?? [],
    });
  };

  const toggleDraftSubject = (subject: Subject) => {
    setAssignmentDraft((prev) => ({
      ...prev,
      assignedSubjects: prev.assignedSubjects.includes(subject)
        ? prev.assignedSubjects.filter((s) => s !== subject)
        : [...prev.assignedSubjects, subject],
    }));
  };

  const toggleDraftGrade = (grade: string) => {
    setAssignmentDraft((prev) => ({
      ...prev,
      homeroomGrades: prev.homeroomGrades.includes(grade)
        ? prev.homeroomGrades.filter((g) => g !== grade)
        : [...prev.homeroomGrades, grade],
    }));
  };

  const handleSaveTeacherAssignments = async (teacher: Teacher) => {
    if (!teacher.id) return;
    setLoading(true);
    setError('');
    const ok = await updateTeacher(teacher.id, {
      assignedSubjects: assignmentDraft.assignedSubjects,
      homeroomGrades: assignmentDraft.homeroomGrades,
    });
    setLoading(false);
    if (ok) {
      setSuccess(`Updated stamp request routing for ${teacher.name}.`);
      setEditingTeacherId(null);
      loadData();
    } else {
      setError('Failed to update teacher assignments.');
    }
  };

  // Settings Handlers
  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject || !settings) return;
    
    if (settings.subjects.includes(newSubject)) {
        setError('Subject already exists');
        return;
    }

    setLoading(true);
    const updatedSubjects = [...settings.subjects, newSubject];
    const result = await updateSubjects(updatedSubjects);
    setLoading(false);

    if (result) {
        setSuccess('Subject added');
        setNewSubject('');
        loadData();
    } else {
        setError('Failed to add subject');
    }
  };

  const handleRemoveSubject = async (subjectToRemove: string) => {
    if (!settings) return;
    if(!window.confirm(`Are you sure you want to remove ${subjectToRemove}?`)) return;

    setLoading(true);
    const updatedSubjects = settings.subjects.filter(s => s !== subjectToRemove);
    const result = await updateSubjects(updatedSubjects);
    setLoading(false);

    if (result) {
        setSuccess('Subject removed');
        loadData();
    } else {
        setError('Failed to remove subject');
    }
  };

  const toggleStudentDirectorySort = (key: StudentDirectorySortKey) => {
    if (studentSortKey === key) {
      setStudentSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setStudentSortKey(key);
      setStudentSortDir('asc');
    }
  };

  const duplicateStudentGroups = useMemo(() => {
    const byEmail = new Map<string, Student[]>();
    for (const s of students) {
      const key = (s.email || '').toLowerCase().trim();
      if (!key) continue;
      const group = byEmail.get(key) ?? [];
      group.push(s);
      byEmail.set(key, group);
    }
    return [...byEmail.values()].filter((group) => group.length > 1);
  }, [students]);

  const sortedFilteredStudents = useMemo(() => {
    const term = searchTerm.toLowerCase();
    const visible = students.filter((s) => showArchivedStudents || !s.archived);
    const filtered = visible.filter(
      (s) =>
        s.name.toLowerCase().includes(term) || s.email.toLowerCase().includes(term)
    );
    const mult = studentSortDir === 'asc' ? 1 : -1;
    const list = [...filtered];
    list.sort((a, b) => {
      if (studentSortKey === 'grade') {
        const g = gradeSortValue(a.grade) - gradeSortValue(b.grade);
        if (g !== 0) return mult * g;
        return mult * firstNameFromFullName(a.name).localeCompare(firstNameFromFullName(b.name));
      }
      if (studentSortKey === 'lastLogin') {
        const aLogin = typeof a.lastLoginAt === 'number' && a.lastLoginAt > 0 ? a.lastLoginAt : 0;
        const bLogin = typeof b.lastLoginAt === 'number' && b.lastLoginAt > 0 ? b.lastLoginAt : 0;
        if (aLogin !== bLogin) return mult * (aLogin - bLogin);
        return mult * firstNameFromFullName(a.name).localeCompare(firstNameFromFullName(b.name));
      }
      const c = firstNameFromFullName(a.name).localeCompare(firstNameFromFullName(b.name));
      if (c !== 0) return mult * c;
      return mult * (gradeSortValue(a.grade) - gradeSortValue(b.grade));
    });
    return list;
  }, [students, searchTerm, showArchivedStudents, studentSortKey, studentSortDir]);

  const subjectCatalog = useMemo(
    () => getEffectiveSubjectCatalog(settings?.subjects),
    [settings?.subjects]
  );

  const academicSubjectsForRouting = useMemo(
    () => getAcademicSubjectsForCatalog(subjectCatalog),
    [subjectCatalog]
  );

  const locationSubjectsForRouting = useMemo(
    () => getLocationSubjectsForCatalog(subjectCatalog),
    [subjectCatalog]
  );

  const nominationRoutingGaps = useMemo(
    () => getNominationRoutingGaps(teachers, subjectCatalog),
    [teachers, subjectCatalog]
  );

  const toggleStudentRowSelected = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const visibleStudentIds = sortedFilteredStudents.map((s) => s.id);
  const allVisibleSelected =
    visibleStudentIds.length > 0 &&
    visibleStudentIds.every((id) => selectedStudentIds.includes(id));
  const someVisibleSelected = visibleStudentIds.some((id) => selectedStudentIds.includes(id));

  const selectedToArchive = selectedStudentIds.filter((id) => {
    const s = students.find((x) => x.id === id);
    return s && !s.archived;
  });
  const selectedToRestore = selectedStudentIds.filter((id) => {
    const s = students.find((x) => x.id === id);
    return s?.archived;
  });

  useEffect(() => {
    const el = selectAllStudentsRef.current;
    if (el) {
      el.indeterminate = someVisibleSelected && !allVisibleSelected;
    }
  }, [someVisibleSelected, allVisibleSelected]);

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <Shield className="text-emerald-800" /> 
            Admin Console
          </h1>
          <p className="text-gray-500">Manage users, roles, and system settings.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 bg-white p-1 rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        <button
          onClick={() => setActiveTab('ANALYTICS')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-colors whitespace-nowrap ${
            activeTab === 'ANALYTICS' 
              ? 'bg-emerald-100 text-emerald-900' 
              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <BarChart2 size={20} /> Analytics
        </button>
        <button
          onClick={() => setActiveTab('STUDENTS')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-colors whitespace-nowrap ${
            activeTab === 'STUDENTS' 
              ? 'bg-emerald-100 text-emerald-900' 
              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <GraduationCap size={20} /> Students
        </button>
        <button
          onClick={() => setActiveTab('BADGES')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-colors whitespace-nowrap ${
            activeTab === 'BADGES'
              ? 'bg-emerald-100 text-emerald-900'
              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <Award size={20} /> Badges
        </button>
        <button
          onClick={() => setActiveTab('FAMILY_EMAILS')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-colors whitespace-nowrap ${
            activeTab === 'FAMILY_EMAILS' 
              ? 'bg-emerald-100 text-emerald-900' 
              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <Mail size={20} /> Family Emails
        </button>
        <button
          onClick={() => setActiveTab('STUDENT_EMAILS')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-colors whitespace-nowrap ${
            activeTab === 'STUDENT_EMAILS' 
              ? 'bg-emerald-100 text-emerald-900' 
              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <GraduationCap size={20} /> Student Emails
        </button>
        <button
          onClick={() => setActiveTab('SENT_EMAILS')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-colors whitespace-nowrap ${
            activeTab === 'SENT_EMAILS' 
              ? 'bg-emerald-100 text-emerald-900' 
              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <Send size={20} /> Sent Emails
        </button>
        <button
          onClick={() => setActiveTab('TEACHERS')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-colors ${
            activeTab === 'TEACHERS' 
              ? 'bg-emerald-100 text-emerald-900' 
              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <Users size={20} /> Teachers
        </button>
        <button
          onClick={() => setActiveTab('SETTINGS')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-colors ${
            activeTab === 'SETTINGS' 
              ? 'bg-emerald-100 text-emerald-900' 
              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <BookOpen size={20} /> Subjects & Settings
        </button>
        <button
          onClick={() => setActiveTab('MIGRATION')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-colors ${
            activeTab === 'MIGRATION' 
              ? 'bg-yellow-100 text-yellow-900' 
              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <AlertTriangle size={20} /> Data Migration
        </button>
        <button
          onClick={() => setActiveTab('FEEDBACK')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-colors whitespace-nowrap ${
            activeTab === 'FEEDBACK' 
              ? 'bg-emerald-100 text-emerald-900' 
              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <MessageSquare size={20} /> Feedback
        </button>
      </div>

      {/* Content Area */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 min-h-[400px]">
        {error && (
          <div className="mb-4 p-4 bg-red-50 text-red-700 rounded-lg flex items-center gap-2">
            <AlertTriangle size={20} /> {error}
          </div>
        )}
        {success && (
          <div className="mb-4 p-4 bg-green-50 text-green-700 rounded-lg flex items-center gap-2">
            <Shield size={20} /> {success}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center h-64 text-emerald-800">
            <Loader2 className="animate-spin h-8 w-8 mr-2" /> Loading...
          </div>
        ) : (
          <>
            {activeTab === 'ANALYTICS' && (
                <SchoolAnalytics />
            )}

            {activeTab === 'FAMILY_EMAILS' && (
                <AdminFamilyRecapEmails />
            )}

            {activeTab === 'STUDENT_EMAILS' && (
                <AdminStudentWrapupEmails />
            )}

            {activeTab === 'SENT_EMAILS' && (
                <AdminSentEmailsTab />
            )}

            {activeTab === 'BADGES' && (
                <AdminValueBadges />
            )}

            {activeTab === 'STUDENTS' && (
              <div>
                <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
                    <h2 className="text-xl font-bold">Student Directory</h2>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsImportParentsOpen(true)}
                        className="bg-white border border-emerald-600 text-emerald-800 px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-emerald-50 font-bold"
                      >
                        <FileSpreadsheet size={20} /> Import Parent Info
                      </button>
                      <button 
                        onClick={() => setIsAddStudentOpen(true)}
                        className="bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-emerald-700 font-bold"
                      >
                        <Plus size={20} /> Add Student
                      </button>
                    </div>
                </div>

                <ParentContactImportModal
                  isOpen={isImportParentsOpen}
                  students={students}
                  onClose={() => setIsImportParentsOpen(false)}
                  onImportComplete={(updatedCount) => {
                    setIsImportParentsOpen(false);
                    setSuccess(`Imported parent contact details for ${updatedCount} student${updatedCount === 1 ? '' : 's'}.`);
                    void loadData();
                  }}
                />

                {duplicateStudentGroups.length > 0 && (
                  <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <p className="font-bold text-amber-900">
                        {duplicateStudentGroups.length} duplicate email group(s) found
                      </p>
                      <p className="text-sm text-amber-800">
                        {duplicateStudentGroups
                          .map((group) => `${group[0].name} (${group.length} records)`)
                          .join(' · ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleMergeDuplicateStudents()}
                      disabled={loading}
                      className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 font-bold whitespace-nowrap disabled:opacity-50"
                    >
                      Merge Duplicates
                    </button>
                  </div>
                )}

                {/* Add Student Form */}
                {isAddStudentOpen && (
                    <div className="bg-gray-50 p-4 rounded-lg mb-6 border border-gray-200">
                        <h3 className="font-bold text-gray-800 mb-3">Add New Student</h3>
                        <form onSubmit={handleAddStudent} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <input 
                                type="text" 
                                placeholder="Full Name" 
                                className="p-2 border rounded"
                                value={newStudent.name}
                                onChange={e => setNewStudent({...newStudent, name: e.target.value})}
                                required
                            />
                            <input 
                                type="email" 
                                placeholder="Email Address" 
                                className="p-2 border rounded"
                                value={newStudent.email}
                                onChange={e => setNewStudent({...newStudent, email: e.target.value})}
                                required
                            />
                            <input 
                                type="text" 
                                placeholder="Grade (e.g. Year 7)" 
                                className="p-2 border rounded"
                                value={newStudent.grade}
                                onChange={e => setNewStudent({...newStudent, grade: e.target.value})}
                                required
                            />
                            <div className="flex gap-2 md:col-span-4">
                                <button type="submit" className="bg-emerald-600 text-white px-4 py-2 rounded font-bold flex-1">Save</button>
                                <button type="button" onClick={() => setIsAddStudentOpen(false)} className="bg-gray-300 text-gray-700 px-4 py-2 rounded font-bold">Cancel</button>
                            </div>
                            <p className="md:col-span-4 text-xs text-gray-500 font-semibold uppercase tracking-wide">Parent / guardian (optional)</p>
                            <input
                                type="email"
                                placeholder="Parent email"
                                className="p-2 border rounded"
                                value={newStudent.parentEmail || ''}
                                onChange={(e) => setNewStudent({ ...newStudent, parentEmail: e.target.value })}
                            />
                            <input
                                type="text"
                                placeholder="Parent name (salutation)"
                                className="p-2 border rounded"
                                value={newStudent.parentName || ''}
                                onChange={(e) => setNewStudent({ ...newStudent, parentName: e.target.value })}
                            />
                            <label className="flex items-center gap-2 text-sm text-gray-700 md:col-span-2">
                                <input
                                    type="checkbox"
                                    checked={!!newStudent.parentDigestEnabled}
                                    onChange={(e) => setNewStudent({ ...newStudent, parentDigestEnabled: e.target.checked })}
                                />
                                Weekly digest to parent
                            </label>
                            <button
                                type="button"
                                className="text-sm text-emerald-700 font-bold underline md:col-span-2"
                                onClick={() => setNewStudent({ ...newStudent, parentConsentRecordedAt: Date.now() })}
                            >
                                Record parent consent (timestamp)
                            </button>
                        </form>
                    </div>
                )}

                {/* Search & directory options */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      type="text"
                      placeholder="Search students by name or email..."
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <label className="flex items-center gap-2 text-sm text-gray-700 whitespace-nowrap shrink-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showArchivedStudents}
                      onChange={(e) => {
                        setShowArchivedStudents(e.target.checked);
                        setSelectedStudentIds([]);
                      }}
                    />
                    Show archived
                  </label>
                </div>

                {selectedStudentIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                    <span className="text-sm font-bold text-emerald-900">
                      {selectedStudentIds.length} selected
                    </span>
                    <button
                      type="button"
                      disabled={selectedToArchive.length === 0}
                      onClick={handleArchiveSelectedStudents}
                      className="text-sm font-bold px-3 py-1.5 rounded-lg bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-1"
                    >
                      <Archive size={16} /> Archive ({selectedToArchive.length})
                    </button>
                    <button
                      type="button"
                      disabled={selectedToRestore.length === 0}
                      onClick={handleRestoreSelectedStudents}
                      className="text-sm font-bold px-3 py-1.5 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-1"
                    >
                      <ArchiveRestore size={16} /> Restore ({selectedToRestore.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedStudentIds([])}
                      className="text-sm font-medium text-gray-600 hover:text-gray-900 underline"
                    >
                      Clear selection
                    </button>
                  </div>
                )}

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50 text-gray-600 text-sm uppercase tracking-wider border-b">
                                <th className="p-3 w-10 align-middle">
                                  <input
                                    ref={selectAllStudentsRef}
                                    type="checkbox"
                                    className="rounded border-gray-300"
                                    checked={allVisibleSelected}
                                    onChange={() => {
                                      if (allVisibleSelected) {
                                        setSelectedStudentIds((prev) =>
                                          prev.filter((id) => !visibleStudentIds.includes(id))
                                        );
                                      } else {
                                        setSelectedStudentIds((prev) => {
                                          const set = new Set([...prev, ...visibleStudentIds]);
                                          return Array.from(set);
                                        });
                                      }
                                    }}
                                    title="Select all visible students"
                                    aria-label="Select all visible students"
                                  />
                                </th>
                                <th className="p-3">
                                  <button
                                    type="button"
                                    onClick={() => toggleStudentDirectorySort('firstName')}
                                    className="inline-flex items-center gap-1 font-semibold text-gray-600 hover:text-emerald-800 uppercase tracking-wider"
                                    title="Sort by first name"
                                  >
                                    Name
                                    {studentSortKey === 'firstName' ? (
                                      studentSortDir === 'asc' ? (
                                        <ArrowUp className="shrink-0" size={14} aria-hidden />
                                      ) : (
                                        <ArrowDown className="shrink-0" size={14} aria-hidden />
                                      )
                                    ) : null}
                                  </button>
                                </th>
                                <th className="p-3">Email</th>
                                <th className="p-3">
                                  <button
                                    type="button"
                                    onClick={() => toggleStudentDirectorySort('grade')}
                                    className="inline-flex items-center gap-1 font-semibold text-gray-600 hover:text-emerald-800 uppercase tracking-wider"
                                    title="Sort by grade"
                                  >
                                    Grade
                                    {studentSortKey === 'grade' ? (
                                      studentSortDir === 'asc' ? (
                                        <ArrowUp className="shrink-0" size={14} aria-hidden />
                                      ) : (
                                        <ArrowDown className="shrink-0" size={14} aria-hidden />
                                      )
                                    ) : null}
                                  </button>
                                </th>
                                <th className="p-3">
                                  <button
                                    type="button"
                                    onClick={() => toggleStudentDirectorySort('lastLogin')}
                                    className="inline-flex items-center gap-1 font-semibold text-gray-600 hover:text-emerald-800 uppercase tracking-wider"
                                    title="Sort by last login"
                                  >
                                    Last login
                                    {studentSortKey === 'lastLogin' ? (
                                      studentSortDir === 'asc' ? (
                                        <ArrowUp className="shrink-0" size={14} aria-hidden />
                                      ) : (
                                        <ArrowDown className="shrink-0" size={14} aria-hidden />
                                      )
                                    ) : null}
                                  </button>
                                </th>
                                <th className="p-3">Parent</th>
                                <th className="p-3">Parent weekly</th>
                                <th className="p-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sortedFilteredStudents.map(student => (
                                <tr
                                  key={student.id}
                                  className={`border-b hover:bg-gray-50 ${student.archived ? 'opacity-70 bg-gray-50/80' : ''}`}
                                >
                                    <td className="p-3 align-middle w-10">
                                      <input
                                        type="checkbox"
                                        className="rounded border-gray-300"
                                        checked={selectedStudentIds.includes(student.id)}
                                        disabled={!!editingStudent}
                                        onChange={() => toggleStudentRowSelected(student.id)}
                                        aria-label={`Select ${student.name}`}
                                      />
                                    </td>
                                    <td className="p-3 font-medium text-emerald-900">
                                      <div className="flex items-center gap-3">
                                        <img src={student.avatar} alt={student.name} className="w-8 h-8 rounded-full bg-gray-100" />
                                        {editingStudent?.id === student.id ? (
                                            <input 
                                                className="border p-1 rounded" 
                                                value={editingStudent.name} 
                                                onChange={e => setEditingStudent({...editingStudent, name: e.target.value})}
                                            />
                                        ) : (
                                            <>
                                              {student.name}
                                              {student.archived && (
                                                <span className="ml-2 text-xs font-bold uppercase tracking-wide text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
                                                  Archived
                                                </span>
                                              )}
                                            </>
                                        )}
                                      </div>
                                    </td>
                                    <td className="p-3 text-gray-600">
                                        {editingStudent?.id === student.id ? (
                                            <input 
                                                className="border p-1 rounded" 
                                                value={editingStudent.email} 
                                                onChange={e => setEditingStudent({...editingStudent, email: e.target.value})}
                                            />
                                        ) : (
                                            student.email
                                        )}
                                    </td>
                                    <td className="p-3 text-gray-600">
                                        {editingStudent?.id === student.id ? (
                                            <input 
                                                className="border p-1 rounded w-24" 
                                                value={editingStudent.grade} 
                                                onChange={e => setEditingStudent({...editingStudent, grade: e.target.value})}
                                            />
                                        ) : (
                                            <span className="px-2 py-1 bg-gray-100 rounded text-xs font-bold">{student.grade}</span>
                                        )}
                                    </td>
                                    <td className="p-3 text-sm whitespace-nowrap">
                                      {(() => {
                                        const login = formatStudentLastLogin(student.lastLoginAt);
                                        return (
                                          <span
                                            className={`inline-flex items-center gap-1.5 ${
                                              login.recent
                                                ? 'text-emerald-700'
                                                : login.label === 'Never'
                                                  ? 'text-gray-400'
                                                  : 'text-gray-600'
                                            }`}
                                            title={login.title}
                                          >
                                            <LogIn
                                              size={14}
                                              className={
                                                login.recent
                                                  ? 'text-emerald-500'
                                                  : login.label === 'Never'
                                                    ? 'text-gray-300'
                                                    : 'text-gray-400'
                                              }
                                              aria-hidden
                                            />
                                            {login.label}
                                          </span>
                                        );
                                      })()}
                                    </td>
                                    <td className="p-3 text-gray-600 text-sm max-w-[140px]">
                                        {editingStudent?.id === student.id ? (
                                            <div className="flex flex-col gap-1">
                                                <input
                                                    className="border p-1 rounded text-xs w-full"
                                                    placeholder="Parent email"
                                                    value={editingStudent.parentEmail || ''}
                                                    onChange={(e) =>
                                                        setEditingStudent({ ...editingStudent, parentEmail: e.target.value })
                                                    }
                                                />
                                                <input
                                                    className="border p-1 rounded text-xs w-full"
                                                    placeholder="Parent name"
                                                    value={editingStudent.parentName || ''}
                                                    onChange={(e) =>
                                                        setEditingStudent({ ...editingStudent, parentName: e.target.value })
                                                    }
                                                />
                                            </div>
                                        ) : student.parentEmail || student.parentName ? (
                                            <div className="flex flex-col">
                                                {student.parentName && (
                                                    <span className="font-medium text-gray-800 text-xs truncate" title={student.parentName}>
                                                        {student.parentName}
                                                    </span>
                                                )}
                                                <span className="text-xs text-gray-600 truncate" title={student.parentEmail}>
                                                    {student.parentEmail || '—'}
                                                </span>
                                            </div>
                                        ) : (
                                            '—'
                                        )}
                                    </td>
                                    <td className="p-3 text-sm">
                                        {editingStudent?.id === student.id ? (
                                            <div className="flex flex-col gap-1">
                                                <label className="flex items-center gap-1 text-xs">
                                                    <input
                                                        type="checkbox"
                                                        checked={!!editingStudent.parentDigestEnabled}
                                                        onChange={(e) =>
                                                            setEditingStudent({
                                                                ...editingStudent,
                                                                parentDigestEnabled: e.target.checked,
                                                            })
                                                        }
                                                    />
                                                    Enable
                                                </label>
                                                <button
                                                    type="button"
                                                    className="text-xs text-emerald-700 underline text-left"
                                                    onClick={() =>
                                                        setEditingStudent({
                                                            ...editingStudent,
                                                            parentConsentRecordedAt: Date.now(),
                                                        })
                                                    }
                                                >
                                                    Record consent
                                                </button>
                                            </div>
                                        ) : student.parentDigestEnabled ? (
                                            <span className="text-emerald-700 font-bold">On</span>
                                        ) : (
                                            '—'
                                        )}
                                    </td>
                                    <td className="p-3 text-right">
                                        {editingStudent?.id === student.id ? (
                                            <div className="flex justify-end gap-2">
                                                <button onClick={handleUpdateStudent} className="text-green-600 hover:bg-green-50 p-1 rounded"><Save size={18} /></button>
                                                <button onClick={() => setEditingStudent(null)} className="text-gray-500 hover:bg-gray-100 p-1 rounded"><X size={18} /></button>
                                            </div>
                                        ) : (
                                            <div className="flex justify-end gap-2 flex-wrap">
                                                <button onClick={() => setEditingStudent(student)} className="text-blue-600 hover:bg-blue-50 p-1 rounded" title="Edit"><Edit2 size={18} /></button>
                                                {student.archived ? (
                                                  <button
                                                    onClick={() => handleRestoreOneStudent(student)}
                                                    className="text-emerald-700 hover:bg-emerald-50 p-1 rounded"
                                                    title="Restore"
                                                  >
                                                    <ArchiveRestore size={18} />
                                                  </button>
                                                ) : (
                                                  <>
                                                    <button
                                                      onClick={() => handleArchiveOneStudent(student)}
                                                      className="text-amber-700 hover:bg-amber-50 p-1 rounded"
                                                      title="Archive"
                                                    >
                                                      <Archive size={18} />
                                                    </button>
                                                    <button onClick={() => handleResetStudent(student)} className="text-orange-600 hover:bg-orange-50 p-1 rounded" title="Reset Progress"><RotateCcw size={18} /></button>
                                                  </>
                                                )}
                                                <button onClick={() => handleDeleteStudent(student.id)} className="text-red-600 hover:bg-red-50 p-1 rounded" title="Delete permanently"><Trash2 size={18} /></button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {sortedFilteredStudents.length === 0 && (
                                <tr>
                                    <td colSpan={8} className="p-8 text-center text-gray-500">
                                        No students found matching your search.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
              </div>
            )}

            {activeTab === 'TEACHERS' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold">Authorized Teachers &amp; Viewers</h2>
                    <button 
                        onClick={() => setIsAddTeacherOpen(true)}
                        className="bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-emerald-700 font-bold"
                    >
                        <Plus size={20} /> Add Staff / Viewer
                    </button>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  Configure staff access and stamp request routing: academic subjects go to teachers listed under{' '}
                  <strong>Subjects taught</strong>; playground, assembly, and other locations go to{' '}
                  <strong>Homeroom years</strong>. Set role to <strong>VIEWER</strong> for board members (external emails supported; read-only access to student comments and school highlights).
                </p>

                {(nominationRoutingGaps.academicWithoutTeachers.length > 0 ||
                  nominationRoutingGaps.homeroomGradesWithoutTeachers.length > 0) && (
                  <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                    <p className="font-bold mb-2 flex items-center gap-2">
                      <AlertTriangle size={16} />
                      Routing gaps — assign teachers below so requests reach the right inbox
                    </p>
                    {nominationRoutingGaps.academicWithoutTeachers.length > 0 && (
                      <p className="mb-1">
                        <strong>No subject teacher assigned:</strong>{' '}
                        {nominationRoutingGaps.academicWithoutTeachers.join(', ')}
                      </p>
                    )}
                    {nominationRoutingGaps.homeroomGradesWithoutTeachers.length > 0 && (
                      <p>
                        <strong>No homeroom teacher for year:</strong>{' '}
                        {nominationRoutingGaps.homeroomGradesWithoutTeachers.join(', ')}
                      </p>
                    )}
                  </div>
                )}

                <div className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700">
                  <p className="font-bold text-gray-900 mb-2">Routing coverage</p>
                  <p className="mb-1">
                    <strong>Academic ({academicSubjectsForRouting.length}):</strong>{' '}
                    {academicSubjectsForRouting.join(', ')}
                  </p>
                  <p>
                    <strong>Locations &amp; events ({locationSubjectsForRouting.length}):</strong>{' '}
                    {locationSubjectsForRouting.join(', ')}
                  </p>
                </div>

                {/* Add Teacher Form */}
                {isAddTeacherOpen && (
                    <div className="bg-gray-50 p-4 rounded-lg mb-6 border border-gray-200">
                        <h3 className="font-bold text-gray-800 mb-3">Add New Staff or Board Viewer</h3>
                        <form onSubmit={handleAddTeacher} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                            <input 
                                type="text" 
                                placeholder="Full Name" 
                                className="p-2 border rounded"
                                value={newTeacher.name}
                                onChange={e => setNewTeacher({...newTeacher, name: e.target.value})}
                                required
                            />
                            <input 
                                type="email" 
                                placeholder="Email (school or external for Viewer)" 
                                className="p-2 border rounded"
                                value={newTeacher.email}
                                onChange={e => setNewTeacher({...newTeacher, email: e.target.value})}
                                required
                            />
                            <select
                                value={newTeacher.role || 'TEACHER'}
                                onChange={e => setNewTeacher({...newTeacher, role: e.target.value as UserRole})}
                                className="p-2 border rounded bg-white font-medium text-gray-800"
                                aria-label="Role for new user"
                            >
                                <option value="TEACHER">TEACHER (Standard Staff)</option>
                                <option value="ADMIN">ADMIN (Full Access)</option>
                                <option value="VIEWER">VIEWER (Board Read-Only)</option>
                            </select>
                            <input
                                type="text"
                                placeholder="Initial password (optional, min 6)"
                                className="p-2 border rounded bg-white text-gray-800"
                                value={newTeacherPassword}
                                onChange={e => setNewTeacherPassword(e.target.value)}
                                minLength={6}
                            />
                            <div className="flex gap-2">
                                <button type="submit" className="bg-emerald-600 text-white px-4 py-2 rounded font-bold flex-1">Save</button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsAddTeacherOpen(false);
                                    setNewTeacherPassword('');
                                  }}
                                  className="bg-gray-300 text-gray-700 px-4 py-2 rounded font-bold"
                                >
                                  Cancel
                                </button>
                            </div>
                            <p className="text-xs text-gray-500 md:col-span-2 lg:col-span-5">
                              If you set an <strong>Initial password</strong>, their login account is created immediately with that password. If left blank, they can sign in with Microsoft 365 or activate on first login using the default staff temporary password.
                            </p>
                        </form>
                    </div>
                )}

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50 text-gray-600 text-sm uppercase tracking-wider border-b">
                                <th className="p-3">Name</th>
                                <th className="p-3">Email</th>
                                <th className="p-3">Role</th>
                                <th className="p-3">Subjects taught</th>
                                <th className="p-3">Homeroom years</th>
                                <th className="p-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {teachers.map(teacher => (
                                <React.Fragment key={teacher.id || teacher.email}>
                                <tr className="border-b hover:bg-gray-50">
                                    <td className="p-3 font-medium text-emerald-900">{teacher.name}</td>
                                    <td className="p-3 text-gray-600">{teacher.email}</td>
                                    <td className="p-3">
                                        <select
                                            value={
                                              teacher.role === 'ADMIN'
                                                ? 'ADMIN'
                                                : teacher.role === 'VIEWER'
                                                  ? 'VIEWER'
                                                  : 'TEACHER'
                                            }
                                            onChange={(e) =>
                                              handleTeacherRoleChange(teacher, e.target.value as UserRole)
                                            }
                                            className="text-sm font-bold border border-gray-200 rounded-lg px-2 py-1.5 bg-white text-emerald-900 focus:ring-2 focus:ring-emerald-500"
                                            aria-label={`Role for ${teacher.name}`}
                                        >
                                            <option value="TEACHER">TEACHER</option>
                                            <option value="ADMIN">ADMIN</option>
                                            <option value="VIEWER">VIEWER</option>
                                        </select>
                                    </td>
                                    <td className="p-3 text-sm text-gray-700 max-w-[12rem]">
                                      {teacher.role === 'VIEWER' ? (
                                        <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
                                          Read-only viewer
                                        </span>
                                      ) : teacher.assignedSubjects?.length ? (
                                        teacher.assignedSubjects.join(', ')
                                      ) : (
                                        <span className="text-gray-400">None</span>
                                      )}
                                    </td>
                                    <td className="p-3 text-sm text-gray-700">
                                      {teacher.role === 'VIEWER' ? (
                                        <span className="text-gray-400">—</span>
                                      ) : teacher.homeroomGrades?.length ? (
                                        teacher.homeroomGrades.join(', ')
                                      ) : (
                                        <span className="text-gray-400">None</span>
                                      )}
                                    </td>
                                    <td className="p-3 text-right">
                                        <div className="flex justify-end gap-1">
                                          {teacher.role !== 'VIEWER' && (
                                            <button
                                              onClick={() => openTeacherAssignments(teacher)}
                                              className="text-emerald-700 hover:bg-emerald-50 p-1 rounded"
                                              title="Edit stamp request routing"
                                            >
                                              <Edit2 size={18} />
                                            </button>
                                          )}
                                          <button 
                                              onClick={() => teacher.id && handleRemoveTeacher(teacher.id)} 
                                              className="text-red-600 hover:bg-red-50 p-1 rounded" 
                                              title="Remove Access"
                                          >
                                              <Trash2 size={18} />
                                          </button>
                                        </div>
                                    </td>
                                </tr>
                                {editingTeacherId === teacher.id && (
                                  <tr className="bg-emerald-50/50 border-b">
                                    <td colSpan={6} className="p-4">
                                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                        <div>
                                          <h4 className="font-bold text-emerald-900 mb-2">Subjects taught</h4>
                                          <p className="text-xs text-gray-600 mb-2">Academic stamp requests for these subjects.</p>
                                          <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                                            {academicSubjectsForRouting.map((subject) => (
                                              <label
                                                key={subject}
                                                className="inline-flex items-center gap-1.5 text-sm bg-white border border-gray-200 rounded-lg px-2 py-1 cursor-pointer"
                                              >
                                                <input
                                                  type="checkbox"
                                                  checked={assignmentDraft.assignedSubjects.includes(subject)}
                                                  onChange={() => toggleDraftSubject(subject)}
                                                />
                                                {subject}
                                              </label>
                                            ))}
                                          </div>
                                        </div>
                                        <div>
                                          <h4 className="font-bold text-emerald-900 mb-2">Homeroom years</h4>
                                          <p className="text-xs text-gray-600 mb-2">Location/event requests for students in these years.</p>
                                          <div className="flex flex-wrap gap-2">
                                            {SCHOOL_GRADES.map((grade) => (
                                              <label
                                                key={grade}
                                                className="inline-flex items-center gap-1.5 text-sm bg-white border border-gray-200 rounded-lg px-2 py-1 cursor-pointer"
                                              >
                                                <input
                                                  type="checkbox"
                                                  checked={assignmentDraft.homeroomGrades.includes(grade)}
                                                  onChange={() => toggleDraftGrade(grade)}
                                                />
                                                {grade}
                                              </label>
                                            ))}
                                          </div>
                                        </div>
                                      </div>
                                      <div className="flex gap-2 mt-4">
                                        <button
                                          type="button"
                                          onClick={() => handleSaveTeacherAssignments(teacher)}
                                          className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-emerald-700"
                                        >
                                          <Save size={16} /> Save routing
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setEditingTeacherId(null)}
                                          className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg font-bold"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                )}
                                </React.Fragment>
                            ))}
                            {teachers.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="p-8 text-center text-gray-500">
                                        No teachers found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
              </div>
            )}

            {activeTab === 'SETTINGS' && (
              <div>
                <h2 className="text-xl font-bold mb-4">System Settings</h2>
                
                <div className="mb-8">
                    <h3 className="font-bold text-gray-700 mb-3">Manage Subjects</h3>
                    <p className="text-sm text-gray-500 mb-4">These subjects appear in the signature forms and passport.</p>
                    
                    <form onSubmit={handleAddSubject} className="flex gap-2 mb-4">
                        <input 
                            type="text" 
                            placeholder="New Subject Name" 
                            className="flex-1 p-2 border rounded"
                            value={newSubject}
                            onChange={e => setNewSubject(e.target.value)}
                        />
                        <button type="submit" className="bg-emerald-600 text-white px-4 py-2 rounded font-bold">Add</button>
                    </form>

                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                        {settings?.subjects.map(subject => (
                            <div key={subject} className="bg-emerald-50 p-3 rounded flex justify-between items-center border border-emerald-100">
                                <span className="font-medium text-emerald-900">{subject}</span>
                                <button 
                                    onClick={() => handleRemoveSubject(subject)}
                                    className="text-red-400 hover:text-red-600"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
              </div>
            )}

            {activeTab === 'MIGRATION' && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-yellow-800">Data Management</h2>
                
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <h3 className="font-bold text-yellow-900 mb-2">Initialize Database</h3>
                    <p className="text-gray-700 mb-4 text-sm">
                        Use this tool to populate the database with the initial hardcoded data from <code>constants.ts</code>.
                        This is useful for first-time setup or restoring missing student lists.
                    </p>
                    <button
                        onClick={handleSeed}
                        className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 font-bold transition-colors"
                    >
                        Seed Database from Constants
                    </button>
                </div>

                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                    <h3 className="font-bold text-emerald-900 mb-2">Merge Duplicate Student Records</h3>
                    <p className="text-gray-700 mb-4 text-sm">
                        Fixes cases where the same student email appears more than once (for example after repeated auto-provisioning on login).
                        Keeps the profile with the most stamps, moves data onto it, and deletes the extras.
                    </p>
                    <button
                        onClick={handleMergeDuplicateStudents}
                        className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-bold transition-colors"
                    >
                        Merge Duplicate Students
                    </button>
                </div>

                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <h3 className="font-bold text-blue-900 mb-2">Fix Legacy Teacher Names</h3>
                    <p className="text-gray-700 mb-4 text-sm">
                        Update all legacy stamps marked as "Current Teacher" to be attributed to <strong>Mr Aaron Shepherd</strong>.
                    </p>
                    <button
                        onClick={handleFixLegacyTeacherName}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold transition-colors"
                    >
                        Run Migration: Current Teacher → Mr Aaron Shepherd
                    </button>
                </div>

                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                    <h3 className="font-bold text-red-900 mb-2">Reset Student Progress</h3>
                    <p className="text-gray-700 mb-4 text-sm">
                        <strong className="text-red-600">WARNING:</strong> This will delete all stamps, signatures, claimed rewards, quiz scores, pending nominations, and all students&apos; private engagement data (daily intentions, Values Lab reflections, goal check-ins). 
                        Student accounts and settings will remain. Use this before starting a new term or testing period.
                    </p>
                    <button
                        onClick={handleResetProgress}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-bold transition-colors flex items-center gap-2"
                    >
                        <Trash2 size={16} /> Reset All Scores & Stamps
                    </button>
                </div>
              </div>
            )}

            {activeTab === 'FEEDBACK' && (
              <div>
                <h2 className="text-xl font-bold mb-2">Feedback & suggestions</h2>
                <p className="text-gray-600 text-sm mb-6">
                  Messages from students and teachers (newest first).
                </p>
                {feedbackSubmissions.length === 0 ? (
                  <p className="text-gray-500 text-center py-12">No submissions yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-gray-50 text-gray-600 uppercase tracking-wider border-b">
                          <th className="p-3 whitespace-nowrap">Date</th>
                          <th className="p-3 whitespace-nowrap">Role</th>
                          <th className="p-3 whitespace-nowrap">Type</th>
                          <th className="p-3">Email</th>
                          <th className="p-3 min-w-[240px]">Message</th>
                        </tr>
                      </thead>
                      <tbody>
                        {feedbackSubmissions.map((row) => (
                          <tr key={row.id} className="border-b hover:bg-gray-50 align-top">
                            <td className="p-3 text-gray-600 whitespace-nowrap">
                              {row.createdAt
                                ? new Date(row.createdAt).toLocaleString()
                                : '—'}
                            </td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-1 rounded text-xs font-bold ${
                                  row.submitterRole === 'STUDENT'
                                    ? 'bg-blue-100 text-blue-800'
                                    : row.submitterRole === 'ADMIN'
                                      ? 'bg-purple-100 text-purple-800'
                                      : row.submitterRole === 'VIEWER'
                                        ? 'bg-teal-100 text-teal-800'
                                        : 'bg-amber-100 text-amber-900'
                                }`}
                              >
                                {row.submitterRole}
                              </span>
                            </td>
                            <td className="p-3 capitalize text-gray-800">{row.kind}</td>
                            <td className="p-3 text-gray-700 break-all">{row.submitterEmail}</td>
                            <td className="p-3 text-gray-800 whitespace-pre-wrap">{row.message}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

          </>
        )}
      </div>
    </div>
  );
};
