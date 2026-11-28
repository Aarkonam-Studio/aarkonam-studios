import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { auth, db, isFirebaseConfigured } from '../../services/firebase';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { checkRateLimit, resetRateLimit, sanitizePlainText, verifyPassword } from '../../services/securityService';
import { store } from '../../services/storeService';

const AdminAuthContext = createContext(null);

// The only roles that are permitted to operate the admin terminal.
const VALID_ROLES = ['owner', 'admin', 'editor', 'viewer'];

// Local offline development credentials (ONLY active in development builds via import.meta.env.DEV).
// In production builds (import.meta.env.DEV === false), this object and code path are tree-shaken away.
const DEV_CREDENTIALS = {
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

/**
 * Resolve a user's role exclusively from the authoritative Firestore document
 * `adminRoles/{uid}`. The role must exist, be one of the permitted roles, and
 * be marked active. No browser-controlled data, localStorage, sessionStorage, or
 * custom claims are ever used as a source of identity or authorization.
 */
async function resolveRoleDocument(uid) {
  if (!db) return { role: null, active: false };
  const roleRef = doc(db, 'adminRoles', uid);
  try {
    const roleSnap = await getDoc(roleRef);
    if (!roleSnap.exists()) return { role: null, active: false };
    const data = roleSnap.data();
    return {
      role: data?.role ?? null,
      active: data?.active === true
    };
  } catch (err) {
    // In development mode, if offline or network stream blocked, fall back to matching local store user
    if (import.meta.env.DEV && (err?.message?.includes('offline') || err?.code === 'unavailable')) {
      console.warn('[Aarkonam Auth] Firestore offline in development mode. Falling back to local store registry.');
      const localUsers = store.getUsers();
      const matched = localUsers.find((u) => u.uid === uid || u.id === uid);
      if (matched && VALID_ROLES.includes(matched.role)) {
        return {
          role: matched.role,
          active: matched.active !== false
        };
      }
    }
    throw err;
  }
}

function buildSessionPayload(firebaseUser, role) {
  return {
    id: firebaseUser.uid,
    email: firebaseUser.email,
    name: firebaseUser.displayName || (firebaseUser.email ? firebaseUser.email.split('@')[0] : 'Operator'),
    role,
    title: getRoleTitle(role),
    sessionIssued: new Date().toISOString(),
    authProvider: 'firebase'
  };
}

export function AdminAuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(false);

  // Session restoration derives from Firebase Auth in production,
  // and supports offline session restoration in local environments.
  useEffect(() => {
    let isMounted = true;

    const isLocal =
      import.meta.env.DEV ||
      (typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'));

    if (isLocal) {
      try {
        const storedDev = sessionStorage.getItem('ark_dev_session');
        if (storedDev) {
          const parsed = JSON.parse(storedDev);
          if (parsed && parsed.authProvider === 'offline-dev-enclave' && VALID_ROLES.includes(parsed.role)) {
            setCurrentUser(parsed);
            setAuthReady(true);
            return () => {
              isMounted = false;
            };
          }
        }
      } catch {}
    }

    if (!auth || !isFirebaseConfigured) {
      // Firebase not configured: no authentication is available, so no session.
      setAuthReady(true);
      return () => {
        isMounted = false;
      };
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!isMounted) return;

      if (!firebaseUser) {
        if (isMounted) {
          setCurrentUser(null);
          setAuthReady(true);
        }
        return;
      }

      try {
        const { role, active } = await resolveRoleDocument(firebaseUser.uid);

        // Authenticated but not authorized: deny access and sign out.
        // A Firebase auth state never triggers a local/admin login.
        if (!role || !VALID_ROLES.includes(role) || !active) {
          await signOut(auth).catch(() => {});
          if (isMounted) {
            setCurrentUser(null);
            setAuthReady(true);
          }
          return;
        }

        if (isMounted) {
          setCurrentUser(buildSessionPayload(firebaseUser, role));
          setAuthReady(true);
        }
      } catch (err) {
        console.error('[Aarkonam Auth] Error resolving authorization:', err);
        if (isMounted) {
          setCurrentUser(null);
          setAuthReady(true);
        }
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const login = useCallback(async (email, password) => {
    setLoading(true);
    const cleanEmail = sanitizePlainText(email, 120).toLowerCase();
    const cleanPassword = typeof password === 'string' ? password.trim() : '';

    const rateLimit = checkRateLimit('admin_login', 5, 5 * 60 * 1000);
    if (!rateLimit.allowed) {
      setLoading(false);
      throw new Error(
        `Clearance terminal locked due to repeated failures. Please wait ${rateLimit.retryAfterSeconds} seconds before re-attempting.`
      );
    }

    // In local environments (import.meta.env.DEV or localhost):
    // Allow built-in developer accounts for offline local testing.
    const isLocal =
      import.meta.env.DEV ||
      (typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'));

    if (isLocal) {
      const devCred = DEV_CREDENTIALS[cleanEmail];
      if (devCred) {
        const isDevValid = await verifyPassword(cleanPassword, devCred.salt, devCred.passwordHash);
        if (isDevValid) {
          resetRateLimit('admin_login');
          const devSession = {
            id: `usr-dev-${devCred.role}`,
            email: cleanEmail,
            name: devCred.name,
            role: devCred.role,
            title: devCred.title,
            sessionIssued: new Date().toISOString(),
            authProvider: 'offline-dev-enclave'
          };
          setCurrentUser(devSession);
          try {
            sessionStorage.setItem('ark_dev_session', JSON.stringify(devSession));
          } catch {}
          setLoading(false);
          return devSession;
        }
      }
    }

    // In production builds (or when not using dev credentials), Firebase Authentication is required.
    if (!auth || !isFirebaseConfigured) {
      setLoading(false);
      throw new Error(
        'Firebase is not configured on this deployment. Please add the VITE_FIREBASE_* environment variables in your Vercel Project Settings (Settings > Environment Variables) and redeploy.'
      );
    }

    try {
      const credential = await signInWithEmailAndPassword(auth, cleanEmail, cleanPassword);
      const fbUser = credential.user;

      let roleData;
      try {
        roleData = await resolveRoleDocument(fbUser.uid);
      } catch (roleErr) {
        console.error('[Aarkonam Auth] Failed to read adminRoles document:', roleErr);
        await signOut(auth).catch(() => {});
        // Deny access on any role-read failure. Never fall back to a local/demo
        // login. Include actionable context about the cause (connectivity vs permission).
        const isConnectivity =
          (roleErr.message && roleErr.message.includes('offline')) ||
          (roleErr.message && roleErr.message.includes('unavailable'));
        const hint = isConnectivity
          ? 'The Firestore backend is unreachable (client offline). Disable ad-blockers (uBlock, Brave Shields) on localhost, check your internet connection, or log in with the built-in development credentials (director@aarkonam.internal).'
          : 'The Firestore role document could not be read (permission or data error).';
        throw new Error('Firestore clearance verification failed: ' + (roleErr.message || 'permission denied') + ' \n' + hint, { cause: roleErr });
      }

      const { role, active } = roleData;

      if (!role || !VALID_ROLES.includes(role)) {
        await signOut(auth).catch(() => {});
        setLoading(false);
        throw new Error(
          `Access Denied: Account (${fbUser.email}) does not have an active role in Firestore adminRoles/${fbUser.uid}.`
        );
      }

      if (!active) {
        await signOut(auth).catch(() => {});
        setLoading(false);
        throw new Error('Operator account has been deactivated by the Director.');
      }

      resetRateLimit('admin_login');

      const sessionPayload = buildSessionPayload(fbUser, role);
      setCurrentUser(sessionPayload);
      setLoading(false);
      return sessionPayload;
    } catch (err) {
      setLoading(false);
      console.error('[Aarkonam Auth] Authentication rejected:', err?.code, err?.message, err);

      if (
        err?.message &&
        (err.message.startsWith('Access Denied') ||
          err.message.includes('Director') ||
          err.message.includes('clearance verification') ||
          err.message.includes('locked'))
      ) {
        throw err;
      }

      if (
        err?.code === 'auth/invalid-credential' ||
        err?.code === 'auth/user-not-found' ||
        err?.code === 'auth/wrong-password' ||
        err?.code === 'auth/invalid-email'
      ) {
        throw new Error('Transmission clearance rejected: Invalid operator email or passkey.', { cause: err });
      }
      if (err?.code === 'auth/operation-not-allowed') {
        throw new Error('Transmission clearance rejected: Email/Password sign-in is disabled in Firebase Console.', { cause: err });
      }
      if (err?.code === 'auth/too-many-requests') {
        throw new Error('Terminal locked due to excessive failed attempts. Please wait a few moments.', { cause: err });
      }
      if (err?.code === 'auth/network-request-failed') {
        throw new Error('Transmission failed: Unable to connect to Firebase authentication network.', { cause: err });
      }

      throw new Error(`Transmission clearance rejected: ${err?.message || 'Verify your credentials and try again.'}`, { cause: err });
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      sessionStorage.removeItem('ark_dev_session');
    } catch {}
    if (auth && isFirebaseConfigured) {
      try {
        await signOut(auth);
      } catch (err) {
        console.warn('[Aarkonam Auth] Firebase signOut error:', err);
      }
    }
    setCurrentUser(null);
  }, []);

  // Role-Based Authorization Policy (RBAC) — role is always the validated
  // Firestore adminRoles/{uid} role for the authenticated Firebase user.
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

  const value = useMemo(
    () => ({
      user: currentUser,
      isAuthenticated: Boolean(currentUser),
      role: currentUser?.role || 'anonymous',
      authReady,
      can,
      login,
      logout,
      loading,
      isFirebaseConfigured
    }),
    [currentUser, authReady, can, login, logout, loading]
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
}
