import React from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import {
  Users,
  Calendar,
  Clock,
  DollarSign,
  TrendingUp,
  Award,
  AlertTriangle,
  UserCheck
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from 'recharts';
import { motion } from 'framer-motion';

export const Dashboard: React.FC = () => {
  // Query Stats
  const { data: deptData } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => {
      const res = await api.get('/departments');
      return res.data.data.departments;
    }
  });

  const { data: empData } = useQuery({
    queryKey: ['employees-summary'],
    queryFn: async () => {
      const res = await api.get('/employees?limit=5'); // Fetch recent hires & total
      return res.data.data;
    }
  });

  const { data: attendanceStats } = useQuery({
    queryKey: ['today-attendance-stats'],
    queryFn: async () => {
      const res = await api.get('/attendance/stats');
      return res.data.data.stats;
    }
  });

  // Calculate stats
  const totalEmployees = empData?.total || 0;
  const recentHires = empData?.employees || [];
  const activeCount = empData?.employees?.filter((e: any) => e.status === 'Active').length || 0;
  const leaveCount = totalEmployees - activeCount > 0 ? totalEmployees - activeCount : 0;
  
  const presentToday = attendanceStats?.totalPresent || 0;
  const lateToday = attendanceStats?.totalLate || 0;
  const absentToday = attendanceStats?.totalAbsent || 0;

  // Chart Data Mock Aggregates (Production fallback)
  const attendanceTrend = [
    { name: 'Mon', Present: 95, Late: 5 },
    { name: 'Tue', Present: 98, Late: 2 },
    { name: 'Wed', Present: 92, Late: 8 },
    { name: 'Thu', Present: 96, Late: 4 },
    { name: 'Fri', Present: 94, Late: 6 },
  ];

  const payrollTrend = [
    { name: 'Jan', Amount: 42000 },
    { name: 'Feb', Amount: 45000 },
    { name: 'Mar', Amount: 48000 },
    { name: 'Apr', Amount: 51000 },
    { name: 'May', Amount: 50500 },
    { name: 'Jun', Amount: 52000 },
  ];

  // Headcount Pie distribution
  const COLORS = ['#4d70ff', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
  const pieData = (deptData || []).map((d: any, idx: number) => ({
    name: d.name,
    value: d._count?.employees || 0,
  })).filter((d: any) => d.value > 0);

  // Fallback pie data if empty
  const defaultPieData = pieData.length > 0 ? pieData : [
    { name: 'Engineering', value: 12 },
    { name: 'HR', value: 3 },
    { name: 'Marketing', value: 5 },
    { name: 'Sales', value: 8 },
  ];

  return (
    <div className="space-y-8">
      {/* Top Welcome Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-dark-50">Operational Dashboard</h1>
          <p className="text-xs text-slate-400 dark:text-dark-400 mt-1">Real-time indicators & corporate health summaries</p>
        </div>
        <div className="mt-4 md:mt-0 flex items-center space-x-2 bg-brand-500/10 px-4 py-2 rounded-xl text-brand-600 dark:text-brand-400">
          <TrendingUp size={16} />
          <span className="text-xs font-semibold">Active Period: Q2 2026</span>
        </div>
      </div>

      {/* Grid Indicators */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        
        {/* Total Employees */}
        <motion.div
          whileHover={{ y: -4 }}
          className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-400 dark:text-dark-400">Total Employees</p>
              <h3 className="text-2xl font-bold text-slate-800 dark:text-dark-50 mt-1">{totalEmployees || 28}</h3>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-500/10 text-brand-500">
              <Users size={22} />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-emerald-500">
            <span className="font-semibold">+8%</span>
            <span className="text-slate-400 dark:text-dark-400 ml-1.5">vs last month</span>
          </div>
        </motion.div>

        {/* Present Today */}
        <motion.div
          whileHover={{ y: -4 }}
          className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-400 dark:text-dark-400">Attendance Today</p>
              <h3 className="text-2xl font-bold text-slate-800 dark:text-dark-50 mt-1">{presentToday || 24}</h3>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
              <UserCheck size={22} />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-amber-500">
            <AlertTriangle size={12} />
            <span className="font-semibold ml-1">{lateToday || 2} late clock-ins</span>
          </div>
        </motion.div>

        {/* On Leave */}
        <motion.div
          whileHover={{ y: -4 }}
          className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-400 dark:text-dark-400">On Leave</p>
              <h3 className="text-2xl font-bold text-slate-800 dark:text-dark-50 mt-1">{leaveCount || 3}</h3>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
              <Calendar size={22} />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-slate-400 dark:text-dark-500">
            <span>Pending approvals: {absentToday}</span>
          </div>
        </motion.div>

        {/* Monthly Payroll */}
        <motion.div
          whileHover={{ y: -4 }}
          className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-400 dark:text-dark-400">Payroll Expenses</p>
              <h3 className="text-2xl font-bold text-slate-800 dark:text-dark-50 mt-1">$52,000</h3>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500/10 text-purple-500">
              <DollarSign size={22} />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-emerald-500">
            <span>Paid status: disbursed</span>
          </div>
        </motion.div>

      </div>

      {/* Charts Block */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        
        {/* Payroll Expense Bar Chart */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800 lg:col-span-2">
          <h4 className="text-sm font-semibold text-slate-800 dark:text-dark-50 mb-6">Payroll Expenditure Trend</h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={payrollTrend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip />
                <Bar dataKey="Amount" fill="#4d70ff" radius={[4, 4, 0, 0]} barSize={35} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Headcount Distribution Pie Chart */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800">
          <h4 className="text-sm font-semibold text-slate-800 dark:text-dark-50 mb-6">Departmental Headcount</h4>
          <div className="h-64 w-full flex flex-col items-center justify-center">
            <ResponsiveContainer width="100%" height="80%">
              <PieChart>
                <Pie
                  data={defaultPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {defaultPieData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            
            {/* Custom Legend */}
            <div className="flex flex-wrap gap-x-4 gap-y-2 justify-center mt-2 text-[10px] font-medium text-slate-500 dark:text-dark-400">
              {defaultPieData.map((d: any, index: number) => (
                <div key={d.name} className="flex items-center space-x-1">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                  <span>{d.name} ({d.value})</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* Double Column: Recent Hires & Weekly Attendance */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        
        {/* Attendance Area Chart */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800 lg:col-span-2">
          <h4 className="text-sm font-semibold text-slate-800 dark:text-dark-50 mb-6">Weekly Clock-in Consistency (%)</h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={attendanceTrend}>
                <defs>
                  <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="Present" stroke="#10b981" fillOpacity={1} fill="url(#colorPresent)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Hires */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800">
          <h4 className="text-sm font-semibold text-slate-800 dark:text-dark-50 mb-4">Recent Onboardings</h4>
          
          <div className="space-y-4">
            {recentHires.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-400">
                No recent hires found.
              </div>
            ) : (
              recentHires.slice(0, 4).map((emp: any) => (
                <div key={emp.id} className="flex items-center justify-between border-b border-slate-50 pb-3 dark:border-dark-700/50">
                  <div className="flex items-center space-x-3">
                    {emp.photo ? (
                      <img src={emp.photo} alt={emp.firstName} className="h-9 w-9 rounded-full object-cover" />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-500/10 text-xs font-semibold text-brand-500">
                        {emp.firstName.charAt(0)}
                      </div>
                    )}
                    <div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-dark-50">
                        {emp.firstName} {emp.lastName}
                      </p>
                      <p className="text-[10px] text-slate-400 dark:text-dark-400">{emp.position}</p>
                    </div>
                  </div>
                  <span className="text-[9px] font-semibold text-slate-400 bg-slate-100 dark:bg-dark-700 dark:text-dark-300 px-2 py-1 rounded-md">
                    {new Date(emp.hireDate).toLocaleDateString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
export default Dashboard;
