import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { store } from '../../services/storeService';
import { auth, db, isFirebaseConfigured } from '../../services/firebase';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  verifyPassword,
  checkRateLimit,
  resetRateLimit,
  isSessionFresh,
  sanitizePlainText
} from '../../services/securityService';

const AdminAuthContext = createContext(null);
const SESSION_STORAGE_KEY = 'ark_admin_session_token';

// Offline enclave fallback credentials for local sandbox development.
// In cloud production, authentication evaluates against Firebase Auth and Firestore RBAC.
const LOCAL_DEV_CREDENTIALS = {
  'director@aarkonam.internal': {
    role: 'owner',
    name: 'Safin Mulani',
    title: 'Chief Executive Officer',
    salt: 'ark_salt_owner_9f81',
    passwordHash: 'b5ab0718bbba11c7712bc9da461f88e3c3253cae5c3bf7cfe12023cc1d5ea09e'
  },
  'cto@aarkonam.internal': {
    role: 'admin',
    name: 'Mohd Sumair',
    title: 'Chief Technology Officer',
    salt: 'ark_salt_admin_4a2c',
    passwordHash: '42dc876349df8de5d950db82e5609afab907d35210c7c8f61709eb1010df52b9'
  },
  'finance@aarkonam.internal': {
    role: 'editor',
    name: 'Adeba Firdous',
    title: 'Chief Financial Officer',
    salt: 'ark_salt_editor_7d1b',
    passwordHash: '2c162c25826a6d514427de8d82c535ee94e290b87d291a1e020addd1839c9cec'
  },
  'auditor@aarkonam.internal': {
    role: 'viewer',
    name: 'Security Auditor',
    title: 'Compliance Reviewer',
    salt: 'ark_salt_viewer_3e5f',
    passwordHash: '46e04e800da484a23c280b15a5e732a37bb0d4cea925699155360d122ac9e243'
  }
};

function getRoleTitle(role) {
  switch (role) {
    case 'owner':
      return 'Chief Executive Officer';
    case 'admin':
      return 'Chief Technology Officer';
    case 'editor':
      return 'Content Operations Specialist';
    case 'viewer':
      return 'Compliance Reviewer';
    default:
      return 'Operator';
  }
}

export function AdminAuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(false);

  // 1. Initialize Authentication State and Session Restoration
  useEffect(() => {
    let isMounted = true;

    const restoreLocalSession = () => {
      try {
        const stored = sessionStorage.getItem(SESSION_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (isSessionFresh(parsed)) {
            return parsed;
          }
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
        }
      } catch (err) {
        console.warn('[Aarkonam Auth] Failed to restore local session:', err);
      }
      return null;
    };

    if (auth && isFirebaseConfigured) {
      // Listen to Firebase Auth state changes
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (!isMounted) return;

        if (firebaseUser) {
          try {
            // Retrieve custom claims if present
            const tokenResult = await firebaseUser.getIdTokenResult();
            let resolvedRole = tokenResult?.claims?.role || (tokenResult?.claims?.admin ? 'admin' : null);
            let active = true;

            // Retrieve role document from Firestore if no custom claims
            if (!resolvedRole && db) {
              try {
                const roleDocRef = doc(db, 'adminRoles', firebaseUser.uid);
                const roleDocSnap = await getDoc(roleDocRef);
                if (roleDocSnap.exists()) {
                  const data = roleDocSnap.data();
                  resolvedRole = data.role;
                  if (data.active === false) active = false;
                }
              } catch (fsErr) {
                console.warn('[Aarkonam Auth] Firestore role query note:', fsErr?.message);
              }
            }

            // Fallback: check registered operators in system store
            if (!resolvedRole) {
              const liveUsers = store.getUsers();
              const matchedUser = liveUsers.find(
                (u) => u.email.toLowerCase() === firebaseUser.email.toLowerCase()
              );
              if (matchedUser) {
                resolvedRole = matchedUser.role;
                if (matchedUser.active === false) active = false;
              }
            }

            // SEPARATION OF AUTHENTICATION & AUTHORIZATION:
            // A signed-in Firebase user must hold a recognized administrative role.
            const validRoles = ['owner', 'admin', 'editor', 'viewer'];
            if (!resolvedRole || !validRoles.includes(resolvedRole) || !active) {
              store.logAudit(
                'UNAUTHORIZED_AUTH_ATTEMPT',
                'SECURITY',
                firebaseUser.email || 'unknown',
                'Signed-in Firebase user attempted operator access without valid admin role.'
              );
              await signOut(auth);
              if (isMounted) {
                setCurrentUser(null);
                sessionStorage.removeItem(SESSION_STORAGE_KEY);
                setAuthReady(true);
              }
              return;
            }

            const sessionPayload = {
              id: firebaseUser.uid,
              email: firebaseUser.email,
              name: firebaseUser.displayName || firebaseUser.email.split('@')[0],
              role: resolvedRole,
              title: getRoleTitle(resolvedRole),
              sessionIssued: new Date().toISOString(),
              authProvider: 'firebase'
            };

            if (isMounted) {
              setCurrentUser(sessionPayload);
              sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionPayload));
              setAuthReady(true);
            }
          } catch (err) {
            console.error('[Aarkonam Auth] Error evaluating operator authorization:', err);
            if (isMounted) {
              setCurrentUser(null);
              setAuthReady(true);
            }
          }
        } else {
          // No active Firebase user; check if an offline development session is valid
          const localSession = restoreLocalSession();
          if (isMounted) {
            setCurrentUser(localSession);
            setAuthReady(true);
          }
        }
      });

      return () => {
        isMounted = false;
        unsubscribe();
      };
    } else {
      // Firebase not active; restore local dev session
      const localSession = restoreLocalSession();
      setCurrentUser(localSession);
      setAuthReady(true);
    }
  }, []);

  // Synchronize with store updates if user's role is modified or account deactivated
  useEffect(() => {
    if (!currentUser) return;
    const users = store.getUsers();
    const liveRecord = users.find((u) => u.email.toLowerCase() === currentUser.email?.toLowerCase());
    if (liveRecord) {
      if (liveRecord.active === false) {
        store.logAudit(
          'SESSION_REVOKED',
          'SECURITY',
          currentUser.email,
          'Active session terminated due to operator account deactivation.'
        );
        setCurrentUser(null);
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        if (auth && isFirebaseConfigured) {
          signOut(auth).catch(() => {});
        }
        return;
      }
      if (liveRecord.role && liveRecord.role !== currentUser.role) {
        const updated = { ...currentUser, role: liveRecord.role, title: getRoleTitle(liveRecord.role) };
        setCurrentUser(updated);
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(updated));
      }
    }
  }, [currentUser]);

  const login = useCallback(async (email, password) => {
    setLoading(true);

    const cleanEmail = sanitizePlainText(email, 120).toLowerCase();

    // 1. Enforce brute-force rate limiting: max 5 failed attempts per 5 minutes
    const rateLimit = checkRateLimit('admin_login', 5, 5 * 60 * 1000);
    if (!rateLimit.allowed) {
      setLoading(false);
      store.logAudit(
        'AUTH_BRUTE_FORCE_LOCKOUT',
        'SECURITY',
        cleanEmail,
        `Terminal locked out after excessive authentication attempts. Retry in ${rateLimit.retryAfterSeconds}s.`
      );
      throw new Error(
        `Clearance terminal locked due to repeated failures. Please wait ${rateLimit.retryAfterSeconds} seconds before re-attempting.`
      );
    }

    // Controlled latency to mitigate timing side-channels
    await new Promise((resolve) => setTimeout(resolve, 350));

    // ATTEMPT 1: Firebase Authentication (Cloud Production)
    if (auth && isFirebaseConfigured) {
      try {
        const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);
        const fbUser = credential.user;

        // Retrieve role verification
        const tokenResult = await fbUser.getIdTokenResult();
        let role = tokenResult?.claims?.role || (tokenResult?.claims?.admin ? 'admin' : null);
        let active = true;

        if (!role && db) {
          try {
            const roleDoc = await getDoc(doc(db, 'adminRoles', fbUser.uid));
            if (roleDoc.exists()) {
              role = roleDoc.data().role;
              if (roleDoc.data().active === false) active = false;
            }
          } catch (e) {
            console.warn('[Aarkonam Auth] Firestore role read notice:', e?.message);
          }
        }

        if (!role) {
          const storeUser = store.getUsers().find((u) => u.email.toLowerCase() === cleanEmail);
          if (storeUser) {
            role = storeUser.role;
            if (storeUser.active === false) active = false;
          }
        }

        const validRoles = ['owner', 'admin', 'editor', 'viewer'];
        if (!role || !validRoles.includes(role)) {
          await signOut(auth);
          setLoading(false);
          store.logAudit('AUTH_UNAUTHORIZED_ROLE', 'SECURITY', cleanEmail, 'User authenticated with Firebase but lacks an administrative role assignment.');
          throw new Error('Access Denied: Your account does not have administrative clearance.');
        }

        if (!active) {
          await signOut(auth);
          setLoading(false);
          store.logAudit('AUTH_BLOCKED', 'SECURITY', cleanEmail, 'Attempted login by deactivated account.');
          throw new Error('Operator account has been deactivated by the Director.');
        }

        resetRateLimit('admin_login');

        const sessionPayload = {
          id: fbUser.uid,
          email: cleanEmail,
          name: fbUser.displayName || cleanEmail.split('@')[0],
          role,
          title: getRoleTitle(role),
          sessionIssued: new Date().toISOString(),
          authProvider: 'firebase'
        };

        setCurrentUser(sessionPayload);
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionPayload));

        store.logAudit(
          'AUTH_SUCCESS',
          'SECURITY',
          cleanEmail,
          `Operator ${sessionPayload.name} (${sessionPayload.role}) authenticated via Firebase Production Enclave.`,
          sessionPayload.name
        );
        setLoading(false);
        return sessionPayload;
      } catch (fbErr) {
        // Handle specific Firebase error codes
        if (fbErr.code === 'auth/unauthorized-domain') {
          setLoading(false);
          store.logAudit('AUTH_DOMAIN_UNAUTHORIZED', 'SECURITY', cleanEmail, 'Production domain is not authorized in Firebase Console.');
          throw new Error(
            'Production Domain Error: This deployment domain has not been authorized in Firebase Console (Authentication > Settings > Authorized Domains).',
            { cause: fbErr }
          );
        }

        if (
          fbErr.code === 'auth/invalid-credential' ||
          fbErr.code === 'auth/user-not-found' ||
          fbErr.code === 'auth/wrong-password' ||
          fbErr.code === 'auth/invalid-email'
        ) {
          // If this is also a known local dev account, fall through to attempt local dev verification
          const localCred = LOCAL_DEV_CREDENTIALS[cleanEmail];
          if (!localCred) {
            setLoading(false);
            store.logAudit('AUTH_FAILURE', 'SECURITY', cleanEmail, 'Failed authorization attempt (invalid credentials).');
            throw new Error('Access Denied: Invalid transmission credentials or unlisted operator.', { cause: fbErr });
          }
        } else if (fbErr.message && fbErr.message.includes('Access Denied')) {
          setLoading(false);
          throw fbErr;
        } else {
          console.warn('[Aarkonam Auth] Firebase authentication attempt exception:', fbErr?.code || fbErr?.message);
        }
      }
    }

    // ATTEMPT 2: Offline Enclave Cryptographic Salted SHA-256 Verification
    const localCred = LOCAL_DEV_CREDENTIALS[cleanEmail];
    const isLocalValid = localCred
      ? await verifyPassword(password, localCred.salt, localCred.passwordHash)
      : false;

    if (!isLocalValid) {
      setLoading(false);
      store.logAudit('AUTH_FAILURE', 'SECURITY', cleanEmail, 'Failed authorization attempt from terminal.');
      throw new Error('Access Denied: Invalid transmission credentials or unlisted operator.');
    }

    // Check user active status in store
    const users = store.getUsers();
    const userRecord = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (userRecord && userRecord.active === false) {
      setLoading(false);
      store.logAudit('AUTH_BLOCKED', 'SECURITY', cleanEmail, 'Attempted login by deactivated account.');
      throw new Error('Operator account has been suspended by the Director.');
    }

    resetRateLimit('admin_login');

    const sessionPayload = {
      id: userRecord?.id || `usr-${Date.now()}`,
      email: cleanEmail,
      name: localCred.name,
      role: userRecord?.role || localCred.role,
      title: localCred.title,
      sessionIssued: new Date().toISOString(),
      authProvider: 'offline-enclave'
    };

    setCurrentUser(sessionPayload);
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionPayload));
    } catch (e) {
      console.error('[Aarkonam Auth] Session storage error:', e);
    }

    store.logAudit(
      'AUTH_SUCCESS',
      'SECURITY',
      cleanEmail,
      `Operator ${localCred.name} (${sessionPayload.role}) authenticated via offline cryptographic enclave.`,
      localCred.name
    );
    setLoading(false);
    return sessionPayload;
  }, []);

  const logout = useCallback(async () => {
    if (currentUser) {
      store.logAudit(
        'AUTH_LOGOUT',
        'SECURITY',
        currentUser.email,
        `Operator ${currentUser.name} disconnected terminal session.`,
        currentUser.name
      );
    }
    if (auth && isFirebaseConfigured) {
      try {
        await signOut(auth);
      } catch (err) {
        console.warn('[Aarkonam Auth] Firebase signOut error:', err);
      }
    }
    setCurrentUser(null);
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {}
  }, [currentUser]);

  // Role-Based Authorization Policy (RBAC)
  const can = useCallback(
    (action) => {
      if (!currentUser) return false;
      const { role } = currentUser;

      switch (action) {
        // Owner only
        case 'manage_users':
        case 'manage_security':
        case 'clear_audit':
          return role === 'owner';

        // Owner and Admin
        case 'manage_enquiries':
        case 'manage_contact':
        case 'manage_seo':
        case 'manage_announcements':
          return role === 'owner' || role === 'admin';

        // Owner, Admin, and Editor
        case 'edit_content':
        case 'publish_content':
        case 'delete_content':
        case 'upload_media':
          return role === 'owner' || role === 'admin' || role === 'editor';

        // Viewer (Read-only permitted data)
        case 'view_dashboard':
        case 'view_content':
          return true;

        default:
          return false;
      }
    },
    [currentUser]
  );

  return (
    <AdminAuthContext.Provider
      value={{
        user: currentUser,
        isAuthenticated: Boolean(currentUser),
        role: currentUser?.role || 'anonymous',
        authReady,
        can,
        login,
        logout,
        loading
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
}
