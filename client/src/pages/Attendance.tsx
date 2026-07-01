import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { Clock, Play, Square, Loader2, Calendar, FileSpreadsheet, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';

export const Attendance: React.FC = () => {
  const queryClient = useQueryClient();
  const [time, setTime] = useState(new Date());
  const [page, setPage] = useState(1);

  // Live Clock Update
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Queries
  const { data: statusData, isLoading: loadingStatus } = useQuery({
    queryKey: ['my-attendance-status'],
    queryFn: async () => {
      const res = await api.get('/attendance/my-status');
      return res.data.data;
    }
  });

  const { data: attendanceHistory, isLoading: loadingHistory } = useQuery({
    queryKey: ['attendance-history', page],
    queryFn: async () => {
      const res = await api.get('/attendance', { params: { page, limit: 10 } });
      return res.data.data;
    }
  });

  const { data: todayStats } = useQuery({
    queryKey: ['today-stats'],
    queryFn: async () => {
      const res = await api.get('/attendance/stats');
      return res.data.data.stats;
    }
  });

  const logs = attendanceHistory?.logs || [];
  const totalPages = attendanceHistory?.totalPages || 1;

  // Mutations
  const checkInMutation = useMutation({
    mutationFn: async () => {
      await api.post('/attendance/check-in');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-attendance-status'] });
      queryClient.invalidateQueries({ queryKey: ['attendance-history'] });
      queryClient.invalidateQueries({ queryKey: ['today-stats'] });
      toast.success('Successfully clocked in for the day!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Check-in failed.');
    }
  });

  const checkOutMutation = useMutation({
    mutationFn: async () => {
      await api.post('/attendance/check-out');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-attendance-status'] });
      queryClient.invalidateQueries({ queryKey: ['attendance-history'] });
      queryClient.invalidateQueries({ queryKey: ['today-stats'] });
      toast.success('Successfully clocked out. Have a great evening!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Check-out failed.');
    }
  });

  return (
    <div className="space-y-8">
      
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-800 dark:text-dark-50">Attendance & Shifts</h1>
        <p className="text-xs text-slate-400 dark:text-dark-400 mt-0.5">Clock your daily shifts and view attendance records</p>
      </div>

      {/* Grid: Clock Console & Today Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Clock Console */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800 flex flex-col justify-between items-center text-center">
          <div className="space-y-1">
            <Calendar size={18} className="text-brand-500 mx-auto" />
            <p className="text-xs font-semibold text-slate-500 dark:text-dark-400">
              {time.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>

          {/* Time Dial */}
          <div className="my-6">
            <h2 className="text-4xl font-extrabold text-slate-800 dark:text-dark-50 tracking-wider font-mono">
              {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </h2>
            <div className="mt-1 flex items-center justify-center space-x-1.5 text-[10px] text-slate-400">
              <MapPin size={10} />
              <span>Office Network IP tracked</span>
            </div>
          </div>

          {/* Clock Buttons */}
          <div className="w-full">
            {loadingStatus ? (
              <button disabled className="w-full flex items-center justify-center space-x-2 rounded-xl bg-slate-100 py-3 text-xs font-semibold text-slate-400">
                <Loader2 size={14} className="animate-spin" />
                <span>Synchronizing...</span>
              </button>
            ) : statusData?.checkedOut ? (
              <div className="rounded-xl bg-slate-100 dark:bg-dark-900 py-3 text-center text-xs font-semibold text-slate-500">
                Shift completed for today
              </div>
            ) : statusData?.checkedIn ? (
              <button
                onClick={() => checkOutMutation.mutate()}
                disabled={checkOutMutation.isPending}
                className="w-full flex items-center justify-center space-x-2 rounded-xl bg-red-500 py-3 text-xs font-semibold text-white shadow-lg shadow-red-500/25 hover:bg-red-600 focus:outline-none"
              >
                {checkOutMutation.isPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Square size={14} fill="white" />
                )}
                <span>Check Out (End Shift)</span>
              </button>
            ) : (
              <button
                onClick={() => checkInMutation.mutate()}
                disabled={checkInMutation.isPending}
                className="w-full flex items-center justify-center space-x-2 rounded-xl bg-brand-500 py-3 text-xs font-semibold text-white shadow-lg shadow-brand-500/25 hover:bg-brand-600 focus:outline-none"
              >
                {checkInMutation.isPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Play size={14} fill="white" />
                )}
                <span>Check In (Start Shift)</span>
              </button>
            )}
          </div>
        </div>

        {/* Daily Stats widgets */}
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-6">
          
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800 flex flex-col justify-between">
            <p className="text-xs font-semibold text-slate-400">Present Today</p>
            <h3 className="text-3xl font-extrabold text-emerald-500 mt-2">{todayStats?.totalPresent || 0}</h3>
            <span className="text-[9px] text-slate-400 mt-4">Active and working</span>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800 flex flex-col justify-between">
            <p className="text-xs font-semibold text-slate-400">Late clock-ins</p>
            <h3 className="text-3xl font-extrabold text-amber-500 mt-2">{todayStats?.totalLate || 0}</h3>
            <span className="text-[9px] text-slate-400 mt-4">Arrived after 9:15 AM</span>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800 flex flex-col justify-between">
            <p className="text-xs font-semibold text-slate-400">Absent Today</p>
            <h3 className="text-3xl font-extrabold text-red-500 mt-2">{todayStats?.totalAbsent || 0}</h3>
            <span className="text-[9px] text-slate-400 mt-4">No clock-in detected</span>
          </div>

        </div>

      </div>

      {/* History table */}
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-premium dark:border-dark-800/80 dark:bg-dark-800">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-dark-700/50 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-dark-50">Shift History Log</h3>
          <a
            href={`/api/reports/attendance?format=csv&startDate=${new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()}&endDate=${new Date().toISOString()}`}
            className="text-xs text-brand-500 hover:underline flex items-center gap-1.5"
            download
          >
            <FileSpreadsheet size={14} />
            <span>Export CSV</span>
          </a>
        </div>

        {loadingHistory ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs text-slate-500 dark:text-dark-300">
              <thead className="bg-slate-50 text-[10px] uppercase font-semibold text-slate-700 dark:bg-dark-900 dark:text-dark-400">
                <tr>
                  <th className="px-6 py-4">Employee</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Check In</th>
                  <th className="px-6 py-4">Check Out</th>
                  <th className="px-6 py-4">Hours</th>
                  <th className="px-6 py-4">Overtime</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-dark-700/50">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-slate-400">
                      No shift records logged.
                    </td>
                  </tr>
                ) : (
                  logs.map((log: any) => (
                    <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-dark-900/30">
                      <td className="px-6 py-4 font-semibold text-slate-800 dark:text-dark-50">
                        {log.employee?.firstName} {log.employee?.lastName}
                      </td>
                      <td className="px-6 py-4">
                        {new Date(log.date).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 font-mono">
                        {new Date(log.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-6 py-4 font-mono">
                        {log.checkOut
                          ? new Date(log.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          : 'Active'}
                      </td>
                      <td className="px-6 py-4">{log.workingHours ? `${log.workingHours.toFixed(2)} hrs` : '-'}</td>
                      <td className="px-6 py-4">{log.overtime > 0 ? `${log.overtime.toFixed(2)} hrs` : '-'}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-block px-2 py-0.5 rounded-md text-[9px] font-bold ${
                          log.status === 'Present' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400' :
                          log.status === 'Late' ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400' :
                          'bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400'
                        }`}>
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};
export default Attendance;
