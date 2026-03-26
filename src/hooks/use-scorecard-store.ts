
"use client";

import { create } from 'zustand';
import type { Nonprofit, Scores, Judge, ScoringCategory, ScorecardEntry, Settings, AppUser } from '@/types';
import { SCORING_CATEGORIES } from '@/lib/constants';
import { useEffect, useMemo } from 'react';
import { doc, getDoc, setDoc, getDocs, collection, query, where, onSnapshot, updateDoc, writeBatch, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import isEqual from 'lodash.isequal';
import { useSettingsStore } from './use-settings-store';


const DEFAULT_SCORES: Scores = Object.fromEntries(SCORING_CATEGORIES.map(c => [c.id, 0])) as Scores;
const DEFAULT_SCORECARD_ENTRY: ScorecardEntry = { scores: DEFAULT_SCORES, notes: '' };

export interface ScorecardDocument {
  scores: Record<string, ScorecardEntry>;
  isSubmitted: boolean;
}

interface AllJudgesScores {
    judge: AppUser;
    scorecard: ScorecardDocument | null;
}
interface ScorecardState {
  scorecard: Record<string, ScorecardEntry>;
  dbScorecard: Record<string, ScorecardEntry>;
  isSubmitted: boolean;
  isLoaded: boolean;
  
  ensureScorecardExists: (judgeId: string) => Promise<void>;
  loadInitialData: (judgeId: string | null) => () => void; // Returns unsubscribe function
  initializeNonprofits: (nonprofits: Omit<Nonprofit, 'scorecardEntry'>[]) => void;
  updateScore: (nonprofitId: string, category: ScoringCategory, score: number) => void;
  updateNotes: (nonprofitId: string, notes: string) => void;
  saveData: (judgeId: string) => Promise<void>;
  finalizeScores: (judgeId: string) => Promise<void>;
  isDirty: (nonprofitId: string) => boolean;
  
  removeNonprofit: (id: string) => Promise<void>;

  allJudgesScores: AllJudgesScores[] | null;
  loadAllJudgesAndScores: () => Promise<void>;
  toggleSubmitted: (judgeId: string, newStatus: boolean) => Promise<void>;
  deleteScorecard: (judgeId: string) => Promise<void>;
  resetAllScores: () => Promise<void>;
}

export const useStore = create<ScorecardState>((set, get) => ({
    scorecard: {},
    dbScorecard: {},
    isSubmitted: false,
    isLoaded: false,
    allJudgesScores: null,

    isDirty: (nonprofitId: string) => {
      const state = get();
      const currentEntry = state.scorecard[nonprofitId] || DEFAULT_SCORECARD_ENTRY;
      const dbEntry = state.dbScorecard[nonprofitId] || DEFAULT_SCORECARD_ENTRY;
      return !isEqual(currentEntry, dbEntry);
    },

    ensureScorecardExists: async (judgeId) => {
        if (!judgeId) return;
        const scorecardRef = doc(db, 'scorecards', judgeId);
        const scorecardSnap = await getDoc(scorecardRef);
        if (!scorecardSnap.exists()) {
            await setDoc(scorecardRef, { scores: {}, isSubmitted: false });
        }
    },

    initializeNonprofits: (nonprofits) => {
        const scorecard = get().scorecard;
        const newScorecard = { ...scorecard };
        nonprofits.forEach(np => {
            if (!newScorecard[np.id]) {
                newScorecard[np.id] = DEFAULT_SCORECARD_ENTRY;
            }
        });
        set({
            scorecard: newScorecard,
            dbScorecard: newScorecard, // Initialize db state as well
            isLoaded: true // Mark as loaded once nonprofits are processed
        });
    },

    loadInitialData: (judgeId) => {
        if (!judgeId) {
            set({ isLoaded: true, isSubmitted: false, scorecard: {}, dbScorecard: {} });
            return () => {}; // Return a no-op unsubscribe function
        }
        
        set({ isLoaded: false });

        const docRef = doc(db, 'scorecards', judgeId);
        const scorecardUnsubscribe = onSnapshot(docRef, (docSnap) => {
             let scores: Record<string, ScorecardEntry>;
             let isSubmitted = false;

             if (docSnap.exists()) {
                 const data = docSnap.data() as ScorecardDocument;
                 scores = data.scores || {};
                 isSubmitted = data.isSubmitted || false;
             } else {
                 scores = {};
                 setDoc(docRef, { scores: {}, isSubmitted: false });
             }
             
             // Get current nonprofits from the settings store to ensure we have all of them
             const nonprofits = useSettingsStore.getState().nonprofits;
             const fullScores = { ...scores };
             nonprofits.forEach(np => {
                 if (!fullScores[np.id]) {
                     fullScores[np.id] = DEFAULT_SCORECARD_ENTRY;
                 }
             });
             
             set({
                 scorecard: fullScores,
                 dbScorecard: fullScores,
                 isSubmitted: isSubmitted,
                 isLoaded: true,
             });
         }, (error) => {
             console.error("Error listening to scorecard:", error);
             set({ isLoaded: true });
         });

        return () => {
            scorecardUnsubscribe();
        };
    },
    
    updateScore: (nonprofitId, category, score) => {
      set(state => {
        const currentEntry = state.scorecard[nonprofitId] || { ...DEFAULT_SCORECARD_ENTRY };
        const newScores = { ...currentEntry.scores, [category]: score };
        return {
          scorecard: {
            ...state.scorecard,
            [nonprofitId]: { ...currentEntry, scores: newScores },
          },
        };
      });
    },

    updateNotes: (nonprofitId, notes) => {
        set(state => {
          const currentEntry = state.scorecard[nonprofitId] || { ...DEFAULT_SCORECARD_ENTRY };
          return {
            scorecard: {
              ...state.scorecard,
              [nonprofitId]: { ...currentEntry, notes },
            },
          };
        });
    },
    
    saveData: async (judgeId) => {
        if (!judgeId) return;
        
        const currentScorecard = get().scorecard;
        const docRef = doc(db, 'scorecards', judgeId);

        try {
            await setDoc(docRef, { scores: currentScorecard }, { merge: true });
            set({ dbScorecard: currentScorecard }); // Sync db state after save
        } catch (error) {
            console.error("Error saving data: ", error);
            throw error;
        }
    },

    finalizeScores: async (judgeId) => {
        if (!judgeId) return;
        await get().saveData(judgeId);
        
        const docRef = doc(db, 'scorecards', judgeId);
         try {
            await updateDoc(docRef, { isSubmitted: true });
        } catch (error) {
            console.error("Error finalizing scores: ", error);
            throw error;
        }
    },
    
    loadAllJudgesAndScores: async () => {
        set({ allJudgesScores: null }); // Reset before loading
        try {
            const judgesQuery = query(collection(db, "users"), where("role", "in", ["judge", "judge"]));
            const judgesSnapshot = await getDocs(judgesQuery);
            const judges = judgesSnapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as AppUser));

            const judgesScores: AllJudgesScores[] = await Promise.all(
                judges.map(async (judge) => {
                    const scorecardRef = doc(db, 'scorecards', judge.uid);
                    const scorecardSnap = await getDoc(scorecardRef);
                    return {
                        judge,
                        scorecard: scorecardSnap.exists() ? (scorecardSnap.data() as ScorecardDocument) : null,
                    };
                })
            );
            set({ allJudgesScores: judgesScores });
        } catch (error) {
            console.error("Error loading all judges and scores: ", error)
        }
    },

    removeNonprofit: async (id) => {
        // This is handled in useSettingsStore now
        const { removeNonprofit } = useSettingsStore.getState();
        await removeNonprofit(id);
    },

    toggleSubmitted: async (judgeId, newStatus) => {
         const docRef = doc(db, 'scorecards', judgeId);
         await updateDoc(docRef, { isSubmitted: newStatus });
         await get().loadAllJudgesAndScores();
    },

    deleteScorecard: async (judgeId: string) => {
        const docRef = doc(db, 'scorecards', judgeId);
        await deleteDoc(docRef);
        await get().loadAllJudgesAndScores();
    },

    resetAllScores: async () => {
        const scorecardsQuery = query(collection(db, "scorecards"));
        const scorecardsSnapshot = await getDocs(scorecardsQuery);

        if (scorecardsSnapshot.empty) {
            return;
        }

        const batch = writeBatch(db);
        scorecardsSnapshot.forEach(docSnap => {
            batch.update(docSnap.ref, { scores: {}, isSubmitted: false });
        });
        
        await batch.commit();
        await get().loadAllJudgesAndScores();
    },
}));

// This hook is a selector that combines data from the settings and scorecard stores
export function useScorecardStore() {
    const { nonprofits: allNonprofits, settings, removeNonprofit } = useSettingsStore();
    const store = useStore();

    const sortedNonprofits = useMemo(() => {
        let sorted = [...allNonprofits];
        if (settings.order === 'alpha' || !settings.manualOrder || settings.manualOrder.length === 0) {
            sorted.sort((a,b) => a.name.localeCompare(b.name));
        } else {
            const orderMap = new Map(settings.manualOrder.map((id, index) => [id, index]));
            sorted.sort((a, b) => {
                const indexA = orderMap.get(a.id) ?? Infinity;
                const indexB = orderMap.get(b.id) ?? Infinity;
                return indexA - indexB;
            });
        }
        return sorted;
    }, [allNonprofits, settings]);
  
  const nonprofitsWithScores = useMemo(() => {
    return sortedNonprofits.map(np => ({
        ...np,
        scorecardEntry: store.scorecard[np.id] || DEFAULT_SCORECARD_ENTRY,
    }));
  }, [sortedNonprofits, store.scorecard]);

  return {
    ...store,
    nonprofits: nonprofitsWithScores,
    removeNonprofit, // pass through from settings store
  };
}

export function useJudgesStore() {
    const { allJudgesScores, loadAllJudgesAndScores, toggleSubmitted, deleteScorecard, resetAllScores } = useStore();
    
    return {
        allJudgesScores,
        loadAllJudgesAndScores,
        toggleSubmitted,
        deleteScorecard,
        resetAllScores,
    };
}

export function useResults() {
    const { nonprofits } = useSettingsStore();
    const { allJudgesScores } = useJudgesStore();
    
    if (!allJudgesScores || nonprofits.length === 0) {
        return { results: [], submittedJudgesCount: 0 };
    }

    const submittedScores = allJudgesScores.filter(j => j.scorecard?.isSubmitted);
    const submittedJudgesCount = submittedScores.length;

    const results = nonprofits.map(np => {
        let totalScore = 0;
        let judgeCountForNp = 0;

        submittedScores.forEach(j => {
            const entry = j.scorecard?.scores?.[np.id];
            if (entry?.scores) {
                 const individualTotal = Object.values(entry.scores).reduce((sum, s) => sum + s, 0);
                 if (individualTotal > 0) {
                    totalScore += individualTotal;
                    judgeCountForNp++;
                 }
            }
        });

        const averageScore = judgeCountForNp > 0 ? totalScore / judgeCountForNp : 0;
        const penaltyPoints = np.penaltyPoints || 0;
        const adjustedScore = averageScore - penaltyPoints;
        
        return {
            id: np.id,
            name: np.name,
            description: np.description,
            logoUrl: np.logoUrl,
            totalScore: totalScore,
            averageScore: averageScore,
            penaltyPoints: penaltyPoints,
            adjustedScore: adjustedScore,
            presentationTime: np.presentationTime
        }
    }).sort((a,b) => b.adjustedScore - a.adjustedScore);

    return { results, submittedJudgesCount };
}

    
