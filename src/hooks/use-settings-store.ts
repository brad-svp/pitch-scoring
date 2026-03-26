

"use client";

import { create } from 'zustand';
import { onSnapshot, collection, doc, setDoc, writeBatch, updateDoc, deleteDoc, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Settings, Nonprofit } from '@/types';

interface SettingsState {
    nonprofits: Omit<Nonprofit, 'scorecardEntry'>[];
    settings: Settings;
    nonprofitsLoaded: boolean;
    settingsLoaded: boolean;
    loadInitialNonprofits: () => () => void; // Returns unsubscribe function
    setOrderPreference: (order: 'alpha' | 'manual') => Promise<void>;
    moveNonprofitUp: (nonprofitId: string) => Promise<void>;
    moveNonprofitDown: (nonprofitId: string) => Promise<void>;
    setFeedbackAccessWindow: (startDate?: Date, endDate?: Date) => Promise<void>;
    setHideScoresPreference: (hideScores: boolean) => Promise<void>;
    addNonprofit: (id: string, data: { name: string, description: string, logoUrl?: string | null }) => Promise<void>;
    updateNonprofit: (id: string, data: Partial<{ name: string; description: string; logoUrl?: string | null; presentationTime?: number; penaltyPoints?: number; }>) => Promise<void>;
    removeNonprofit: (id: string) => Promise<void>;
}

const INITIAL_NONPROFITS_DATA: Omit<Nonprofit, 'scorecardEntry' | 'logoUrl'>[] = [
    { id: 'np-1', name: 'ABLED', description: 'Empowering adults with disabilities to live, work, and thrive with confidence, purpose, and independence.' },
    { id: 'np-2', name: 'Alchemist CDC', description: 'Connecting communities to land, food, and opportunity - towards a vision where all neighborhoods are vibrant, healthy, equitable, and diverse.' },
    { id: 'np-3', name: 'California CareForce', description: 'Delivering free, compassionate healthcare to underserved Californians through dedicated volunteer professionals.' },
    { id: 'np-4', name: 'Catalyst Community', description: 'Strengthening families with responsive, inclusive services that help every child grow, learn, and succeed.' },
    { id: 'np-5', name: "Children's Law Center of California", description: 'Defending children impacted by abuse with legal advocacy that secures safety, stability, and opportunity.' },
    { id: 'np-6', name: "Children's Receiving Home of Sacramento", description: 'Providing safety, healing, and hope for children recovering from trauma, abuse, or neglect.' },
    { id: 'np-7', name: 'Connect 2 Change', description: 'Rescuing survivors of sex trafficking with safe shelter, essential resources, and a pathway to independence.' },
    { id: 'np-8', name: 'First Step Communities', description: 'Offering dignity, safety, and support to help people take their first steps out of homelessness.' },
    { id: 'np-9', name: 'Fitrah', description: 'Equipping vulnerable youth with paid jobs, mentorship, and opportunity to change their future using a social enterprise.' },
    { id: 'np-10', name: "Folsom's Hope", description: 'Transforming lives through mentorship, education, and community support for under-resourced families.' },
    { id: 'np-11', name: "Keaton's Child Cancer Alliance", description: 'Standing with children facing cancer through emotional, financial, and educational support.' },
    { id: 'np-12', name: 'Museum of Science and Curiosity', description: 'Inspiring curiosity and lifelong learning through interactive science experiences for all ages.' },
    { id: 'np-13', name: 'Powerhouse Ministries', description: 'Inspires and empowers people to rise above their circumstances, change their lives, and impact their community.' },
    { id: 'np-14', name: 'Roberts Family Development Center', description: 'Strengthening Sacramento families through education, engagement, and community advocacy.' },
    { id: 'np-15', name: "Sacramento Children's Home", description: 'Opening doors to the future by maximizing the potential of children and families' },
    { id: 'np-16', name: 'UCP of Sacramento and Northern California', description: 'Providing programs and services that improve the independence, productivity, and quality of life for people with developmental disabilities and their families.' },
];

export const useSettingsStore = create<SettingsState>((set, get) => ({
    nonprofits: [],
    settings: { 
        order: 'alpha', 
        manualOrder: [],
        feedbackAccessStartDate: undefined,
        feedbackAccessEndDate: undefined,
        hideScoresInFeedback: false,
    },
    nonprofitsLoaded: false,
    settingsLoaded: false,

    loadInitialNonprofits: () => {
        set({ nonprofitsLoaded: false, settingsLoaded: false });

        const settingsRef = doc(db, "settings", "display");
        const settingsUnsubscribe = onSnapshot(settingsRef, (settingsSnap) => {
            const defaultSettings: Settings = { 
                order: 'alpha', 
                manualOrder: [],
                feedbackAccessStartDate: undefined,
                feedbackAccessEndDate: undefined,
                hideScoresInFeedback: false,
            };
            
            const dbSettings = settingsSnap.exists() ? settingsSnap.data() : {};
            
            const settings = { ...defaultSettings, ...dbSettings } as Settings 
            
            // Ensure manualOrder is always an array
            if (!Array.isArray(settings.manualOrder)) {
                settings.manualOrder = [];
            }
            
            set({ settings, settingsLoaded: true });
        });

        const nonprofitsCollection = collection(db, "nonprofits");
        const nonprofitsUnsubscribe = onSnapshot(nonprofitsCollection, async (nonprofitsSnapshot) => {
            if (nonprofitsSnapshot.empty) {
                const batch = writeBatch(db);
                INITIAL_NONPROFITS_DATA.forEach(np => {
                    const docRef = doc(db, "nonprofits", np.id);
                    batch.set(docRef, { name: np.name, description: np.description, logoUrl: null });
                });
                await batch.commit();
            } else {
                 const nonprofitsData = nonprofitsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Omit<Nonprofit, 'scorecardEntry'>));
                 set({ nonprofits: nonprofitsData, nonprofitsLoaded: true });
            }
        });
        
        return () => {
            settingsUnsubscribe();
            nonprofitsUnsubscribe();
        }
    },

    setOrderPreference: async (order) => {
        const settingsRef = doc(db, "settings", "display");
        let updateData: Partial<Settings>;

        if (order === 'manual') {
            const { settings, nonprofits } = get();
            // If we're switching to manual and there's no order yet, create one alphabetically.
            if (!settings.manualOrder || settings.manualOrder.length !== nonprofits.length) {
                const currentNonprofits = [...nonprofits].sort((a,b) => a.name.localeCompare(b.name));
                const manualOrder = currentNonprofits.map(np => np.id);
                updateData = { order: 'manual', manualOrder };
            } else {
                // Just switch the order type, keep the existing manual order
                updateData = { order: 'manual' };
            }
        } else { // 'alpha'
            updateData = { order: 'alpha' }; // No need to clear manualOrder, it will be ignored
        }

        await setDoc(settingsRef, updateData, { merge: true });
    },
    
    moveNonprofitUp: async (nonprofitId: string) => {
        const { settings } = get();
        if (settings.order !== 'manual' || !settings.manualOrder) return;

        const order = [...settings.manualOrder];
        const index = order.indexOf(nonprofitId);

        if (index > 0) {
            [order[index - 1], order[index]] = [order[index], order[index - 1]]; // Swap
            const settingsRef = doc(db, "settings", "display");
            await updateDoc(settingsRef, { manualOrder: order });
        }
    },

    moveNonprofitDown: async (nonprofitId: string) => {
        const { settings } = get();
        if (settings.order !== 'manual' || !settings.manualOrder) return;

        const order = [...settings.manualOrder];
        const index = order.indexOf(nonprofitId);
        
        if (index < order.length - 1 && index !== -1) {
            [order[index + 1], order[index]] = [order[index], order[index + 1]]; // Swap
            const settingsRef = doc(db, "settings", "display");
            await updateDoc(settingsRef, { manualOrder: order });
        }
    },


    setFeedbackAccessWindow: async (startDate, endDate) => {
        const settingsRef = doc(db, "settings", "display");
        const updateData: Partial<Settings> = {
            feedbackAccessStartDate: startDate ? startDate.toISOString() : undefined,
            feedbackAccessEndDate: endDate ? endDate.toISOString() : undefined
        };
        await setDoc(settingsRef, updateData, { merge: true });
    },

    setHideScoresPreference: async (hideScores: boolean) => {
        const settingsRef = doc(db, "settings", "display");
        await setDoc(settingsRef, { hideScoresInFeedback: hideScores }, { merge: true });
    },

    addNonprofit: async (id, data) => {
      const newNonprofitRef = doc(db, "nonprofits", id);
      await setDoc(newNonprofitRef, { ...data, logoUrl: data.logoUrl || null });
      
      // Also add the new ID to the manualOrder array if it's active
      const { settings } = get();
      if (settings.order === 'manual' && settings.manualOrder) {
          const newManualOrder = [...settings.manualOrder, id];
          const settingsRef = doc(db, "settings", "display");
          await updateDoc(settingsRef, { manualOrder: newManualOrder });
      }
    },
    
    updateNonprofit: async (id, data) => {
      const nonprofitRef = doc(db, "nonprofits", id);
      await updateDoc(nonprofitRef, data);
    },

    removeNonprofit: async (id) => {
        const nonprofitRef = doc(db, "nonprofits", id);
        await deleteDoc(nonprofitRef);
        
        // Remove from manualOrder if it exists
        const { settings } = get();
        if (settings.manualOrder && settings.manualOrder.includes(id)) {
            const newManualOrder = settings.manualOrder.filter(npId => npId !== id);
            const settingsRef = doc(db, "settings", "display");
            await updateDoc(settingsRef, { manualOrder: newManualOrder });
        }
        
        // The onSnapshot listener in loadInitialNonprofits will handle the UI update.
        // Additionally, we might need to clean up scores from scorecards.
        const batch = writeBatch(db);
        const scorecardsQuery = collection(db, "scorecards");
        const scorecardsSnapshot = await getDocs(scorecardsQuery);
        scorecardsSnapshot.forEach(docSnap => {
            const data = docSnap.data();
            if (data.scores && data.scores[id]) {
                const newScores = { ...data.scores };
                delete newScores[id];
                batch.update(docSnap.ref, { scores: newScores });
            }
        });
        await batch.commit();
    },
}));

    
