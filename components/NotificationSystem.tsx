import { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Confetti from 'react-confetti';
import { X, Award, Star, Gift, CheckCircle } from 'lucide-react';
import {
  subscribeToSignatures,
  subscribeToClaimedRewards,
  calculateStudentAchievements,
  getStudentProfile,
  updateLastLogin,
  subscribeToPlannerItems,
  getCustomRewardsForGrade,
  subscribeToDailyIntentions,
  subscribeToValueReflections,
  subscribeToGoalCheckIns,
  isStaffParticipantGrade,
} from '../services/dataService';
import { computeEngagementStats, mergeTypingEngagement } from '../services/studentEngagement';
import { subscribeToTypingEngagement } from '../services/typingGame';
import type { DailyIntention, ValueReflection, GoalCheckIn, StudentEngagementStats } from '../types';
import { enqueueAchievementEmailNotification } from '../services/emailNotificationService';
import { Signature, PlannerItem, AchievementDefinition } from '../types';
import { ACHIEVEMENTS } from '../constants';

// #region agent log
const agentDebugLog = (payload: {
  location: string;
  message: string;
  hypothesisId: string;
  data?: Record<string, unknown>;
  runId?: string;
}) => {
  fetch('http://127.0.0.1:7734/ingest/93bf1b1a-8bad-4cdd-ba40-041ea4a0ad57', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '791d1a' },
    body: JSON.stringify({
      sessionId: '791d1a',
      timestamp: Date.now(),
      ...payload,
    }),
  }).catch(() => {});
};
// #endregion

// --- Types ---

export type NotificationType = 'STAMP' | 'ACHIEVEMENT' | 'REWARD' | 'INFO';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  icon?: React.ReactNode;
  duration?: number;
  metadata?: {
    subValue?: string;
    note?: string;
    teacher?: string;
    timestamp?: number;
  };
}

interface NotificationContextType {
  addNotification: (notification: Omit<NotificationItem, 'id'>) => void;
}

// --- Context ---

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};

// --- Components ---

const Toast: React.FC<{ item: NotificationItem; onRemove: (id: string) => void }> = ({ item, onRemove }) => {
  useEffect(() => {
    if (item.duration) {
      const timer = setTimeout(() => {
        onRemove(item.id);
      }, item.duration);
      return () => clearTimeout(timer);
    }
  }, [item, onRemove]);

  const getBgColor = () => {
    switch (item.type) {
      case 'ACHIEVEMENT': return 'bg-yellow-500';
      case 'REWARD': return 'bg-purple-600';
      case 'STAMP': return 'bg-emerald-600';
      default: return 'bg-blue-600';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
      layout
      className={`${getBgColor()} text-white p-4 rounded-lg shadow-xl flex items-start gap-3 w-80 md:w-96 relative overflow-hidden`}
    >
      <div className="bg-white/20 p-2 rounded-full mt-1">
        {item.icon || <CheckCircle size={20} />}
      </div>
      <div className="flex-1">
        <h4 className="font-bold text-sm uppercase tracking-wide opacity-90">{item.title}</h4>
        <p className="text-sm font-medium mt-1 leading-snug">{item.message}</p>
        
        {/* Detail View for Metadata */}
        {(item.metadata?.subValue || item.metadata?.note) && (
          <div className="mt-3 bg-black/10 rounded-lg p-2 text-xs space-y-1">
             {item.metadata.subValue && (
                <div className="flex items-center gap-2">
                   <span className="font-bold bg-white/20 px-1.5 py-0.5 rounded text-white">{item.metadata.subValue}</span>
                </div>
             )}
             {item.metadata.note && (
                <div className="mt-1">
                  <span className="text-[10px] uppercase font-bold opacity-75 block mb-0.5">Teacher Comment:</span>
                  <div className="italic opacity-90 border-l-2 border-white/30 pl-2 py-0.5">
                    "{item.metadata.note}"
                  </div>
                </div>
             )}
          </div>
        )}
      </div>
      <button 
        onClick={() => onRemove(item.id)}
        className="text-white/70 hover:text-white transition-colors bg-black/10 hover:bg-black/20 p-1 rounded-full absolute top-2 right-2"
      >
        <X size={14} />
      </button>
    </motion.div>
  );
};

const AchievementModal: React.FC<{ 
  item: NotificationItem; 
  onClose: () => void; 
}> = ({ item, onClose }) => {
  const [windowSize, setWindowSize] = useState({ width: window.innerWidth, height: window.innerHeight });

  useEffect(() => {
    const handleResize = () => setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Confetti */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <Confetti 
          width={windowSize.width} 
          height={windowSize.height} 
          recycle={false} 
          numberOfPieces={500} 
          gravity={0.15}
        />
      </div>

      {/* Modal Content */}
      <motion.div
        initial={{ opacity: 0, scale: 0.5, y: 100 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.5, y: 100 }}
        className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full relative z-10 text-center overflow-hidden"
      >
        {/* Decorative Background Elements */}
        <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-b from-yellow-100 to-transparent -z-10" />
        
        <div className="w-24 h-24 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-6 ring-8 ring-yellow-50 animate-bounce-slow">
           {item.type === 'REWARD' ? (
             <Gift className="w-12 h-12 text-purple-600" />
           ) : (
             <Award className="w-12 h-12 text-yellow-600" />
           )}
        </div>

        <h2 className="text-2xl font-black text-gray-900 mb-2 uppercase tracking-tight">
          {item.title}
        </h2>
        <p className="text-gray-600 mb-8 text-lg">
          {item.message}
        </p>

        <button
          onClick={onClose}
          className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold py-3 px-8 rounded-full shadow-lg transform transition-all hover:scale-105"
        >
          Awesome!
        </button>
      </motion.div>
    </div>,
    document.body
  );
};

// --- Provider & Logic ---

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [modalQueue, setModalQueue] = useState<NotificationItem[]>([]);
  const [currentModal, setCurrentModal] = useState<NotificationItem | null>(null);

  const addNotification = useCallback((item: Omit<NotificationItem, 'id'>) => {
    const id = Math.random().toString(36).substr(2, 9);
    const fullItem = { ...item, id };

    if (item.type === 'ACHIEVEMENT' || item.type === 'REWARD') {
      // #region agent log
      agentDebugLog({
        location: 'NotificationSystem.tsx:addNotification',
        message: 'modal notification queued',
        hypothesisId: 'H5',
        data: {
          type: item.type,
          title: item.title,
          message: item.message,
          uaSafari: /^((?!chrome|android).)*safari/i.test(navigator.userAgent),
        },
      });
      // #endregion
      setModalQueue(prev => [...prev, fullItem]);
    } else {
      setNotifications(prev => [...prev, fullItem]);
    }
  }, []);

  const notificationContextValue = useMemo(
    () => ({ addNotification }),
    [addNotification]
  );

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  // Process Modal Queue
  useEffect(() => {
    if (!currentModal && modalQueue.length > 0) {
      setCurrentModal(modalQueue[0]);
      setModalQueue(prev => prev.slice(1));
    }
  }, [currentModal, modalQueue]);

  return (
    <NotificationContext.Provider value={notificationContextValue}>
      {children}
      
      {/* Toast Container */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-3 pointer-events-none">
        <div className="pointer-events-auto flex flex-col gap-2 items-end">
          <AnimatePresence>
            {notifications.map(n => (
              <Toast key={n.id} item={n} onRemove={removeNotification} />
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {currentModal && (
          <AchievementModal 
            key={currentModal.id} 
            item={currentModal} 
            onClose={() => setCurrentModal(null)} 
          />
        )}
      </AnimatePresence>
    </NotificationContext.Provider>
  );
};

// --- Controller (Logic Bridge) ---

export const NotificationController: React.FC<{ studentId: string | null }> = ({ studentId }) => {
  const { addNotification } = useNotification();
  const [loadingProfile, setLoadingProfile] = useState(true);
  const customRewardsRef = useRef<AchievementDefinition[]>([]);
  
  // Refs to track previous state
  const prevSignaturesRef = useRef<Signature[]>([]);
  const prevClaimedRef = useRef<string[]>([]);
  const prevUnlockedRef = useRef<string[]>([]);
  const prevPlannerItemsRef = useRef<PlannerItem[]>([]);
  const engagementStatsRef = useRef<StudentEngagementStats>({
    intentionCount: 0,
    reflectionCount: 0,
    totalReflectionWords: 0,
    coreValuesReflected: 0,
    goalCheckInCount: 0,
    typingHasScore: false,
    typingBestAdjustedWpm: 0,
    typingBestAccuracy: 0,
    typingStoriesCompleted: 0,
  });
  const intentionsRef = useRef<DailyIntention[]>([]);
  const reflectionsRef = useRef<ValueReflection[]>([]);
  const checkInsRef = useRef<GoalCheckIn[]>([]);
  const typingStatsRef = useRef({
    typingHasScore: false,
    typingBestAdjustedWpm: 0,
    typingBestAccuracy: 0,
    typingStoriesCompleted: 0,
  });
  const lastLoginRef = useRef<number | undefined>(undefined);
  const isStaffParticipantRef = useRef(false);
  const isInitialLoad = useRef(true);
  const hasCheckedWelcomeBack = useRef(false);

  // 1. Fetch Profile to get Last Login + custom rewards for achievement calculation
  useEffect(() => {
    if (!studentId) {
      setLoadingProfile(true);
      isStaffParticipantRef.current = false;
      return;
    }
    
    const loadProfile = async () => {
       setLoadingProfile(true);
       try {
         const profile = await getStudentProfile(studentId);
         lastLoginRef.current = profile?.lastLoginAt;
         isStaffParticipantRef.current = profile?.grade
           ? isStaffParticipantGrade(profile.grade)
           : false;
         if (profile?.grade) {
           const customRewards = await getCustomRewardsForGrade(profile.grade);
           customRewardsRef.current = customRewards.map((cr) => ({
             id: cr.id,
             title: cr.title,
             description: cr.description,
             reward: cr.reward,
             icon: 'Star',
             type: cr.criteria.type,
             difficulty: 'MEDIUM',
             threshold: cr.criteria.threshold,
             target: cr.criteria.value || cr.criteria.subject,
           }));
         } else {
           customRewardsRef.current = [];
         }
       } catch (e) {
         console.error("Failed to load profile", e);
       } finally {
         setLoadingProfile(false);
       }
    };
    loadProfile();
  }, [studentId]);

  const refreshEngagementStats = () => {
    engagementStatsRef.current = mergeTypingEngagement(
      computeEngagementStats(
        intentionsRef.current,
        reflectionsRef.current,
        checkInsRef.current
      ),
      typingStatsRef.current
    );
  };

  // Logic Handler
  const checkAchievements = (sid: string, signatures: Signature[], claimedIds: string[], plannerItems: PlannerItem[]) => {
    const achievements = calculateStudentAchievements(
      signatures,
      claimedIds,
      plannerItems,
      customRewardsRef.current,
      engagementStatsRef.current
    );
    const unlockedIds = achievements.filter(a => a.isUnlocked).map(a => a.id);
    
    if (isInitialLoad.current) {
      prevUnlockedRef.current = unlockedIds;
      return;
    }

    const prevUnlockedSet = new Set(prevUnlockedRef.current);
    const newUnlocked = unlockedIds.filter(id => !prevUnlockedSet.has(id));

    // #region agent log
    agentDebugLog({
      location: 'NotificationSystem.tsx:checkAchievements',
      message: 'achievement diff computed',
      hypothesisId: 'H1',
      data: {
        sid,
        isInitialLoad: isInitialLoad.current,
        prevUnlockedCount: prevUnlockedRef.current.length,
        unlockedCount: unlockedIds.length,
        newUnlocked,
        newUnlockedCount: newUnlocked.length,
        sigCount: signatures.length,
        engagementIntentionCount: engagementStatsRef.current.intentionCount,
      },
    });
    // #endregion

    // HEURISTIC SAFEGUARD: If we are unlocking a huge number of achievements at once (>5) AND it matches the total count,
    // it's likely a bug where prevRef was lost. Suppress it.
    const isSuspiciousUpdate = newUnlocked.length > 5 && newUnlocked.length === unlockedIds.length;

    if (!isSuspiciousUpdate && !isStaffParticipantRef.current) {
        newUnlocked.forEach(achId => {
           const achDef = achievements.find(a => a.id === achId && a.isUnlocked);
           if (achDef) {
             addNotification({
               type: 'ACHIEVEMENT',
               title: 'Achievement Unlocked!',
               message: `You've unlocked: ${achDef.title}`,
               icon: <Award className="w-5 h-5" />,
             });
             void enqueueAchievementEmailNotification({
               studentId: sid,
               achievementId: achDef.id,
               achievementTitle: achDef.title,
             }).catch((err) => console.warn('Achievement email queue failed', err));
           }
        });
    }
    
    prevUnlockedRef.current = unlockedIds;
  };

  // 2. Subscriptions & Logic
  useEffect(() => {
    // #region agent log
    agentDebugLog({
      location: 'NotificationSystem.tsx:subscriptionEffect',
      message: loadingProfile || !studentId ? 'effect skip/reset branch' : 'effect subscribe branch',
      hypothesisId: 'H1',
      data: {
        studentId: studentId ?? null,
        loadingProfile,
        uaSafari: /^((?!chrome|android).)*safari/i.test(navigator.userAgent),
      },
    });
    // #endregion

    if (!studentId || loadingProfile) {
      // Reset refs on logout or loading
      prevSignaturesRef.current = [];
      prevClaimedRef.current = [];
      prevUnlockedRef.current = [];
      prevPlannerItemsRef.current = [];
      intentionsRef.current = [];
      reflectionsRef.current = [];
      checkInsRef.current = [];
      engagementStatsRef.current = {
        intentionCount: 0,
        reflectionCount: 0,
        totalReflectionWords: 0,
        coreValuesReflected: 0,
        goalCheckInCount: 0,
        typingHasScore: false,
        typingBestAdjustedWpm: 0,
        typingBestAccuracy: 0,
        typingStoriesCompleted: 0,
      };
      typingStatsRef.current = {
        typingHasScore: false,
        typingBestAdjustedWpm: 0,
        typingBestAccuracy: 0,
        typingStoriesCompleted: 0,
      };
      isInitialLoad.current = true;
      hasCheckedWelcomeBack.current = false;
      isStaffParticipantRef.current = false;
      return;
    }

    let initialLoadTimeoutId: ReturnType<typeof setTimeout> | undefined;

    // Subscribe to Signatures
    const unsubSig = subscribeToSignatures(studentId, (signatures) => {
      const claimedIds = prevClaimedRef.current;
      const plannerItems = prevPlannerItemsRef.current;
      
      if (isInitialLoad.current) {
        // --- WELCOME BACK LOGIC ---
        if (!hasCheckedWelcomeBack.current) {
          if (lastLoginRef.current) {
             const newSinceLogin = signatures.filter(s => s.timestamp > (lastLoginRef.current || 0));
             if (newSinceLogin.length > 0) {
               addNotification({
                  type: 'INFO',
                  title: 'Welcome Back!',
                  message: `You earned ${newSinceLogin.length} new stamps while you were away! Check your passport.`,
                  icon: <Star className="w-5 h-5" />,
                  duration: 8000
               });
             }
          }
          updateLastLogin(studentId);
          hasCheckedWelcomeBack.current = true;
        }
      } else {
        // Detect New Signatures
        const prevSigIds = new Set(prevSignaturesRef.current.map(s => s.id));
        const newSigs = signatures.filter(s => !prevSigIds.has(s.id));
        
        newSigs.forEach(sig => {
          setTimeout(() => {
             addNotification({
                type: 'STAMP',
                title: 'New Stamp!',
                message: `You earned a stamp for ${sig.value} in ${sig.subject}`,
                icon: <Star className="w-5 h-5" />,
                metadata: {
                  subValue: sig.subValue,
                  note: sig.note,
                  teacher: sig.teacherName,
                  timestamp: sig.timestamp
                }
             });
          }, 500);
        });
      }

      prevSignaturesRef.current = signatures;
      checkAchievements(studentId, signatures, claimedIds, plannerItems);
      
      if (isInitialLoad.current) {
        if (initialLoadTimeoutId !== undefined) {
          clearTimeout(initialLoadTimeoutId);
        }
        initialLoadTimeoutId = setTimeout(() => {
          // #region agent log
          agentDebugLog({
            location: 'NotificationSystem.tsx:isInitialLoadTimeout',
            message: 'isInitialLoad set false',
            hypothesisId: 'H2',
            data: {
              studentId,
              prevUnlockedCount: prevUnlockedRef.current.length,
              stillInitialFlag: isInitialLoad.current,
            },
          });
          // #endregion
          isInitialLoad.current = false;
        }, 1000);
      }
    });

    // Subscribe to Planner Items
    const unsubPlanner = subscribeToPlannerItems(studentId, (items) => {
      const sigs = prevSignaturesRef.current;
      const claimedIds = prevClaimedRef.current;
      
      prevPlannerItemsRef.current = items;
      checkAchievements(studentId, sigs, claimedIds, items);
    });

    // Subscribe to Claimed Rewards
    const unsubClaimed = subscribeToClaimedRewards(studentId, (claimedIds) => {
        if (!isInitialLoad.current) {
            const prevClaimedSet = new Set(prevClaimedRef.current);
            const newClaims = claimedIds.filter(id => !prevClaimedSet.has(id));
            const isLikelyInitialLoadRace = prevClaimedRef.current.length === 0 && newClaims.length > 0;

            if (!isLikelyInitialLoadRace) {
                newClaims.forEach(claimId => {
                   const achDef = ACHIEVEMENTS.find(a => a.id === claimId)
                     || customRewardsRef.current.find(a => a.id === claimId);
                   if (achDef) {
                      addNotification({
                        type: 'REWARD',
                        title: 'Reward Claimed!',
                        message: `You claimed the reward for: ${achDef.title}`,
                        icon: <Gift className="w-5 h-5" />
                      });
                   }
                });
            }
        }
        prevClaimedRef.current = claimedIds;
        checkAchievements(studentId, prevSignaturesRef.current, claimedIds, prevPlannerItemsRef.current);
    });

    const runEngagementAchievementCheck = () => {
      checkAchievements(
        studentId,
        prevSignaturesRef.current,
        prevClaimedRef.current,
        prevPlannerItemsRef.current
      );
    };

    const unsubIntentions = subscribeToDailyIntentions(studentId, (items) => {
      intentionsRef.current = items;
      refreshEngagementStats();
      if (!isInitialLoad.current) {
        runEngagementAchievementCheck();
      }
    });

    const unsubReflections = subscribeToValueReflections(studentId, (items) => {
      reflectionsRef.current = items;
      refreshEngagementStats();
      if (!isInitialLoad.current) {
        runEngagementAchievementCheck();
      }
    });

    const unsubCheckIns = subscribeToGoalCheckIns(studentId, (items) => {
      checkInsRef.current = items;
      refreshEngagementStats();
      if (!isInitialLoad.current) {
        runEngagementAchievementCheck();
      }
    });

    const unsubTyping = subscribeToTypingEngagement(studentId, (snapshot) => {
      typingStatsRef.current = snapshot;
      refreshEngagementStats();
      if (!isInitialLoad.current) {
        runEngagementAchievementCheck();
      }
    });

    return () => {
      // #region agent log
      agentDebugLog({
        location: 'NotificationSystem.tsx:subscriptionEffect:cleanup',
        message: 'subscription effect cleanup',
        hypothesisId: 'H1',
        data: { studentId, clearedInitialLoadTimer: initialLoadTimeoutId !== undefined },
      });
      // #endregion
      if (initialLoadTimeoutId !== undefined) {
        clearTimeout(initialLoadTimeoutId);
      }
      unsubSig();
      unsubPlanner();
      unsubClaimed();
      unsubIntentions();
      unsubReflections();
      unsubCheckIns();
      unsubTyping();
    };
  }, [studentId, loadingProfile, addNotification]);

  return null;
};
