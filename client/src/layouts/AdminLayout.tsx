import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import useSocket from '../hooks/useSocket';

export const AdminLayout: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  
  // Connect to real-time notification socket when authenticated
  useSocket();

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50 dark:bg-dark-950">
        <div className="flex flex-col items-center space-y-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
          <p className="text-sm font-semibold text-slate-500 dark:text-dark-400">Loading EMS Portal...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen w-full bg-slate-50 dark:bg-dark-900 flex">
      {/* Fixed Sidebar */}
      <Sidebar />

      {/* Main panel */}
      <div className="flex-1 pl-64 flex flex-col min-h-screen">
        <Header />
        
        <main className="flex-grow p-8 max-w-7xl w-full mx-auto animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
export default AdminLayout;
