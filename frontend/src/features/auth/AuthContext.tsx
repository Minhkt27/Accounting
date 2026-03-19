import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import api from '../../services/api';

interface User {
  id: number;
  username: string;
  full_name: string;
  role: 'ADMIN' | 'CHIEF_ACCOUNTANT' | 'ACCOUNTANT';
  avatar?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  isAdmin: boolean;
  isChiefAccountant: boolean;
  isAccountant: boolean;
  isChiefOrAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUser = async () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const response = await api.get('users/me/');
      setUser(response.data);
    } catch (error) {
      console.error('Failed to fetch user:', error);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  const value = {
    user,
    loading,
    refreshUser: fetchUser,
    isAdmin: user?.role === 'ADMIN',
    isChiefAccountant: user?.role === 'CHIEF_ACCOUNTANT',
    isAccountant: user?.role === 'ACCOUNTANT',
    isChiefOrAdmin: user?.role === 'ADMIN' || user?.role === 'CHIEF_ACCOUNTANT',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
