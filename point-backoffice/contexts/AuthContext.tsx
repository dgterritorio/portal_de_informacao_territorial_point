'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { User } from '@/lib/auth';
import * as KeycloakService from '@/lib/keycloak';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Map Keycloak roles to our User role type
 */
const mapKeycloakRoleToUserRole = (roles: string[]): 'ADMIN' | 'EDITOR' | 'VIEWER' => {
  // Check roles in priority order
  if (roles.includes('ADMIN') || roles.includes('admin')) {
    return 'ADMIN';
  }
  if (roles.includes('EDITOR') || roles.includes('editor')) {
    return 'EDITOR';
  }
  return 'VIEWER';
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Check authentication status on mount
  useEffect(() => {
    const initAuth = async () => {
      // Initialize Keycloak
      try {
        const authenticated = await KeycloakService.initKeycloak(() => {
          const userInfo = KeycloakService.getUserInfo();
          if (userInfo) {
            // Map Keycloak user to our User type
            const mappedUser: User = {
              id: 0, // Keycloak doesn't provide numeric ID
              username: userInfo.username || '',
              email: userInfo.email || '',
              fullName: userInfo.name || '',
              role: mapKeycloakRoleToUserRole(userInfo.roles),
              enabled: true,
            };
            setUser(mappedUser);
            setIsAuthenticated(true);
          }
        });

        if (!authenticated) {
          setIsAuthenticated(false);
        }
      } catch (error) {
        console.error('Keycloak initialization failed:', error);
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (username: string, password: string) => {
    // Redirect to Keycloak login page
    // Note: username and password parameters are ignored for Keycloak
    KeycloakService.login();
  };

  const logout = async () => {
    KeycloakService.logout();
    setUser(null);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

