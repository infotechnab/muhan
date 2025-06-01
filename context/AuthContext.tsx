import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { makeRedirectUri } from 'expo-auth-session';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import {BASE_API_URL} from '@/constants/ApiConfig';


// Complete the auth session (required for Android)
WebBrowser.maybeCompleteAuthSession();

// --- User & Context Types ---
interface User {
  id: string;
  email: string;
  displayName?: string;
  photoURL?: string;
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
  const [isLoading, setIsLoading] = useState(false);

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
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: authentication.idToken }),
        })
          .then(async (res) => {
            if (!res.ok) throw new Error('Failed to login with backend');
            const data = await res.json();
            setUser({
              id: data.user.id,
              email: data.user.email,
              displayName: data.user.displayName,
            });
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
    setUser({
      id: '2',
      email: 'developer.salyani@gmail.com',
      displayName: 'Salyani Developer',
    });
  };

  // --- Sign Out ---


  const signOut = () => {
    fetch(`${BASE_API_URL}/logout/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to logout');
        setUser(null);
      })
      .catch((error) => {
        console.error('Logout error:', error);
        setUser(null);
      });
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
