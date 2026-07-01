import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { Sun, Moon, Bell, LogOut, User, Check, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const Header: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const queryClient = useQueryClient();

  // Fetch notifications
  const { data: notificationsData, refetch: refetchNotifications } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await api.get('/notifications');
      return res.data.data;
    },
    enabled: !!user,
  });

  const notifications = notificationsData?.notifications || [];
  const unreadCount = notificationsData?.unreadCount || 0;

  // Mark all read mutation
  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      await api.put('/notifications/read-all');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  // Mark single read mutation
  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.put(`/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const handleLogout = () => {
    logout();
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200/80 bg-white/70 px-6 backdrop-blur-md dark:border-dark-800/80 dark:bg-dark-900/70">
      
      {/* Search Bar / Welcome Header */}
      <div className="flex items-center">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-dark-50">
          Welcome back, <span className="text-brand-500">{user?.employeeDetails?.firstName || 'User'}</span>
        </h2>
      </div>

      {/* Action Items */}
      <div className="flex items-center space-x-4">
        
        {/* Dark Mode Toggle */}
        <button
          onClick={toggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700 dark:border-dark-800 dark:bg-dark-900 dark:text-dark-400 dark:hover:bg-dark-800 dark:hover:text-dark-200"
          title="Toggle Dark Mode"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Notifications Icon and Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowProfileMenu(false);
            }}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700 dark:border-dark-800 dark:bg-dark-900 dark:text-dark-400 dark:hover:bg-dark-800 dark:hover:text-dark-200"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-white dark:ring-dark-900 animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {showNotifications && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200/80 bg-white/95 p-2 shadow-premium backdrop-blur-md dark:border-dark-800/80 dark:bg-dark-800/95 dark:shadow-premium-dark"
              >
                <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 dark:border-dark-700">
                  <span className="font-semibold text-slate-800 dark:text-dark-50 text-sm">Notifications</span>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => refetchNotifications()}
                      className="text-xs text-brand-500 hover:underline flex items-center gap-1"
                      title="Refresh"
                    >
                      <RefreshCw size={10} />
                    </button>
                    {unreadCount > 0 && (
                      <button
                        onClick={() => markAllReadMutation.mutate()}
                        className="text-xs text-brand-500 hover:underline flex items-center gap-1"
                      >
                        <Check size={12} /> Mark all read
                      </button>
                    )}
                  </div>
                </div>

                <div className="max-h-64 overflow-y-auto py-1">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400 dark:text-dark-400">
                      No notifications yet.
                    </div>
                  ) : (
                    notifications.map((notif: any) => (
                      <div
                        key={notif.id}
                        onClick={() => !notif.isRead && markReadMutation.mutate(notif.id)}
                        className={`flex flex-col rounded-lg p-2.5 hover:bg-slate-50 dark:hover:bg-dark-700/50 cursor-pointer ${
                          !notif.isRead ? 'bg-brand-50/40 dark:bg-brand-950/10' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`text-xs ${!notif.isRead ? 'font-semibold text-slate-800 dark:text-dark-50' : 'text-slate-600 dark:text-dark-300'}`}>
                            {notif.title}
                          </span>
                          {!notif.isRead && (
                            <span className="h-1.5 w-1.5 rounded-full bg-brand-500"></span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-dark-400 mt-0.5 leading-relaxed">
                          {notif.message}
                        </p>
                        <span className="text-[9px] text-slate-400 dark:text-dark-500 mt-1">
                          {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* User Profile Action Menu */}
        <div className="relative">
          <button
            onClick={() => {
              setShowProfileMenu(!showProfileMenu);
              setShowNotifications(false);
            }}
            className="flex items-center space-x-2 p-1 rounded-full hover:bg-slate-100 dark:hover:bg-dark-800"
          >
            {user?.employeeDetails?.photo ? (
              <img
                src={user.employeeDetails.photo}
                alt="Profile"
                className="h-8 w-8 rounded-full object-cover ring-1 ring-slate-200 dark:ring-dark-700"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-500 text-sm font-semibold text-white">
                {user?.employeeDetails?.firstName?.charAt(0) || user?.email?.charAt(0).toUpperCase()}
              </div>
            )}
          </button>

          <AnimatePresence>
            {showProfileMenu && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-200/80 bg-white/95 p-1.5 shadow-premium backdrop-blur-md dark:border-dark-800/80 dark:bg-dark-800/95 dark:shadow-premium-dark"
              >
                <div className="px-3 py-2 border-b border-slate-100 dark:border-dark-700">
                  <p className="text-xs font-semibold text-slate-800 dark:text-dark-50 truncate">
                    {user?.employeeDetails ? `${user.employeeDetails.firstName} ${user.employeeDetails.lastName}` : 'Administrator'}
                  </p>
                  <p className="text-[10px] text-slate-400 dark:text-dark-400 truncate">{user?.email}</p>
                </div>
                
                <div className="py-1">
                  <a
                    href="/dashboard" // Redirect back to profile page or setting
                    className="flex w-full items-center space-x-2 rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-slate-50 dark:text-dark-300 dark:hover:bg-dark-700/50"
                  >
                    <User size={14} />
                    <span>My Dashboard</span>
                  </a>
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center space-x-2 rounded-lg px-3 py-2 text-xs text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/20"
                  >
                    <LogOut size={14} />
                    <span>Log Out</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>
    </header>
  );
};
export default Header;
