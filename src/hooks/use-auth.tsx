
"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { User as FirebaseUser, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, updateProfile, updateEmail, reauthenticateWithCredential, EmailAuthProvider, updatePassword } from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useRouter, usePathname } from 'next/navigation';

interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: 'judge' | 'admin' | 'np';
  name?: string;
  phone?: string;
  nonprofitId?: string;
  firebaseUser: FirebaseUser | null;
}

interface AuthContextType {
  user: AppUser | null;
  loading: boolean;
  register: (email: string, password: string, additionalData: { name: string, phone: string, role: 'judge' | 'np', nonprofitId?: string }) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updateUserProfile: (data: { displayName: string }) => Promise<void>;
  updateUserEmail: (newEmail: string, currentPassword?: string) => Promise<void>;
  updateUserPassword: (newPassword: string, currentPassword?: string) => Promise<void>;
  reauthenticate: (password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      if (firebaseUser) {
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
           const userData = userDoc.data();
           const appUser: AppUser = {
               uid: firebaseUser.uid,
               email: firebaseUser.email,
               displayName: userData.name || firebaseUser.displayName,
               role: userData.role,
               name: userData.name,
               phone: userData.phone,
               nonprofitId: userData.nonprofitId,
               firebaseUser: firebaseUser,
           };
           
           if (userData.name && firebaseUser.displayName !== userData.name) {
             try {
                await updateProfile(firebaseUser, { displayName: userData.name });
             } catch (e) {
                console.error("Could not sync display name:", e)
             }
           }
           setUser(appUser);
        } else {
          // This case should ideally not be hit for a logged in user in this app
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (loading) return;

    const publicPages = ['/auth', '/welcome', '/knowledge-base'];
    const isPublicPage = publicPages.includes(pathname);

    // If user is loaded, redirect them based on role and scorecard status
    if (user) {
        if (pathname === '/auth' || pathname === '/welcome') {
            if (user.role === 'judge') {
                const scorecardRef = doc(db, 'scorecards', user.uid);
                getDoc(scorecardRef).then(scorecardSnap => {
                    if (scorecardSnap.exists() && scorecardSnap.data().isSubmitted) {
                        router.push('/thank-you');
                    } else {
                        router.push('/scorecard');
                    }
                });
            } else {
                router.push('/'); // Default redirect for admin/np
            }
        }
    } 
    // If no user and not on a public page, redirect to welcome
    else if (!isPublicPage) {
        router.push('/welcome');
    }

  }, [user, loading, pathname, router]);


  const register = async (email: string, password: string, additionalData: { name: string, phone: string, role: 'judge' | 'np', nonprofitId?: string }) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;
    
    const userData: any = {
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      name: additionalData.name,
      phone: additionalData.phone,
      role: additionalData.role,
    };

    if (additionalData.nonprofitId) {
        userData.nonprofitId = additionalData.nonprofitId;
    }

    await setDoc(doc(db, "users", firebaseUser.uid), userData);

    // Ensure a scorecard document exists for judges/judges on registration
    if (additionalData.role === 'judge') {
        const scorecardRef = doc(db, 'scorecards', firebaseUser.uid);
        const scorecardSnap = await getDoc(scorecardRef);
        if (!scorecardSnap.exists()) {
            await setDoc(scorecardRef, { scores: {}, isSubmitted: false });
        }
    }

    await updateProfile(firebaseUser, { displayName: additionalData.name });
  };

  const login = async (email: string, password:string) => {
    await signInWithEmailAndPassword(auth, email, password);
    // Redirection is now handled by the useEffect watching the `user` state
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
    router.push('/welcome');
  };

  const sendPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  }

  const reauthenticate = async (password: string) => {
    const user = auth.currentUser;
    if (user && user.email) {
      const credential = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, credential);
    } else {
      throw new Error("No user is currently signed in or user has no email.");
    }
  };

  const updateUserProfile = async (data: { displayName: string }) => {
    const firebaseUser = auth.currentUser;
    if (firebaseUser) {
        await updateProfile(firebaseUser, { displayName: data.displayName });
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        await updateDoc(userDocRef, { name: data.displayName });
        setUser(prevUser => prevUser ? { ...prevUser, displayName: data.displayName, name: data.displayName } : null);
    } else {
        throw new Error("No user is signed in.");
    }
  };
  
  const updateUserEmail = async (newEmail: string) => {
    const firebaseUser = auth.currentUser;
    if (firebaseUser) {
        await updateEmail(firebaseUser, newEmail);
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        await updateDoc(userDocRef, { email: newEmail });
        setUser(prevUser => prevUser ? { ...prevUser, email: newEmail } : null);
        await signOut(auth);
    } else {
        throw new Error("No user is signed in.");
    }
  };
  
  const updateUserPassword = async (newPassword: string) => {
    const firebaseUser = auth.currentUser;
    if (firebaseUser) {
        await updatePassword(firebaseUser, newPassword);
    } else {
        throw new Error("No user is signed in.");
    }
  };

  const value = { user, loading, register, login, logout, sendPasswordReset, updateUserProfile, updateUserEmail, updateUserPassword, reauthenticate };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
