import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { makeRedirectUri } from 'expo-auth-session';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import {BASE_API_URL} from '@/constants/ApiConfig';
import {authHeaders, clearSession, loadSession, saveSession} from '@/lib/session';


// Complete the auth session (required for Android)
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

  // 👇 Handles redirect URI for Expo Go and standalone apps
  const redirectUri = makeRedirectUri({ useProxy: true } as any);

  // console.log("Redirect URI:", redirectUri);

  // --- Configure Google OAuth ---
  const [request, response, promptAsync] = Google.useAuthRequest({
    clientId: '907397406107-2i20os3j19derkdp8a4jl6a8uv7apjd2.apps.googleusercontent.com',
    androidClientId: '907397406107-21gl5qf9bo2ab1lb6mc25lfud0iofuh4.apps.googleusercontent.com',
    webClientId: '907397406107-2i20os3j19derkdp8a4jl6a8uv7apjd2.apps.googleusercontent.com',
    redirectUri,
  });

  // --- Handle Google Login Response ---

  useEffect(() => {
    if (response?.type === 'success') {
      const { authentication } = response;
      if (authentication?.idToken) {
        setIsLoading(true);
        fetch(`${BASE_API_URL}/loginWithGoogle`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ idToken: authentication.idToken }),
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
            console.error('Backend login error:', error);
            setUser(null);
          })
          .finally(() => setIsLoading(false));
      }
    }
  }, [response]);


  // --- Sign In with Google ---
  const signInWithGoogle = async () => {
    setIsLoading(true);
    try {
      await promptAsync();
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
