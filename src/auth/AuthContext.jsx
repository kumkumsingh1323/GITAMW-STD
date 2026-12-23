import { createContext, useContext, useState, useEffect } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [showWelcome, setShowWelcome] = useState(false);

  // ─── LISTEN TO AUTH STATE ────────────────────────────────────────────────────
  // Only hydrate authenticated app state once firstLoginOtpVerified === true.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);
          if (userDoc.exists()) {
            const data = userDoc.data();
            if (data.firstLoginOtpVerified === true) {
              setUser({ uid: firebaseUser.uid, ...data });
            } else {
              setUser(null);
            }
          } else {
            await signOut(auth);
            setUser(null);
          }
        } catch (err) {
          console.error('Error fetching user profile:', err);
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoadingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  // ─── LOGIN ───────────────────────────────────────────────────────────────────
  const login = async (role, email, password) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const firebaseUser = userCredential.user;

      const userDocRef = doc(db, 'users', firebaseUser.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        await signOut(auth);
        return { success: false, error: 'User profile not found. Please sign up first.' };
      }

      const userData = userDoc.data();

      if (role && userData.role && userData.role !== role) {
        await signOut(auth);
        return {
          success: false,
          error: `This email is registered as ${userData.role}. Please select the ${userData.role} role.`,
        };
      }

      // First-time login requires email OTP verification
      if (userData.firstLoginOtpVerified !== true) {
        await signOut(auth);
        return {
          success: false,
          requireFirstLoginOtp: true,
          email: userData.email || email.trim(),
          role: userData.role,
        };
      }

      setUser({ uid: firebaseUser.uid, ...userData });
      setShowWelcome(true);
      setTimeout(() => setShowWelcome(false), 3000);

      return { success: true, role: userData.role };
    } catch (error) {
      console.error('Login Error:', error);
      if (
        error.code === 'auth/invalid-credential' ||
        error.code === 'auth/wrong-password' ||
        error.code === 'auth/user-not-found'
      ) {
        return { success: false, error: 'Invalid email or password.' };
      }
      if (error.code === 'auth/too-many-requests') {
        return { success: false, error: 'Too many login attempts. Please try again shortly.' };
      }
      return { success: false, error: error.message || 'Login failed.' };
    }
  };

  // ─── COMPLETE FIRST-TIME LOGIN AFTER OTP VERIFIED ────────────────────────────
  const completeFirstLoginOtp = async (email, password) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const firebaseUser = userCredential.user;

      const userDocRef = doc(db, 'users', firebaseUser.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        await signOut(auth);
        return { success: false, error: 'User profile not found.' };
      }

      const verifiedFields = {
        firstLoginOtpVerified: true,
        emailVerified: true,
        firstLoginAt: new Date().toISOString(),
      };
      await updateDoc(userDocRef, verifiedFields);

      await signOut(auth);
      setUser(null);

      return { success: true, role: userDoc.data().role };
    } catch (error) {
      console.error('Complete First Login OTP Error:', error);
      return { success: false, error: error.message || 'Failed to complete login.' };
    }
  };

  // ─── SIGNUP ──────────────────────────────────────────────────────────────────
  const signup = async (role, email, password, profileData) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const firebaseUser = userCredential.user;

      const userData = {
        email: firebaseUser.email,
        role,
        name: profileData.name || '',
        department: profileData.department || '',
        avatar: (profileData.name || 'U').charAt(0).toUpperCase(),
        emailVerified: false,
        firstLoginOtpVerified: false,
        createdAt: new Date().toISOString(),
      };

      if (role === 'student') {
        userData.rollNo = profileData.rollNo || '';
        userData.year = profileData.year || '';
        userData.semester = profileData.semester || '';
        userData.section = profileData.section || '';
      } else if (role === 'faculty') {
        userData.designation = profileData.designation || '';
      } else if (role === 'admin') {
        userData.designation = profileData.designation || 'Administrator';
      }

      await setDoc(doc(db, 'users', firebaseUser.uid), userData);

      // Sign out so user completes first-time login with email OTP
      await signOut(auth);
      return { success: true };
    } catch (error) {
      console.error('Signup Error:', error);
      if (error.code === 'auth/email-already-in-use') {
        return { success: false, error: 'An account with this email already exists.' };
      }
      if (error.code === 'auth/weak-password') {
        return { success: false, error: 'Password should be at least 6 characters.' };
      }
      return { success: false, error: error.message || 'Failed to create account.' };
    }
  };

  // ─── RESET PASSWORD ──────────────────────────────────────────────────────────
  const resetPassword = async (email) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return { success: true };
    } catch (error) {
      console.error('Reset Password Error:', error);
      return { success: false, error: error.message || 'Failed to send password reset email.' };
    }
  };

  // ─── LOGOUT ──────────────────────────────────────────────────────────────────
  const logout = async () => {
    try {
      await signOut(auth);
      setUser(null);
    } catch (error) {
      console.error('Logout Error:', error);
    }
  };

  // ─── UPDATE PROFILE ──────────────────────────────────────────────────────────
  const updateUserProfile = async (newData) => {
    if (!user?.uid) return { success: false, error: 'Not authenticated' };
    try {
      const userDocRef = doc(db, 'users', user.uid);
      await updateDoc(userDocRef, newData);
      setUser((prev) => ({ ...prev, ...newData }));
      return { success: true };
    } catch (error) {
      console.error('Update Profile Error:', error);
      return { success: false, error: error.message };
    }
  };

  // ─── LOG REGISTRATION ATTEMPT (for admin view) ───────────────────────────────
  const logRegistrationAttempt = async (attemptData) => {
    try {
      await addDoc(collection(db, 'registration_attempts'), {
        ...attemptData,
        timestamp: serverTimestamp(),
      });
    } catch (error) {
      console.error('Failed to log registration attempt:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loadingAuth,
        login,
        completeFirstLoginOtp,
        signup,
        resetPassword,
        logout,
        updateUserProfile,
        showWelcome,
        logRegistrationAttempt,
      }}
    >
      {!loadingAuth && children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export default AuthContext;
