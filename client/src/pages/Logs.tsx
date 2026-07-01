import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { ScrollText, Search, Loader2, ChevronLeft, ChevronRight, Eye } from 'lucide-react';

export const Logs: React.FC = () => {
  const [page, setPage] = useState(1);
  const [tableFilter, setTableFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  // Queries
  const { data: logsData, isLoading } = useQuery({
    queryKey: ['activity-logs', page, tableFilter, actionFilter],
    queryFn: async () => {
      const res = await api.get('/logs', {
        params: {
          page,
          limit: 15,
          table: tableFilter || undefined,
          action: actionFilter || undefined,
        }
      });
      return res.data.data;
    }
  });

  const logs = logsData?.logs || [];
  const totalPages = logsData?.totalPages || 1;

  const toggleExpandLog = (id: string) => {
    setExpandedLogId(prev => (prev === id ? null : id));
  };

  const formatJson = (val: string | null) => {
    if (!val) return '-';
    try {
      const parsed = JSON.parse(val);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return val;
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-800 dark:text-dark-50">System Activity Audit Log</h1>
        <p className="text-xs text-slate-400 dark:text-dark-400 mt-0.5">Chronological record of mutating database operations and authentication events</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 rounded-xl border border-slate-200/80 bg-white p-4 shadow-premium dark:border-dark-800/80 dark:bg-dark-800 text-xs">
        
        {/* Table filter */}
        <div className="flex-1">
          <label className="font-semibold text-slate-500 dark:text-dark-400">Target Table</label>
          <select
            value={tableFilter}
            onChange={(e) => { setTableFilter(e.target.value); setPage(1); }}
            className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-300"
          >
            <option value="">All Tables</option>
            <option value="users">Users</option>
            <option value="employees">Employees</option>
            <option value="departments">Departments</option>
            <option value="attendance">Attendance</option>
            <option value="leave_requests">Leave Requests</option>
            <option value="payrolls">Payrolls</option>
            <option value="documents">Documents</option>
            <option value="settings">Settings</option>
          </select>
        </div>

        {/* Action filter */}
        <div className="flex-1">
          <label className="font-semibold text-slate-500 dark:text-dark-400">Action Group</label>
          <select
            value={actionFilter}
            onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
            className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-300"
          >
            <option value="">All Actions</option>
            <option value="LOGIN">User Login</option>
            <option value="LOGOUT">User Logout</option>
            <option value="CLOCK_IN">Shift Check In</option>
            <option value="CLOCK_OUT">Shift Check Out</option>
            <option value="CREATE_EMPLOYEE">Register Employee</option>
            <option value="UPDATE_EMPLOYEE">Update Employee</option>
            <option value="DELETE_EMPLOYEE">Remove Employee</option>
            <option value="GENERATE_PAYROLL">Calculate Payroll</option>
            <option value="UPDATE_PAYROLL_ENTRY">Adjust Payroll</option>
            <option value="SUBMIT_LEAVE_REQUEST">Submit Leave</option>
            <option value="MANAGER_LEAVE_APPROVED">Manager Approval</option>
            <option value="MANAGER_LEAVE_REJECTED">Manager Rejection</option>
            <option value="HR_LEAVE_APPROVED">HR Validation</option>
            <option value="HR_LEAVE_REJECTED">HR Rejection</option>
            <option value="UPDATE_SETTINGS">Modify Settings</option>
          </select>
        </div>

      </div>

      {/* Logs Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-premium dark:border-dark-800/80 dark:bg-dark-800">
        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs text-slate-500 dark:text-dark-300">
              <thead className="bg-slate-50 text-[10px] uppercase font-semibold text-slate-700 dark:bg-dark-900 dark:text-dark-400">
                <tr>
                  <th className="px-6 py-4">Timestamp</th>
                  <th className="px-6 py-4">User</th>
                  <th className="px-6 py-4">Action</th>
                  <th className="px-6 py-4">Table</th>
                  <th className="px-6 py-4">Record ID</th>
                  <th className="px-6 py-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-dark-700/50">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-slate-400">
                      No logs matching filters.
                    </td>
                  </tr>
                ) : (
                  logs.map((log: any) => (
                    <React.Fragment key={log.id}>
                      <tr className="hover:bg-slate-50/50 dark:hover:bg-dark-900/30">
                        <td className="px-6 py-4 text-slate-400 font-mono">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 font-semibold text-slate-800 dark:text-dark-50">
                          {log.user?.email || 'System / Mock'}
                        </td>
                        <td className="px-6 py-4">
                          <span className="bg-slate-100 dark:bg-dark-900 px-2 py-0.5 rounded-md font-bold text-[9px] text-slate-600 dark:text-dark-400">
                            {log.action}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-mono text-[10px]">{log.table}</td>
                        <td className="px-6 py-4 font-mono text-[10px] text-slate-400 truncate max-w-[120px]" title={log.recordId}>
                          {log.recordId || '-'}
                        </td>
                        <td className="px-6 py-4 text-right">
                          {(log.previousValue || log.newValue) ? (
                            <button
                              onClick={() => toggleExpandLog(log.id)}
                              className="text-brand-500 hover:underline flex items-center gap-1 ml-auto"
                            >
                              <Eye size={12} />
                              <span>{expandedLogId === log.id ? 'Hide' : 'Inspect'}</span>
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400">No delta</span>
                          )}
                        </td>
                      </tr>
                      {expandedLogId === log.id && (
                        <tr>
                          <td colSpan={6} className="bg-slate-50/50 dark:bg-dark-900/30 px-8 py-4 border-y border-slate-100 dark:border-dark-700">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-[10px] font-mono leading-relaxed">
                              
                              {/* Left column: Previous state */}
                              <div className="p-3 bg-white border border-slate-100 rounded-lg dark:bg-dark-800 dark:border-dark-700 overflow-x-auto max-h-56">
                                <p className="text-[9px] font-semibold text-slate-400 mb-2">// ORIGINAL RECORD STATE</p>
                                <pre className="text-red-500">{formatJson(log.previousValue)}</pre>
                              </div>

                              {/* Right column: Updated state */}
                              <div className="p-3 bg-white border border-slate-100 rounded-lg dark:bg-dark-800 dark:border-dark-700 overflow-x-auto max-h-56">
                                <p className="text-[9px] font-semibold text-slate-400 mb-2">// UPDATED RECORD STATE</p>
                                <pre className="text-emerald-500">{formatJson(log.newValue)}</pre>
                              </div>

                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Paginator */}
        <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4 dark:border-dark-700/50 text-xs">
          <span className="text-[10px] text-slate-400">Page {page} of {totalPages}</span>
          <div className="flex space-x-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage(prev => Math.max(prev - 1, 1))}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-500 disabled:opacity-50 hover:bg-slate-50 dark:border-dark-700 dark:hover:bg-dark-900"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-500 disabled:opacity-50 hover:bg-slate-50 dark:border-dark-700 dark:hover:bg-dark-900"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};
export default Logs;
