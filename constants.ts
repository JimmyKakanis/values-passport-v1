
import { CoreValue, ValueDefinition, Subject, AchievementDefinition, Student, Teacher } from './types';

// Updated to a local path. Place the logo in /public/school-logo.png
export const SCHOOL_LOGO_URL = '/school-logo.png';

// Domain Locking
export const SCHOOL_EMAIL_DOMAIN = 'sathyasai.nsw.edu.au';

// Default Temporary Passwords for initial login
export const TEACHER_TEMP_PASSWORD = import.meta.env.VITE_TEACHER_TEMP_PASSWORD || 'TeacherValues2026!';
export const STUDENT_TEMP_PASSWORD = import.meta.env.VITE_STUDENT_TEMP_PASSWORD || 'StudentValues2026!';

// Approved Teachers List
export const TEACHERS: Teacher[] = [
  { name: 'Admin User', email: 'teacher1@sathyasai.nsw.edu.au', role: 'TEACHER', assignedGrades: ['Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12'], assignedSubjects: ['Science'], homeroomGrades: ['Year 7'] },
  { name: 'Ms Meredith Barrie', email: 'M.Barrie@sathyasai.nsw.edu.au', role: 'TEACHER', assignedGrades: ['Year 9', 'Year 10'], homeroomGrades: ['Year 9', 'Year 10'] },
  { name: 'Mrs Sarah Biersteker', email: 'S.Biersteker@sathyasai.nsw.edu.au', role: 'ADMIN', assignedGrades: ['Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12'] },
  { name: 'Mrs Annette Caldicott', email: 'a.caldicott@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Mr Flynn Colby', email: 'f.colby@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Mrs Simone Coyne', email: 's.coyne@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Miss Amy Crossingham', email: 'a.crossingham@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Miss Tracey Crossingham', email: 'T.crossingham@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Mr Ray Farthing', email: 'itadmin@sathyasai.nsw.edu.au', role: 'ADMIN', assignedGrades: ['Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12'] },
  { name: 'Mrs Kirsty Forsyth', email: 'schooloffice_d@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Mr Asher Gruft', email: 'A.gruft@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Mrs Rebecca Hall', email: 'r.hall@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Mrs Joanne Hirst', email: 'j.hirst@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Mr Keshava Inglis', email: 'k.inglis@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Ms Jaime John', email: 'j.john@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Mrs Jenna Jones', email: 'j.jones@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Mr Jimmy Kakanis', email: 'j.kakanis@sathyasai.nsw.edu.au', role: 'ADMIN', assignedGrades: ['Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12'] },
  { name: 'Mr Glenn Kaminski', email: 'g.kaminski@sathyasai.nsw.edu.au', role: 'TEACHER', assignedSubjects: ['Math'] },
  { name: 'Mr Gavin Kester', email: 'g.kester@sathyasai.nsw.edu.au', role: 'TEACHER', assignedSubjects: ['English'] },
  { name: 'Ms Rachael Lebeter', email: 'r.lebeter@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Mrs Michelle McLeod', email: 'M.McLeod@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Mr Samuel Menzies', email: 's.menzies@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Ms Michelle Moran', email: 'm.moran@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Ms Edwina Williams', email: 'e.williams@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Mr Clint Wilson', email: 'C.wilson@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Mr Aaron Shepherd', email: 'a.shepherd@sathyasai.nsw.edu.au', role: 'TEACHER' },
  { name: 'Mr Siva Muraliharan', email: 'businessmanager@sathyasai.nsw.edu.au', role: 'TEACHER' }
];

export const CORE_VALUES: Record<CoreValue, ValueDefinition> = {
  [CoreValue.TRUTH]: {
    id: CoreValue.TRUTH,
    color: 'bg-blue-100 text-blue-900 border-blue-200',
    icon: 'ShieldCheck',
    description: 'Love in speech: Speak truthfully, act with integrity.',
    behaviours: [
      'Making Learning a Priority',
      'Responsibility for actions/words',
      'Honest Words',
      'Honest Deeds'
    ],
    subValues: [
      'Concentration', 'Consciousness', 'Creativity', 'Curiosity', 'Discrimination',
      'Equality', 'Honesty', 'Integrity', 'Intuition', 'Natural environment',
      'Reflection', 'Quest for knowledge', 'Reason', 'Self-analysis', 'Self-knowledge',
      'Self-worth', 'Sense control', 'Spirit of inquiry', 'Synthesis',
      'Truthfulness', 'Unity in thought word and deed', 'Unity in diversity'
    ]
  },
  [CoreValue.LOVE]: {
    id: CoreValue.LOVE,
    color: 'bg-pink-100 text-pink-900 border-pink-200',
    icon: 'Heart',
    description: 'Love in action: Respect learning, property, and others.',
    behaviours: [
      'Respect Learning',
      'Respect Property',
      'Value Others',
      'Selfless Service'
    ],
    subValues: [
      'Bliss', 'Caring', 'Compassion', 'Dedication', 'Devotion', 'Empathy',
      'Forgiveness', 'Friendliness', 'Friendship', 'Generosity', 'Helping',
      'Human dignity', 'Inner happiness', 'Joy', 'Kindness', 'Patience',
      'Purity', 'Sacrifice', 'Sharing', 'Sincerity', 'Sympathy', 'Tolerance',
      'Wisdom'
    ]
  },
  [CoreValue.PEACE]: {
    id: CoreValue.PEACE,
    color: 'bg-teal-100 text-teal-900 border-teal-200',
    icon: 'Sun',
    description: 'Love in thought: Polite respect, punctuality, and calm.',
    behaviours: [
      'Polite Respect',
      'Right Place (Right time)',
      'Right Time (Punctuality)',
      'Proper Uniform'
    ],
    subValues: [
      'Attention', 'Calm', 'Concentration', 'Contentment', 'Dignity',
      'Discipline', 'Doing Your Best', 'Endurance', 'Focus', 'Freedom',
      'Happiness', 'Honesty', 'Humility', 'Inner silence', 'Optimism',
      'Reflection', 'Satisfaction', 'Self-acceptance', 'Self-confidence',
      'Self-control', 'Self-discipline', 'Self-respect', 'Understanding',
      'Care for the environment', 'National responsibility'
    ]
  },
  [CoreValue.RIGHT_CONDUCT]: {
    id: CoreValue.RIGHT_CONDUCT,
    color: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    icon: 'Scale',
    description: 'Love in action: Follow instructions and duty.',
    behaviours: [
      'Attend School regularly',
      'Follow Instructions',
      'Follow Seating Plan',
      'Silent Sitting'
    ],
    subValues: [
      'Cleanliness', 'Contentment', 'Courage', 'Dedication', 'Dependability',
      'Discipline', 'Duty', 'Equality', 'Ethics', 'Goal-oriented',
      'Good behaviour', 'Gratitude', 'Healthy living', 'Helpfulness',
      'Initiative', 'Leadership', 'Perseverance', 'Resourcefulness',
      'Respect', 'Responsibility', 'Sacrifice', 'Self-confidence',
      'Self-sufficiency', 'Simplicity', 'Time management', 'Trust'
    ]
  },
  [CoreValue.NON_VIOLENCE]: {
    id: CoreValue.NON_VIOLENCE,
    color: 'bg-orange-100 text-orange-900 border-orange-200',
    icon: 'Hand',
    description: 'Love in understanding: Respect, safety, and compassion.',
    behaviours: [
      'Hands to Yourself',
      'Be an Upstander',
      'Promotion of Safety',
      'Vegetarian foods at school'
    ],
    subValues: [
      'Appreciation of cultures/religions', 'Brotherhood', 'Ceiling on desires',
      'Citizenship', 'Compassion', 'Concern for all life', 'Consideration',
      'Co-operation', 'Forgiveness', 'Global awareness', 'Good manners',
      'Humility', 'Inclusiveness', 'Independence', 'Loyalty',
      'National awareness', 'Recycling', 'Respect for property',
      'Service to other', 'Social justice', 'Sustainable growth',
      'Tolerance', 'Universal love', 'Unwilling to hurt'
    ]
  }
};

/** Academic passport subjects — stamp requests route to teachers with this in assignedSubjects. */
export const ACADEMIC_SUBJECTS: Subject[] = [
  'English',
  'Math',
  'Science',
  'Art',
  'Music',
  'Japanese',
  'History',
  'Geography',
  'Technology',
  'PDHPE',
  'EHV',
  'Electives',
];

/** Locations/events on the passport — routed to homeroom teachers by student grade. */
export const LOCATION_SUBJECTS: Subject[] = [
  'Homeroom',
  'Study Period',
  'Library',
  'Playground',
  'Sport',
  'Excursions',
  'Assembly',
  'Sports Carnivals',
  'Camp',
];

/** Full passport catalog (academic first, then locations). */
export const SUBJECTS: Subject[] = [...ACADEMIC_SUBJECTS, ...LOCATION_SUBJECTS];

/** Ensures every built-in catalog subject is routed as academic or location. */
export function assertBuiltInSubjectCatalog(): void {
  const academicSet = new Set<string>(ACADEMIC_SUBJECTS);
  const locationSet = new Set<string>(LOCATION_SUBJECTS);
  for (const s of SUBJECTS) {
    const isAcademic = academicSet.has(s);
    const isLocation = locationSet.has(s);
    if (!isAcademic && !isLocation) {
      throw new Error(`Subject "${s}" is missing from ACADEMIC_SUBJECTS and LOCATION_SUBJECTS`);
    }
    if (isAcademic && isLocation) {
      throw new Error(`Subject "${s}" is listed as both academic and location`);
    }
  }
  if (SUBJECTS.length !== ACADEMIC_SUBJECTS.length + LOCATION_SUBJECTS.length) {
    throw new Error('SUBJECTS must equal ACADEMIC_SUBJECTS + LOCATION_SUBJECTS');
  }
}

assertBuiltInSubjectCatalog();

export const SCHOOL_GRADES = [
  'Year 7',
  'Year 8',
  'Year 9',
  'Year 10',
  'Year 11',
  'Year 12',
] as const;

// Helper to generate email and avatar
const createStudent = (id: string, name: string, grade: string, manualEmail?: string): Student => {
  const parts = name.split(' ');
  const first = parts[0].toLowerCase();
  const lastInitial = parts[parts.length - 1].charAt(0).toLowerCase();
  const email = manualEmail || `${first}.${lastInitial}@sathyasai.nsw.edu.au`;
  
  return {
    id,
    name,
    email,
    grade,
    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${name.replace(' ', '')}&backgroundColor=b6e3f4`
  };
};

/**
 * Lowercased emails always omitted from leaderboard / year-group views (still in pickers elsewhere).
 * Add your QA accounts here or set `excludeFromLeaderboard` on the Firestore student doc.
 */
export const LEADERBOARD_HIDDEN_STUDENT_EMAILS: readonly string[] = [
  'studenttest1@sathyasai.nsw.edu.au',
];

export const MOCK_STUDENTS: Student[] = [
  // --- TEST STUDENT ---
  createStudent('s-test-1', 'Student Test', 'Year 11', 'studenttest1@sathyasai.nsw.edu.au'),

  // Year 10
  createStudent('s1', 'Jimi Barron', 'Year 11'),
  createStudent('s2', 'Lexie Campbell', 'Year 11'),
  createStudent('s3', 'Radha Doyle', 'Year 11'),
  createStudent('s4', 'Jade Dwyer', 'Year 11'),
  createStudent('s5', 'Alfie Dyason Skelhorn', 'Year 11'),
  createStudent('s6', 'Jesse Harper', 'Year 11'),
  createStudent('s7', 'Nikita Mortimer Dafnis', 'Year 11'),
  createStudent('s8', 'Sonny Murphy', 'Year 11'),
  createStudent('s9', 'Penny O\'Brien', 'Year 11'),
  createStudent('s10', 'Finley Shore', 'Year 11'),
  createStudent('s11', 'Joseph Shore', 'Year 11'),
  createStudent('s12', 'Kai Vuurman', 'Year 11'),
  createStudent('s13', 'Asher Wagner', 'Year 11'),
  createStudent('s14', 'Bodhi Wilson', 'Year 11'),

  // Year 11
  createStudent('s15', 'Cayln Armstrong', 'Year 12'),
  createStudent('s16', 'Indira Arnold Freire', 'Year 12'),
  createStudent('s17', 'Calum Campbell', 'Year 12'),
  createStudent('s18', 'Reyannah De Guzman', 'Year 12'),
  createStudent('s19', 'Leah Ditton', 'Year 12'),
  createStudent('s20', 'Lola Dolan', 'Year 12'),
  createStudent('s21', 'Brooke Dwyer', 'Year 12'),
  createStudent('s22', 'Reuben English', 'Year 12'),
  createStudent('s23', 'Ginger Hobbins', 'Year 12'),
  createStudent('s24', 'Elliot Horvath', 'Year 12'),
  createStudent('s25', 'Odhran Ives', 'Year 12'),
  createStudent('s26', 'Jasper Pike', 'Year 12'),
  createStudent('s27', 'Thomas Spedding', 'Year 12'),
  createStudent('s28', 'Mikayla Stribling', 'Year 12'),
  createStudent('s29', 'Jacamo Symes', 'Year 12'),
  createStudent('s30', 'Charli Townsend Porter', 'Year 12'),

  // Year 12
  createStudent('s31', 'Maya Dan', 'Graduated 2025'),
  createStudent('s32', 'Seisha Doyle', 'Graduated 2025'),
  createStudent('s33', 'Mia Dyason Skelhorn', 'Graduated 2025'),
  createStudent('s34', 'Tyson Evans', 'Graduated 2025'),
  createStudent('s35', 'Jaylan Kershaw', 'Graduated 2025'),
  createStudent('s36', 'Ambrose Maiden', 'Graduated 2025'),
  createStudent('s37', 'Noah McInnes', 'Graduated 2025'),
  createStudent('s38', 'Kwey Moore', 'Graduated 2025'),
  createStudent('s39', 'Cooper Nuttall', 'Graduated 2025'),
  createStudent('s40', 'Ariel Oczak', 'Graduated 2025'),
  createStudent('s41', 'Nathaniel Withy', 'Graduated 2025'),
  createStudent('s42', 'Ami Zdesar', 'Graduated 2025'),

  // Year 7A
  createStudent('s43', 'Karmady de Graaf', 'Year 8'),
  createStudent('s44', 'Julian Farrell', 'Year 8'),
  createStudent('s45', 'Audrey Hilder', 'Year 8'),
  createStudent('s46', 'Delilah Hobbins', 'Year 8'),
  createStudent('s47', 'Dayal Johnson', 'Year 8'),
  createStudent('s48', 'Tanika Kennedy', 'Year 8'),
  createStudent('s49', 'Michelle Kerr', 'Year 8'),
  createStudent('s50', 'Harry Matisons', 'Year 8'),
  createStudent('s51', 'Spencer Mepstead', 'Year 8'),
  createStudent('s52', 'Aimi Perrot', 'Year 8'),
  createStudent('s53', 'Jy Pilon', 'Year 8'),
  createStudent('s54', 'Sol Sarson', 'Year 8'),
  createStudent('s55', 'Henry Scanlon', 'Year 8'),
  createStudent('s56', 'Willow Smith', 'Year 8'),
  createStudent('s57', 'Lenny Solomon', 'Year 8'),
  createStudent('s58', 'Archie Stanbury', 'Year 8'),
  createStudent('s59', 'Iluka Walton', 'Year 8'),
  createStudent('s60', 'Nina White', 'Year 8'),
  createStudent('s61', 'Sabarella Yuono', 'Year 8'),

  // Year 7B
  createStudent('s62', 'Tobi Bartesko', 'Year 8'),
  createStudent('s63', 'Sebastian Boudry', 'Year 8'),
  createStudent('s64', 'Makani Carlyle', 'Year 8'),
  createStudent('s65', 'Flynn Edmunds', 'Year 8'),
  createStudent('s66', 'Indiana Harper', 'Year 8'),
  createStudent('s67', 'Reggie Harrison', 'Year 8'),
  createStudent('s68', 'Hayden Lang', 'Year 8'),
  createStudent('s69', 'Pia Lindskog', 'Year 8'),
  createStudent('s70', 'Kai Lowlett Richards', 'Year 8'),
  createStudent('s71', 'Eli Macfie', 'Year 8'),
  createStudent('s72', 'Isla Morley', 'Year 8'),
  createStudent('s73', 'Rupert Oakman', 'Year 8'),
  createStudent('s74', 'Riley Parker', 'Year 8'),
  createStudent('s75', 'Lila Scapinello', 'Year 8'),
  createStudent('s76', 'Zoe Simiana', 'Year 8'),
  createStudent('s77', 'Ami-Ella Williams', 'Year 8'),
  createStudent('s78', 'Finley Williams', 'Year 8'),

  // Year 8A
  createStudent('s79', 'Ayla Barr', 'Year 9'),
  createStudent('s80', 'Scarlett Binns', 'Year 9'),
  createStudent('s81', 'Archie Butterworth', 'Year 9'),
  createStudent('s82', 'Talis Cortes De Lacy', 'Year 9'),
  createStudent('s83', 'Bella Dickinson', 'Year 9'),
  createStudent('s84', 'Ollie Gilfillan', 'Year 9'),
  createStudent('s85', 'Joli Hall', 'Year 9'),
  createStudent('s86', 'Sage Hansell', 'Year 9'),
  createStudent('s87', 'Marli Harper', 'Year 9'),
  createStudent('s88', 'Jahzarn Johnson', 'Year 9'),
  createStudent('s89', 'Spencer Kelly-Edwards', 'Year 9'),
  createStudent('s90', 'Zuri Noonan', 'Year 9'),
  createStudent('s91', 'Otis Pawson', 'Year 9'),
  createStudent('s92', 'Sari Sarson', 'Year 9'),
  createStudent('s93', 'Rose Trebilco', 'Year 9'),
  createStudent('s94', 'Eva Walshe', 'Year 9'),
  createStudent('s95', 'Kaida Watts', 'Year 9'),
  createStudent('s96', 'Luca Zar Quin Conroy', 'Year 9'),

  // Year 8B
  createStudent('s97', 'Tino Baggio', 'Year 9'),
  createStudent('s98', 'Billy Bevege', 'Year 9'),
  createStudent('s99', 'Chloe Boudry', 'Year 9'),
  createStudent('s100', 'Hayden Bray', 'Year 9'),
  createStudent('s101', 'Cohen Brown', 'Year 9'),
  createStudent('s102', 'Dixie Collins', 'Year 9'),
  createStudent('s103', 'Ether Cullen', 'Year 9'),
  createStudent('s104', 'Karna Atua Dahl', 'Year 9'),
  createStudent('s105', 'Flynn Day', 'Year 9'),
  createStudent('s106', 'Ayla Edwards', 'Year 9'),
  createStudent('s107', 'Herbie Harris', 'Year 9'),
  createStudent('s108', 'Rosie Jones', 'Year 9'),
  createStudent('s109', 'Marley Kershaw', 'Year 9'),
  createStudent('s110', 'Joonatan Mansbridge', 'Year 9'),
  createStudent('s111', 'Charlie McGregor', 'Year 9'),
  createStudent('s112', 'Stella McVicar', 'Year 9'),
  createStudent('s113', 'Mirabai Mitchell', 'Year 9'),
  createStudent('s114', 'Florence Penny', 'Year 9'),
  createStudent('s115', 'Hudson Prince', 'Year 9'),
  createStudent('s116', 'Marlee Stayt', 'Year 9'),
  createStudent('s117', 'Mollie Walsh', 'Year 9'),
  createStudent('s118', 'Ayisha Williams', 'Year 9'),

  // Year 9A
  createStudent('s119', 'Ace Carter', 'Year 10'),
  createStudent('s120', 'Xavier Clow', 'Year 10'),
  createStudent('s121', 'Jaci Ditton', 'Year 10'),
  createStudent('s122', 'Willow Hall', 'Year 10'),
  createStudent('s123', 'Joshua Hudson', 'Year 10'),
  createStudent('s124', 'Fianaid Ives', 'Year 10'),
  createStudent('s125', 'Jasper Pike', 'Year 10'),
  createStudent('s126', 'Lukas Suresh', 'Year 10'),

  // Year 9B
  createStudent('s127', 'Eden Bernard', 'Year 10'),
  createStudent('s128', 'Layla Dart', 'Year 10'),
  createStudent('s129', 'Ollie Davidson', 'Year 10'),
  createStudent('s130', 'Lucian Kearns', 'Year 10'),
  createStudent('s131', 'Izaak Law', 'Year 10'),
  createStudent('s132', 'Anabelle McInnes', 'Year 10'),
  createStudent('s133', 'Ebony Mepstead', 'Year 10'),
  createStudent('s134', 'Dylan O\'Brien', 'Year 10'),
  createStudent('s135', 'Nikolai O\'Brien', 'Year 10'),
  createStudent('s136', 'Stella O\'Hare', 'Year 10'),
  createStudent('s137', 'Thomas Oakman', 'Year 10'),
  createStudent('s138', 'Azaya Plard', 'Year 10'),
  createStudent('s139', 'Madeleine Scanlon', 'Year 10'),
  createStudent('s140', 'Adam Shadbolt', 'Year 10'),
  createStudent('s141', 'Jack Stanbury', 'Year 10'),
  createStudent('s142', 'Taj Watts', 'Year 10'),

  // Year 7
  createStudent('s143', 'Felix Arnold Freire', 'Year 7'),
  createStudent('s144', 'Eliana De Lloyd', 'Year 7'),
  createStudent('s145', 'Sol Fletcher Hair', 'Year 7'),
  createStudent('s146', 'Molly Jones', 'Year 7'),
  createStudent('s147', 'Harrison Widgery', 'Year 7'),
  createStudent('s148', 'Ayla Perkins', 'Year 7'),
  createStudent('s149', 'Reggie Selwood', 'Year 7'),
  createStudent('s150', 'Frankie Townsend', 'Year 7'),
  createStudent('s151', 'Koopa Watts', 'Year 7'),
  createStudent('s152', 'Malaya Zajc', 'Year 7'),
  createStudent('s153', 'Beau Bevege', 'Year 7'),
  createStudent('s154', 'Aroha Dempsey', 'Year 7'),
  createStudent('s155', 'Van Gane', 'Year 7'),
  createStudent('s156', 'Miriam Genish', 'Year 7'),
  createStudent('s157', 'Henry Hudson', 'Year 7'),
  createStudent('s158', 'Chahaya Imran', 'Year 7'),
  createStudent('s159', 'George Kneebone', 'Year 7'),
  createStudent('s160', 'Jack Monaghan', 'Year 7'),
  createStudent('s161', 'Charlie Robinson', 'Year 7'),
  createStudent('s162', 'Lola Townsend', 'Year 7'),
];

// Helper to generate mastery achievements for all subjects
const generateSubjectAchievements = (): AchievementDefinition[] => {
  const achievements: AchievementDefinition[] = [];
  
  SUBJECTS.forEach(subject => {
    // Level 1: Starter
    achievements.push({
      id: `mastery-${subject.toLowerCase().replace(/ /g, '-')}-1`,
      title: `${subject} Starter`,
      description: `Earn 1 Star in ${subject} (1 stamp in all 5 values).`,
      reward: 'Reward: 10 minutes free time in EHV class',
      icon: 'Star',
      type: 'SUBJECT_MASTERY',
      target: subject,
      threshold: 1,
      difficulty: 'MEDIUM'
    });

    // Level 5: Master
    achievements.push({
      id: `mastery-${subject.toLowerCase().replace(/ /g, '-')}-5`,
      title: `${subject} Master`,
      description: `Earn 5 Stars in ${subject} (5 full sets of values).`,
      reward: 'Reward: Subject Master Badge',
      icon: 'Crown',
      type: 'SUBJECT_MASTERY',
      target: subject,
      threshold: 5,
      difficulty: 'IMPOSSIBLE'
    });
  });

  return achievements;
};

// --- ACHIEVEMENTS LIST ---
export const ACHIEVEMENTS: AchievementDefinition[] = [
  // --- BEGINNER ---
  {
    id: 'milestone-10',
    title: 'Bronze Starter',
    description: 'Collect 10 total stamps.',
    reward: 'Reward: 10 minutes free time in EHV class',
    icon: 'Trophy',
    type: 'TOTAL',
    threshold: 10,
    difficulty: 'BEGINNER'
  },
  {
    id: 'first-truth',
    title: 'First Truth',
    description: 'Earn your first stamp in Truth.',
    reward: 'Achievement Unlocked',
    icon: 'ShieldCheck',
    type: 'VALUE',
    target: CoreValue.TRUTH,
    threshold: 1,
    difficulty: 'BEGINNER'
  },
  {
    id: 'first-love',
    title: 'First Love',
    description: 'Earn your first stamp in Love.',
    reward: 'Achievement Unlocked',
    icon: 'Heart',
    type: 'VALUE',
    target: CoreValue.LOVE,
    threshold: 1,
    difficulty: 'BEGINNER'
  },
  {
    id: 'first-peace',
    title: 'First Peace',
    description: 'Earn your first stamp in Peace.',
    reward: 'Achievement Unlocked',
    icon: 'Sun',
    type: 'VALUE',
    target: CoreValue.PEACE,
    threshold: 1,
    difficulty: 'BEGINNER'
  },
  {
    id: 'first-right-conduct',
    title: 'First Right Conduct',
    description: 'Earn your first stamp in Right Conduct.',
    reward: 'Achievement Unlocked',
    icon: 'Scale',
    type: 'VALUE',
    target: CoreValue.RIGHT_CONDUCT,
    threshold: 1,
    difficulty: 'BEGINNER'
  },
  {
    id: 'first-non-violence',
    title: 'First Non-Violence',
    description: 'Earn your first stamp in Non-Violence.',
    reward: 'Achievement Unlocked',
    icon: 'Hand',
    type: 'VALUE',
    target: CoreValue.NON_VIOLENCE,
    threshold: 1,
    difficulty: 'BEGINNER'
  },
  {
    id: 'planner-first',
    title: 'Organiser Apprentice',
    description: 'Add your first item to the planner.',
    reward: 'Achievement Unlocked',
    icon: 'Calendar',
    type: 'CUSTOM',
    difficulty: 'BEGINNER'
  },
  {
    id: 'intention-first',
    title: 'Morning Mindset',
    description: 'Set your first daily intention (private to you).',
    reward: 'Achievement Unlocked',
    icon: 'Sunrise',
    type: 'CUSTOM',
    difficulty: 'BEGINNER'
  },
  {
    id: 'reflection-first',
    title: 'First Reflection',
    description: 'Write your first Values Lab reflection.',
    reward: 'Achievement Unlocked',
    icon: 'BookOpen',
    type: 'CUSTOM',
    difficulty: 'BEGINNER'
  },
  {
    id: 'goal-checkin-first',
    title: 'Goal Check-in',
    description: 'Complete your first fortnightly goal progress note.',
    reward: 'Achievement Unlocked',
    icon: 'Target',
    type: 'CUSTOM',
    difficulty: 'BEGINNER'
  },
  {
    id: 'typing-first',
    title: 'Keys of Character',
    description: 'Complete your first Speed Type practice run.',
    reward: 'Achievement Unlocked',
    icon: 'Keyboard',
    type: 'CUSTOM',
    difficulty: 'BEGINNER'
  },

  // --- EASY ---
  {
    id: 'hat-trick',
    title: 'The Hat Trick',
    description: 'Earn 3 stamps in a single day.',
    reward: 'Achievement Unlocked',
    icon: 'Zap',
    type: 'CUSTOM',
    difficulty: 'EASY'
  },
  {
    id: 'planner-10',
    title: 'Master Planner',
    description: 'Add 10 items to your planner.',
    reward: 'Achievement Unlocked',
    icon: 'ListChecks',
    type: 'CUSTOM',
    difficulty: 'EASY'
  },
  {
    id: 'planner-complete-5',
    title: 'Goal Getter',
    description: 'Complete 5 tasks or assignments in your planner.',
    reward: 'Achievement Unlocked',
    icon: 'CheckCircle2',
    type: 'CUSTOM',
    difficulty: 'EASY'
  },
  {
    id: 'intention-5',
    title: 'Five Intentions',
    description: 'Set daily intentions on 5 different days.',
    reward: 'Achievement Unlocked',
    icon: 'Sunrise',
    type: 'CUSTOM',
    difficulty: 'EASY'
  },
  {
    id: 'intention-10',
    title: 'Ten Intentions',
    description: 'Set daily intentions on 10 different days.',
    reward: 'Achievement Unlocked',
    icon: 'Sunrise',
    type: 'CUSTOM',
    difficulty: 'EASY'
  },
  {
    id: 'reflection-5',
    title: 'Reflective Spirit',
    description: 'Write 5 Values Lab reflections.',
    reward: 'Achievement Unlocked',
    icon: 'BookOpen',
    type: 'CUSTOM',
    difficulty: 'EASY'
  },
  {
    id: 'reflection-words-250',
    title: 'Thoughtful Writer',
    description: 'Write 250 words across your Values Lab reflections.',
    reward: 'Achievement Unlocked',
    icon: 'PenLine',
    type: 'CUSTOM',
    difficulty: 'EASY'
  },
  {
    id: 'goal-checkin-5',
    title: 'Steady Progress',
    description: 'Complete 5 fortnightly goal check-ins.',
    reward: 'Achievement Unlocked',
    icon: 'Target',
    type: 'CUSTOM',
    difficulty: 'EASY'
  },
  {
    id: 'typing-wpm-20',
    title: 'Steady Fingers',
    description: 'Reach 20 adjusted WPM in Speed Type this fortnight.',
    reward: 'Achievement Unlocked',
    icon: 'Keyboard',
    type: 'CUSTOM',
    difficulty: 'EASY'
  },
  {
    id: 'typing-accuracy-95',
    title: 'Careful Typist',
    description: 'Finish a Speed Type run with 95% accuracy or higher.',
    reward: 'Achievement Unlocked',
    icon: 'Keyboard',
    type: 'CUSTOM',
    difficulty: 'EASY'
  },
  {
    id: 'the-optimist',
    title: 'The Optimist',
    description: 'Recognized for "Optimism" 3 times.',
    reward: 'Achievement Unlocked',
    icon: 'Smile',
    type: 'CUSTOM',
    difficulty: 'EASY'
  },
  {
    id: 'true-friend',
    title: 'True Friend',
    description: 'Recognized for "Friendship" 3 times.',
    reward: 'Achievement Unlocked',
    icon: 'UserPlus',
    type: 'CUSTOM',
    difficulty: 'EASY'
  },
  {
    id: 'truth-collector',
    title: 'Truth Collector',
    description: 'Earn 3 stamps in Truth.',
    reward: 'Achievement Unlocked',
    icon: 'ShieldCheck',
    type: 'VALUE',
    target: CoreValue.TRUTH,
    threshold: 3,
    difficulty: 'EASY'
  },
  {
    id: 'love-collector',
    title: 'Love Collector',
    description: 'Earn 3 stamps in Love.',
    reward: 'Achievement Unlocked',
    icon: 'Heart',
    type: 'VALUE',
    target: CoreValue.LOVE,
    threshold: 3,
    difficulty: 'EASY'
  },
  {
    id: 'peace-collector',
    title: 'Peace Collector',
    description: 'Earn 3 stamps in Peace.',
    reward: 'Achievement Unlocked',
    icon: 'Sun',
    type: 'VALUE',
    target: CoreValue.PEACE,
    threshold: 3,
    difficulty: 'EASY'
  },
  {
    id: 'right-conduct-collector',
    title: 'Right Conduct Collector',
    description: 'Earn 3 stamps in Right Conduct.',
    reward: 'Achievement Unlocked',
    icon: 'Scale',
    type: 'VALUE',
    target: CoreValue.RIGHT_CONDUCT,
    threshold: 3,
    difficulty: 'EASY'
  },
  {
    id: 'non-violence-collector',
    title: 'Non-Violence Collector',
    description: 'Earn 3 stamps in Non-Violence.',
    reward: 'Achievement Unlocked',
    icon: 'Hand',
    type: 'VALUE',
    target: CoreValue.NON_VIOLENCE,
    threshold: 3,
    difficulty: 'EASY'
  },
  {
    id: 'subject-explorer',
    title: 'Subject Explorer',
    description: 'Earn stamps in 3 different subjects.',
    reward: 'Achievement Unlocked',
    icon: 'Globe',
    type: 'CUSTOM',
    difficulty: 'EASY'
  },
  {
    id: 'value-explorer',
    title: 'Value Explorer',
    description: 'Earn stamps in 3 different values.',
    reward: 'Achievement Unlocked',
    icon: 'Shapes',
    type: 'CUSTOM',
    difficulty: 'EASY'
  },
  
  // --- MEDIUM ---
  {
    id: 'milestone-25',
    title: 'Silver Collector',
    description: 'Collect 25 total stamps.',
    reward: 'Achievement Unlocked',
    icon: 'Medal',
    type: 'TOTAL',
    threshold: 25,
    difficulty: 'MEDIUM'
  },
  {
    id: 'seva-star',
    title: 'Hand of Help',
    description: 'Earn 5 Love stamps in Playground or Excursions.',
    reward: 'Achievement Unlocked',
    icon: 'HandHeart',
    type: 'CUSTOM',
    difficulty: 'MEDIUM'
  },
  {
    id: 'tech-virtue',
    title: 'Tech Virtue',
    description: 'Earn 3 Right Conduct stamps in Technology.',
    reward: 'Achievement Unlocked',
    icon: 'Laptop',
    type: 'CUSTOM',
    difficulty: 'MEDIUM'
  },
  {
    id: 'creative-spirit',
    title: 'Creative Spirit',
    description: 'Earn 3 stamps in Art or Music.',
    reward: 'Achievement Unlocked',
    icon: 'Palette',
    type: 'CUSTOM',
    difficulty: 'MEDIUM'
  },
  {
    id: 'intention-25',
    title: 'Intentional Living',
    description: 'Set daily intentions on 25 different days.',
    reward: 'Achievement Unlocked',
    icon: 'Sunrise',
    type: 'CUSTOM',
    difficulty: 'MEDIUM'
  },
  {
    id: 'intention-50',
    title: 'Daily Practice',
    description: 'Set daily intentions on 50 different days.',
    reward: 'Achievement Unlocked',
    icon: 'Sunrise',
    type: 'CUSTOM',
    difficulty: 'MEDIUM'
  },
  {
    id: 'reflection-10',
    title: 'Deep Thinker',
    description: 'Write 10 Values Lab reflections.',
    reward: 'Achievement Unlocked',
    icon: 'BookOpen',
    type: 'CUSTOM',
    difficulty: 'MEDIUM'
  },
  {
    id: 'reflection-25',
    title: 'Values Journal',
    description: 'Write 25 Values Lab reflections.',
    reward: 'Achievement Unlocked',
    icon: 'BookOpen',
    type: 'CUSTOM',
    difficulty: 'MEDIUM'
  },
  {
    id: 'reflection-words-1000',
    title: 'Master Reflecter',
    description: 'Write 1,000 words across your Values Lab reflections.',
    reward: 'Achievement Unlocked',
    icon: 'PenLine',
    type: 'CUSTOM',
    difficulty: 'MEDIUM'
  },
  {
    id: 'reflection-five-values',
    title: 'Whole Human',
    description: 'Reflect on all five core values in the Values Lab.',
    reward: 'Achievement Unlocked',
    icon: 'Shapes',
    type: 'CUSTOM',
    difficulty: 'MEDIUM'
  },
  {
    id: 'goal-checkin-10',
    title: 'Goal Steward',
    description: 'Complete 10 fortnightly goal check-ins.',
    reward: 'Achievement Unlocked',
    icon: 'Target',
    type: 'CUSTOM',
    difficulty: 'MEDIUM'
  },
  {
    id: 'typing-wpm-35',
    title: 'Quick on the Keys',
    description: 'Reach 35 adjusted WPM in Speed Type this fortnight.',
    reward: 'Achievement Unlocked',
    icon: 'Keyboard',
    type: 'CUSTOM',
    difficulty: 'MEDIUM'
  },
  {
    id: 'typing-perfect',
    title: 'Flawless Run',
    description: 'Finish a Speed Type run with 100% accuracy.',
    reward: 'Achievement Unlocked',
    icon: 'Keyboard',
    type: 'CUSTOM',
    difficulty: 'MEDIUM'
  },
  {
    id: 'guardian-of-nature',
    title: 'Guardian of Nature',
    description: 'Recognized for caring for the Environment 3 times.',
    reward: 'Achievement Unlocked',
    icon: 'Mountain',
    type: 'CUSTOM',
    difficulty: 'MEDIUM'
  },
  
  // Inject generated Subject Starter achievements here (MEDIUM difficulty)
  ...generateSubjectAchievements().filter(a => a.difficulty === 'MEDIUM'),

  // --- CHALLENGING ---
  {
    id: 'milestone-50',
    title: 'Gold Master',
    description: 'Collect 50 total stamps.',
    reward: 'Achievement Unlocked',
    icon: 'Gift',
    type: 'TOTAL',
    threshold: 50,
    difficulty: 'CHALLENGING'
  },
  {
    id: 'head-heart-hand',
    title: 'Head, Heart, Hand',
    description: 'Earn 1 stamp in Academic, 1 in Creative, and 1 in Active subjects.',
    reward: 'Achievement Unlocked',
    icon: 'Shapes',
    type: 'CUSTOM',
    difficulty: 'CHALLENGING'
  },
  {
    id: 'typing-wpm-50',
    title: 'Speed of Truth',
    description: 'Reach 50 adjusted WPM in Speed Type this fortnight.',
    reward: 'Achievement Unlocked',
    icon: 'Keyboard',
    type: 'CUSTOM',
    difficulty: 'CHALLENGING'
  },
  {
    id: 'typing-stories-3',
    title: 'Fortnight Reader',
    description: 'Complete all three Speed Type stories in one fortnight.',
    reward: 'Achievement Unlocked',
    icon: 'Keyboard',
    type: 'CUSTOM',
    difficulty: 'CHALLENGING'
  },
  {
    id: 'future-leader',
    title: 'Future Leader',
    description: 'Recognized for "Leadership" 3 times.',
    reward: 'Achievement Unlocked',
    icon: 'Flag',
    type: 'CUSTOM',
    difficulty: 'CHALLENGING'
  },
  {
    id: 'mindful-master',
    title: 'Mindful Master',
    description: 'Recognized for Inner Silence or Concentration 3 times.',
    reward: 'Achievement Unlocked',
    icon: 'Sparkles',
    type: 'CUSTOM',
    difficulty: 'CHALLENGING'
  },
  {
    id: 'truth-seeker',
    title: 'Truth Seeker',
    description: 'Collect 5 stamps in Truth.',
    reward: 'Achievement Unlocked',
    icon: 'ShieldCheck',
    type: 'VALUE',
    target: CoreValue.TRUTH,
    threshold: 5,
    difficulty: 'CHALLENGING'
  },
  {
    id: 'love-ambassador',
    title: 'Love Ambassador',
    description: 'Collect 5 stamps in Love.',
    reward: 'Achievement Unlocked',
    icon: 'Heart',
    type: 'VALUE',
    target: CoreValue.LOVE,
    threshold: 5,
    difficulty: 'CHALLENGING'
  },
  
  // --- VALUE MASTERS (CHALLENGING) ---
  {
    id: 'master-truth',
    title: 'Truth Master',
    description: 'Collect 20 Truth stamps across at least 6 subjects/settings.',
    reward: 'Reward: Truth Badge',
    icon: 'ShieldCheck',
    type: 'CUSTOM',
    difficulty: 'CHALLENGING'
  },
  {
    id: 'master-love',
    title: 'Love Master',
    description: 'Collect 20 Love stamps across at least 6 subjects/settings.',
    reward: 'Reward: Love Badge',
    icon: 'Heart',
    type: 'CUSTOM',
    difficulty: 'CHALLENGING'
  },
  {
    id: 'master-peace',
    title: 'Peace Master',
    description: 'Collect 20 Peace stamps across at least 6 subjects/settings.',
    reward: 'Reward: Peace Badge',
    icon: 'Sun',
    type: 'CUSTOM',
    difficulty: 'CHALLENGING'
  },
  {
    id: 'master-right-conduct',
    title: 'Right Conduct Master',
    description: 'Collect 20 Right Conduct stamps across at least 6 subjects/settings.',
    reward: 'Reward: Right Conduct Badge',
    icon: 'Scale',
    type: 'CUSTOM',
    difficulty: 'CHALLENGING'
  },
  {
    id: 'master-non-violence',
    title: 'Non-Violence Master',
    description: 'Collect 20 Non-Violence stamps across at least 6 subjects/settings.',
    reward: 'Reward: Non-Violence Badge',
    icon: 'Hand',
    type: 'CUSTOM',
    difficulty: 'CHALLENGING'
  },

  // --- SUB-VALUE COLLECTORS (IMPOSSIBLE) ---
  {
    id: 'subvalues-truth',
    title: 'Truth Sub-Values Champion',
    description: 'Earn a Truth stamp tagged with every Truth sub-value (e.g. Curiosity, Honesty, Integrity).',
    reward: 'Reward: Truth Spectrum Badge',
    icon: 'ShieldCheck',
    type: 'CUSTOM',
    difficulty: 'IMPOSSIBLE'
  },
  {
    id: 'subvalues-love',
    title: 'Love Sub-Values Champion',
    description: 'Earn a Love stamp tagged with every Love sub-value (e.g. Compassion, Kindness, Friendship).',
    reward: 'Reward: Love Spectrum Badge',
    icon: 'Heart',
    type: 'CUSTOM',
    difficulty: 'IMPOSSIBLE'
  },
  {
    id: 'subvalues-peace',
    title: 'Peace Sub-Values Champion',
    description: 'Earn a Peace stamp tagged with every Peace sub-value (e.g. Calm, Focus, Humility).',
    reward: 'Reward: Peace Spectrum Badge',
    icon: 'Sun',
    type: 'CUSTOM',
    difficulty: 'IMPOSSIBLE'
  },
  {
    id: 'subvalues-right-conduct',
    title: 'Right Conduct Sub-Values Champion',
    description: 'Earn a Right Conduct stamp tagged with every Right Conduct sub-value (e.g. Courage, Respect, Responsibility).',
    reward: 'Reward: Right Conduct Spectrum Badge',
    icon: 'Scale',
    type: 'CUSTOM',
    difficulty: 'IMPOSSIBLE'
  },
  {
    id: 'subvalues-non-violence',
    title: 'Non-Violence Sub-Values Champion',
    description: 'Earn a Non-Violence stamp tagged with every Non-Violence sub-value.',
    reward: 'Reward: Non-Violence Spectrum Badge',
    icon: 'Hand',
    type: 'CUSTOM',
    difficulty: 'IMPOSSIBLE'
  },

  // --- IMPOSSIBLE ---
  // Inject generated Subject Master achievements here (IMPOSSIBLE difficulty)
  ...generateSubjectAchievements().filter(a => a.difficulty === 'IMPOSSIBLE'),

  // --- ABSOLUTE LEGEND ---
  {
    id: 'milestone-100',
    title: 'Values Legend',
    description: 'Collect 100 total stamps.',
    reward: 'Achievement Unlocked',
    icon: 'Crown',
    type: 'TOTAL',
    threshold: 100,
    difficulty: 'LEGEND'
  },
  {
    id: 'full-passport',
    title: 'Passport Completed',
    description: 'Complete the entire Values Passport grid.',
    reward: 'Achievement Unlocked',
    icon: 'Trophy',
    type: 'FULL_PASSPORT',
    difficulty: 'LEGEND'
  }
];
