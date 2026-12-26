import { createContext, useCallback, useEffect, useState } from 'react';
import { authProvider } from '../auth';
import {
  clearPendingRegistration, getPendingRegistration, savePendingRegistration,
} from '../auth/pending-registration';
import { getProfile, registerCompany, registerWithInvite } from '../utils/api';

export const AuthContext = createContext(null);

/** Returns the backend profile, or null if the user has not registered yet. */
async function fetchProfile() {
  try {
    return (await getProfile()).data;
  } catch (err) {
    if (err.response?.status === 404) return null;
    throw err;
  }
}

async function submitRegistration({ name, companyName, inviteToken }) {
  if (inviteToken) await registerWithInvite({ name, inviteToken });
  else await registerCompany({ name, companyName });
  clearPendingRegistration();
}

async function loadAccount() {
  const user = await authProvider.getSession();
  if (!user) return { user: null, profile: null };

  let profile = await fetchProfile();
  const pending = profile ? null : getPendingRegistration(user.email);
  if (pending) {
    try {
      await submitRegistration(pending);
      profile = await fetchProfile();
    } catch (err) {
      // Rejected (e.g. expired invite): let the user complete registration by hand
      if (!err.response || err.response.status >= 500) throw err;
      clearPendingRegistration();
    }
  }
  return { user, profile };
}

const SIGNED_OUT = { user: null, profile: null };

export function AuthProvider({ children }) {
  const [account, setAccount] = useState(SIGNED_OUT);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    loadAccount()
      .catch((err) => {
        console.error('Could not restore session', err);
        return SIGNED_OUT;
      })
      .then((result) => {
        if (!active) return;
        setAccount(result);
        setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const refresh = useCallback(async () => setAccount(await loadAccount()), []);

  async function login(email, password) {
    await authProvider.signIn(email, password);
    await refresh();
  }

  /** `registration` holds either `companyName` or `inviteToken`. */
  async function signup({ name, email, password, ...registration }) {
    await authProvider.signUp({ name, email, password });
    savePendingRegistration({ name, email, ...registration });
  }

  /** Resolves to true if the user is signed in afterwards. */
  async function confirmSignup(email, code) {
    const signedIn = await authProvider.confirmSignUp(email, code);
    if (signedIn) await refresh();
    return signedIn;
  }

  /** Registers a user who is signed in but has no profile yet. */
  async function completeRegistration(registration) {
    await submitRegistration(registration);
    await refresh();
  }

  async function logout() {
    await authProvider.signOut();
    setAccount(SIGNED_OUT);
  }

  const { user, profile } = account;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAdmin: profile?.admin ?? false,
        loading,
        login,
        signup,
        confirmSignup,
        resendCode: authProvider.resendCode,
        completeRegistration,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
