import React, { createContext, useState, useEffect, useContext } from 'react';
import * as SecureStore from 'expo-secure-store';
import { loginScanner } from '@/api'; // We will create this API function next

interface Session {
  scannerId: string;
  scannerPassword: any;
}

interface AuthContextType {
  session: Session | null;
  login: (scannerId: string, scannerPassword: any) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadSession = async () => {
      try {
        const sessionJson = await SecureStore.getItemAsync('scannerSession');
        if (sessionJson) {
          setSession(JSON.parse(sessionJson));
        }
      } catch (e) {
        console.error('Failed to load session:', e);
      } finally {
        setIsLoading(false);
      }
    };

    loadSession();
  }, []);

  const login = async (scannerId: string, scannerPassword: any): Promise<boolean> => {
    try {
      setIsLoading(true);
      const result = await loginScanner(scannerId, scannerPassword);
      if (result.ok) {
        const newSession: Session = { scannerId, scannerPassword };
        setSession(newSession);
        await SecureStore.setItemAsync('scannerSession', JSON.stringify(newSession));
        setIsLoading(false);
        return true;
      }
      setIsLoading(false);
      return false;
    } catch (error) {
      console.error('Login failed:', error);
      setIsLoading(false);
      return false;
    }
  };

  const logout = async () => {
    setSession(null);
    await SecureStore.deleteItemAsync('scannerSession');
  };

  return (
    <AuthContext.Provider value={{ session, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use the auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

