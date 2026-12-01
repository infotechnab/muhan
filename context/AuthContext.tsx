import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Platform } from 'react-native';
import { makeRedirectUri } from 'expo-auth-session';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import {BASE_API_URL, GOOGLE_ANDROID_CLIENT_ID, GOOGLE_IOS_CLIENT_ID, GOOGLE_WEB_CLIENT_ID} from '@/constants/ApiConfig';
import {authHeaders, clearSession, loadSession, saveSession} from '@/lib/session';

// The web app's base path ("app"), which Expo builds in from app.json
// (experiments.baseUrl), and Google's way back to it.
const WEB_BASE = (process.env.EXPO_BASE_URL ?? '').replace(/^\/+|\/+$/g, '');
const WEB_REDIRECT_PATH = WEB_BASE ? `${WEB_BASE}/oauthredirect` : 'oauthredirect';

// Complete the auth session (required for Android). On the web this runs in
// the Google sign-in window once Google sends it back to /app/oauthredirect, and
// hands the result to the app that opened the window.
WebBrowser.maybeCompleteAuthSession();

// --- User & Context Types ---
interface User {
  id: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  /** Guests can play, but nothing is saved to the server. */
  isGuest?: boolean;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => void;
  signInAsGuest: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore a saved sign-in when the app starts.
  useEffect(() => {
    loadSession<User>()
      .then((saved) => setUser(saved))
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false));
  }, []);

  // On the web Google sends the sign-in window back to /app/oauthredirect (the
  // web app lives under /app, app.json experiments.baseUrl), the one page the
  // web server serves without its opener policy, so the window can reach the
  // app that opened it (app/oauthredirect.tsx). Google Cloud must list
  // https://<web address>/app/oauthredirect for the web client.
  //
  // On Android and iOS the Google provider picks the address itself when none
  // is given: com.salyani.muhan:/oauthredirect (the app ID as a URL scheme),
  // which Google's Android and iOS clients accept. This used to pass
  // makeRedirectUri({ useProxy: true }), but Expo removed its auth proxy, so
  // phone builds sent muhan:// and Google refused the sign-in.
  const redirectUri =
    Platform.OS === 'web' ? makeRedirectUri({ path: WEB_REDIRECT_PATH }) : undefined;

  // console.log("Redirect URI:", redirectUri);

  // --- Configure Google OAuth ---
  // The dashboard signs players in with a Google ID token. On Android and iOS
  // it comes from exchanging the sign-in code; on the web Google sends it
  // straight back (a plain useAuthRequest would only get an access token
  // there, so web sign-in did nothing).
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    // OAuth client IDs are public identifiers, not secrets, but each one is
    // tied to an app ID / web origin in Google Cloud, so they come from .env.
    clientId: GOOGLE_WEB_CLIENT_ID,
    webClientId: GOOGLE_WEB_CLIENT_ID,
    androidClientId: GOOGLE_ANDROID_CLIENT_ID,
    iosClientId: GOOGLE_IOS_CLIENT_ID,
    redirectUri,
  });

  // --- Handle Google Login Response ---

  useEffect(() => {
    if (response?.type !== 'success') return;
    const idToken = response.params?.id_token || response.authentication?.idToken;
    if (!idToken) {
      console.error('Google sign-in returned no ID token');
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    fetch(`${BASE_API_URL}/loginWithGoogle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ idToken }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to login with backend');
        const data = await res.json();
        if (!data.access_token) throw new Error('No token from backend');
        const signedIn: User = {
          id: String(data.user.id),
          email: data.user.email,
          displayName: data.user.displayName,
        };
        await saveSession(data.access_token, signedIn);
        setUser(signedIn);
      })
      .catch((error) => {
        // Whoever was signed in before (or the guest) stays signed in.
        console.error('Backend login error:', error);
      })
      .finally(() => setIsLoading(false));
  }, [response]);


  // --- Sign In with Google ---
  const signInWithGoogle = async () => {
    setIsLoading(true);
    try {
      const result = await promptAsync();
      // A success carries on in the effect above. Closing the Google window
      // or an error ends here, so the buttons don't stay on "Loading".
      if (result.type !== 'success') setIsLoading(false);
    } catch (error) {
      console.error('Google Sign-In error:', error);
      setIsLoading(false);
    }
  };

  // --- Sign In as Guest ---
  const signInAsGuest = () => {
    // Guests used to be logged in as a real developer account (id 2), which
    // mixed every guest's scores into it. Guests now play locally only.
    setUser({
      id: 'guest',
      email: '',
      displayName: 'Guest',
      isGuest: true,
    });
  };

  // --- Sign Out ---


  const signOut = async () => {
    if (user && !user.isGuest) {
      try {
        // Revoke the token on the server so it can't be reused.
        await fetch(`${BASE_API_URL}/logout/google`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders() },
        });
      } catch (error) {
        console.error('Logout error:', error);
      }
    }
    await clearSession();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, signInWithGoogle, signOut, signInAsGuest }}>
      {children}
    </AuthContext.Provider>
  );
};

// --- Hook for using Auth Context ---
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
