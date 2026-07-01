import React, { createContext, useContext, useEffect, useState } from 'react';
import api, { setAccessToken } from '../services/api';
import toast from 'react-hot-toast';

interface EmployeeSummary {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  photo: string | null;
}

interface User {
  id: string;
  email: string;
  role: string;
  permissions: string[];
  employeeDetails: EmployeeSummary | null;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const verifySession = async () => {
    try {
      // 1. Silent token refresh attempt to retrieve access token
      const refreshResponse = await api.post('/auth/refresh');
      const { accessToken } = refreshResponse.data.data;
      setAccessToken(accessToken);

      // 2. Fetch employee/user profile
      const userProfile = await api.get('/auth/me');
      // Wait, getMe returns the user details. We also want details like role and employeeDetails.
      // In AuthController, getMe returns user which contains decode payload.
      // For full details, let's load /auth/me or verify user payload is complete.
      // Let's check how AuthController.login returns user: { id, email, role, permissions, employeeDetails }
      // Our /auth/me returns { id, email, role, permissions }.
      // If employeeDetails is needed, we fetch /employees/me/profile.
      
      const payloadUser = userProfile.data.data.user;
      
      // Let's get employee profile as well
      try {
        const empResponse = await api.get('/employees/me/profile');
        const emp = empResponse.data.data.employee;
        setUser({
          id: payloadUser.userId,
          email: payloadUser.email,
          role: payloadUser.role,
          permissions: payloadUser.permissions,
          employeeDetails: {
            id: emp.id,
            employeeId: emp.employeeId,
            firstName: emp.firstName,
            lastName: emp.lastName,
            photo: emp.photo,
          }
        });
      } catch {
        // Fallback if no employee profile exists (like super admin without a linked employee yet)
        setUser({
          id: payloadUser.userId,
          email: payloadUser.email,
          role: payloadUser.role,
          permissions: payloadUser.permissions,
          employeeDetails: null,
        });
      }
    } catch (error) {
      // Clear token if refresh fails
      setAccessToken('');
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    verifySession();
  }, []);

  const login = async (email: string, password: string, rememberMe: boolean) => {
    setIsLoading(true);
    try {
      const response = await api.post('/auth/login', { email, password, rememberMe });
      const { accessToken, user: loggedUser } = response.data.data;
      
      setAccessToken(accessToken);
      setUser(loggedUser);
      toast.success('Logged in successfully!');
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Login failed. Please check your credentials.';
      toast.error(msg);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Logout error', error);
    } finally {
      setAccessToken('');
      setUser(null);
      setIsLoading(false);
      toast.success('Logged out successfully.');
    }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
