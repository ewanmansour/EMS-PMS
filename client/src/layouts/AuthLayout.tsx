import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const AuthLayout: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50 dark:bg-dark-950">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="relative flex min-h-screen w-screen items-center justify-center overflow-hidden bg-[#fafcff] p-4 dark:bg-dark-950 font-sans">
      
      {/* Visual background accents */}
      <div className="absolute top-[-20%] left-[-10%] h-[600px] w-[600px] rounded-full bg-brand-200/40 blur-[120px] dark:bg-brand-950/10 pointer-events-none"></div>
      <div className="absolute bottom-[-20%] right-[-10%] h-[600px] w-[600px] rounded-full bg-teal-200/30 blur-[120px] dark:bg-teal-950/5 pointer-events-none"></div>

      {/* Auth Card Frame */}
      <div className="relative z-10 w-full max-w-md animate-fade-in">
        <Outlet />
      </div>

    </div>
  );
};
export default AuthLayout;
