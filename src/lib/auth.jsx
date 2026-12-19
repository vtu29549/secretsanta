import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  signUp,
  confirmSignUp,
  signIn,
  signOut,
  getCurrentUser,
  fetchAuthSession,
  fetchUserAttributes,
  resendSignUpCode
} from 'aws-amplify/auth';
import { isAwsConfigured } from './amplify.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function loadUser() {
    if (!isAwsConfigured()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const current = await getCurrentUser();
      const attrs = await fetchUserAttributes().catch(() => ({}));
      setUser({
        userId: current.userId,
        username: current.username,
        email: attrs.email || current.signInDetails?.loginId || '',
        name: attrs.name || attrs.email?.split('@')[0] || 'Santa Friend'
      });
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadUser(); }, []);

  async function getToken() {
    const session = await fetchAuthSession();
    const token = session.tokens?.idToken?.toString();
    if (!token) throw new Error('You are not signed in. Please log in again.');
    return token;
  }

  const value = useMemo(() => ({
    user,
    loading,
    isConfigured: isAwsConfigured(),
    refresh: loadUser,
    getToken,
    async register({ name, email, password }) {
      const result = await signUp({
        username: email.trim().toLowerCase(),
        password,
        options: {
          userAttributes: { email: email.trim().toLowerCase(), name: name.trim() }
        }
      });
      return result;
    },
    async confirm({ email, code }) {
      return confirmSignUp({ username: email.trim().toLowerCase(), confirmationCode: code.trim() });
    },
    async resend(email) {
      return resendSignUpCode({ username: email.trim().toLowerCase() });
    },
    async login({ email, password }) {
      const res = await signIn({ username: email.trim().toLowerCase(), password });
      await loadUser();
      return res;
    },
    async logout() {
      await signOut();
      setUser(null);
    }
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
