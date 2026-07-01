import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  Building2,
  Clock,
  CalendarDays,
  Wallet,
  ScrollText,
  Settings,
  ShieldAlert,
  FolderKanban
} from 'lucide-react';

interface SidebarItem {
  name: string;
  path: string;
  icon: React.ComponentType<any>;
  roles?: string[]; // Allowed roles. If empty, everyone can see
  permission?: string; // Optional specific permission
}

export const Sidebar: React.FC = () => {
  const { user } = useAuth();
  const userRole = user?.role || 'Employee';

  const menuItems: SidebarItem[] = [
    {
      name: 'Dashboard',
      path: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      name: 'Employees',
      path: '/employees',
      icon: Users,
      roles: ['Super Admin', 'HR', 'Manager'],
    },
    {
      name: 'Departments',
      path: '/departments',
      icon: Building2,
      roles: ['Super Admin', 'HR', 'Manager'],
    },
    {
      name: 'Attendance',
      path: '/attendance',
      icon: Clock,
    },
    {
      name: 'Projects',
      path: '/projects',
      icon: FolderKanban,
    },
    {
      name: 'Leave Management',
      path: '/leaves',
      icon: CalendarDays,
    },
    {
      name: 'Payroll',
      path: '/payroll',
      icon: Wallet,
    },
    {
      name: 'Activity Logs',
      path: '/logs',
      icon: ScrollText,
      roles: ['Super Admin'],
    },
    {
      name: 'Settings',
      path: '/settings',
      icon: Settings,
      roles: ['Super Admin', 'HR'],
    },
  ];

  // Filter items matching user roles
  const filteredItems = menuItems.filter((item) => {
    if (!item.roles) return true;
    return item.roles.includes(userRole);
  });

  return (
    <aside className="fixed bottom-0 top-0 left-0 z-20 flex w-64 flex-col border-r border-slate-200/80 bg-white dark:border-dark-800/80 dark:bg-dark-950">
      
      {/* Sidebar Header (Brand/Logo) */}
      <div className="flex h-16 items-center px-6 border-b border-slate-200/80 dark:border-dark-800/80">
        <div className="flex items-center space-x-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white shadow-lg shadow-brand-500/30">
            <ShieldAlert size={20} className="animate-pulse" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-800 dark:text-dark-50 leading-tight">EMS PORTAL</h1>
            <p className="text-[10px] text-slate-400 dark:text-dark-400">Enterprise HR Management</p>
          </div>
        </div>
      </div>

      {/* Nav List */}
      <nav className="flex-1 space-y-1.5 px-4 py-6 overflow-y-auto">
        {filteredItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center space-x-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/25 dark:shadow-brand-500/10'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700 dark:text-dark-400 dark:hover:bg-dark-900/60 dark:hover:text-dark-200'
                }`
              }
            >
              <Icon size={18} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Sidebar Footer info */}
      <div className="p-4 border-t border-slate-200/80 dark:border-dark-800/80 bg-slate-50/50 dark:bg-dark-900/10 text-center">
        <p className="text-[10px] text-slate-400 dark:text-dark-500">
          Powered by Antigravity v1.0
        </p>
      </div>

    </aside>
  );
};
export default Sidebar;
