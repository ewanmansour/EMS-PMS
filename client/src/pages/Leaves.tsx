import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  CalendarDays,
  Plus,
  Check,
  X,
  Clock,
  ThumbsUp,
  ThumbsDown,
  Loader2,
  FileText,
  AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

const leaveRequestSchema = z.object({
  type: z.enum(['Annual', 'Sick', 'Emergency', 'Unpaid']),
  startDate: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid start date'),
  endDate: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid end date'),
  reason: z.string().min(5, 'Reason must be at least 5 characters long'),
});

type LeaveRequestValues = z.infer<typeof leaveRequestSchema>;

export const Leaves: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'my-leaves' | 'manager-approvals' | 'hr-approvals'>('my-leaves');
  const [showAddModal, setShowAddModal] = useState(false);
  const [rejectionModalId, setRejectionModalId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isHrRejection, setIsHrRejection] = useState(false);

  const isManagerOrAdmin = user?.role === 'Manager' || user?.role === 'HR' || user?.role === 'Super Admin';
  const isHrOrAdmin = user?.role === 'HR' || user?.role === 'Super Admin';

  // Forms
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LeaveRequestValues>({
    resolver: zodResolver(leaveRequestSchema),
  });

  // Queries
  const { data: myLeaves, isLoading: loadingMyLeaves } = useQuery({
    queryKey: ['my-leaves'],
    queryFn: async () => {
      // Find my employee details
      if (!user?.employeeDetails?.id) return [];
      const res = await api.get('/leaves', { params: { employeeId: user.employeeDetails.id } });
      return res.data.data.leaves;
    },
    enabled: !!user?.employeeDetails?.id,
  });

  const { data: managerPending, isLoading: loadingManagerPending } = useQuery({
    queryKey: ['manager-pending'],
    queryFn: async () => {
      // Fetch leaves pending manager decision for this manager's team
      if (!user?.employeeDetails?.id) return [];
      const res = await api.get('/leaves', {
        params: {
          status: 'Pending_Manager',
          managerId: user.employeeDetails.id,
        }
      });
      return res.data.data.leaves;
    },
    enabled: isManagerOrAdmin && !!user?.employeeDetails?.id,
  });

  const { data: hrPending, isLoading: loadingHrPending } = useQuery({
    queryKey: ['hr-pending'],
    queryFn: async () => {
      // Fetch leaves pending HR validation
      const res = await api.get('/leaves', { params: { status: 'Pending_HR' } });
      return res.data.data.leaves;
    },
    enabled: isHrOrAdmin,
  });

  // Submit Leave Request Mutation
  const requestMutation = useMutation({
    mutationFn: async (values: LeaveRequestValues) => {
      await api.post('/leaves/request', values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-leaves'] });
      toast.success('Leave request submitted!');
      setShowAddModal(false);
      reset();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Submission failed.');
    }
  });

  // Process Decisions Mutations
  const managerDecisionMutation = useMutation({
    mutationFn: async ({ id, decision, reason }: { id: string; decision: 'Approved' | 'Rejected'; reason?: string }) => {
      await api.post(`/leaves/${id}/decide-manager`, { decision, rejectionReason: reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['manager-pending'] });
      queryClient.invalidateQueries({ queryKey: ['my-leaves'] });
      toast.success('Manager decision processed.');
      setRejectionModalId(null);
      setRejectionReason('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Decision failed.');
    }
  });

  const hrDecisionMutation = useMutation({
    mutationFn: async ({ id, decision, reason }: { id: string; decision: 'Approved' | 'Rejected'; reason?: string }) => {
      await api.post(`/leaves/${id}/decide-hr`, { decision, rejectionReason: reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hr-pending'] });
      queryClient.invalidateQueries({ queryKey: ['my-leaves'] });
      toast.success('HR decision processed.');
      setRejectionModalId(null);
      setRejectionReason('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Decision failed.');
    }
  });

  const handleDecision = (id: string, decision: 'Approved' | 'Rejected', stage: 'manager' | 'hr') => {
    if (decision === 'Rejected') {
      setIsHrRejection(stage === 'hr');
      setRejectionModalId(id);
    } else {
      if (stage === 'manager') {
        managerDecisionMutation.mutate({ id, decision: 'Approved' });
      } else {
        hrDecisionMutation.mutate({ id, decision: 'Approved' });
      }
    }
  };

  const handleRejectSubmit = () => {
    if (!rejectionReason.trim()) {
      toast.error('Rejection reason is required.');
      return;
    }

    if (isHrRejection) {
      hrDecisionMutation.mutate({ id: rejectionModalId!, decision: 'Rejected', reason: rejectionReason });
    } else {
      managerDecisionMutation.mutate({ id: rejectionModalId!, decision: 'Rejected', reason: rejectionReason });
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Approved':
        return 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400';
      case 'Rejected':
        return 'bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400';
      case 'Pending_Manager':
        return 'bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400';
      case 'Pending_HR':
        return 'bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400';
      default:
        return 'bg-slate-50 text-slate-600';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800 dark:text-dark-50">Leave Management</h1>
          <p className="text-xs text-slate-400 dark:text-dark-400 mt-0.5">Submit leave requests and process approvals</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center space-x-2 rounded-xl bg-brand-500 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-brand-500/25 hover:bg-brand-600 dark:shadow-brand-500/10"
        >
          <Plus size={16} />
          <span>Request Leave</span>
        </button>
      </div>

      {/* Tabs Menu */}
      <div className="flex border-b border-slate-200 dark:border-dark-850">
        <button
          onClick={() => setActiveTab('my-leaves')}
          className={`px-4 py-2 text-xs font-semibold border-b-2 outline-none transition-all ${
            activeTab === 'my-leaves'
              ? 'border-brand-500 text-brand-500'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-dark-200'
          }`}
        >
          My Requests
        </button>

        {isManagerOrAdmin && (
          <button
            onClick={() => setActiveTab('manager-approvals')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 outline-none transition-all ${
              activeTab === 'manager-approvals'
                ? 'border-brand-500 text-brand-500'
                : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-dark-200'
            }`}
          >
            Team Approvals ({managerPending?.length || 0})
          </button>
        )}

        {isHrOrAdmin && (
          <button
            onClick={() => setActiveTab('hr-approvals')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 outline-none transition-all ${
              activeTab === 'hr-approvals'
                ? 'border-brand-500 text-brand-500'
                : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-dark-200'
            }`}
          >
            HR Validation ({hrPending?.length || 0})
          </button>
        )}
      </div>

      {/* Tab Contents */}
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-premium dark:border-dark-800/80 dark:bg-dark-800">
        
        {/* Tab 1: My Leaves */}
        {activeTab === 'my-leaves' && (
          <>
            {loadingMyLeaves ? (
              <div className="flex justify-center items-center py-20">
                <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs text-slate-500 dark:text-dark-300">
                  <thead className="bg-slate-50 text-[10px] uppercase font-semibold text-slate-700 dark:bg-dark-900 dark:text-dark-400">
                    <tr>
                      <th className="px-6 py-4">Type</th>
                      <th className="px-6 py-4">Start Date</th>
                      <th className="px-6 py-4">End Date</th>
                      <th className="px-6 py-4">Reason</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Rejection Comment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-dark-700/50">
                    {(myLeaves || []).length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-12 text-slate-400">
                          No leave requests submitted yet.
                        </td>
                      </tr>
                    ) : (
                      myLeaves.map((lv: any) => (
                        <tr key={lv.id} className="hover:bg-slate-50/50 dark:hover:bg-dark-900/30">
                          <td className="px-6 py-4 font-semibold text-slate-800 dark:text-dark-50">{lv.type}</td>
                          <td className="px-6 py-4">{new Date(lv.startDate).toLocaleDateString()}</td>
                          <td className="px-6 py-4">{new Date(lv.endDate).toLocaleDateString()}</td>
                          <td className="px-6 py-4 truncate max-w-[200px]" title={lv.reason}>{lv.reason}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-block px-2 py-0.5 rounded-md text-[9px] font-bold ${getStatusStyle(lv.status)}`}>
                              {lv.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-red-500 font-medium italic">{lv.rejectionReason || '-'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* Tab 2: Manager Approvals */}
        {activeTab === 'manager-approvals' && (
          <>
            {loadingManagerPending ? (
              <div className="flex justify-center items-center py-20">
                <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs text-slate-500 dark:text-dark-300">
                  <thead className="bg-slate-50 text-[10px] uppercase font-semibold text-slate-700 dark:bg-dark-900 dark:text-dark-400">
                    <tr>
                      <th className="px-6 py-4">Employee</th>
                      <th className="px-6 py-4">Type</th>
                      <th className="px-6 py-4">Start Date</th>
                      <th className="px-6 py-4">End Date</th>
                      <th className="px-6 py-4">Reason</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-dark-700/50">
                    {(managerPending || []).length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-12 text-slate-400">
                          No pending team leaves to process.
                        </td>
                      </tr>
                    ) : (
                      managerPending.map((lv: any) => (
                        <tr key={lv.id} className="hover:bg-slate-50/50 dark:hover:bg-dark-900/30">
                          <td className="px-6 py-4 font-semibold text-slate-800 dark:text-dark-50">
                            {lv.employee?.firstName} {lv.employee?.lastName}
                          </td>
                          <td className="px-6 py-4 font-medium">{lv.type}</td>
                          <td className="px-6 py-4">{new Date(lv.startDate).toLocaleDateString()}</td>
                          <td className="px-6 py-4">{new Date(lv.endDate).toLocaleDateString()}</td>
                          <td className="px-6 py-4 truncate max-w-[200px]" title={lv.reason}>{lv.reason}</td>
                          <td className="px-6 py-4 text-right space-x-2">
                            <button
                              onClick={() => handleDecision(lv.id, 'Approved', 'manager')}
                              className="p-1 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400"
                              title="Approve"
                            >
                              <Check size={14} />
                            </button>
                            <button
                              onClick={() => handleDecision(lv.id, 'Rejected', 'manager')}
                              className="p-1 rounded bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-950/20 dark:text-red-400"
                              title="Reject"
                            >
                              <X size={14} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* Tab 3: HR Approvals */}
        {activeTab === 'hr-approvals' && (
          <>
            {loadingHrPending ? (
              <div className="flex justify-center items-center py-20">
                <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs text-slate-500 dark:text-dark-300">
                  <thead className="bg-slate-50 text-[10px] uppercase font-semibold text-slate-700 dark:bg-dark-900 dark:text-dark-400">
                    <tr>
                      <th className="px-6 py-4">Employee</th>
                      <th className="px-6 py-4">Type</th>
                      <th className="px-6 py-4">Start Date</th>
                      <th className="px-6 py-4">End Date</th>
                      <th className="px-6 py-4">Reason</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-dark-700/50">
                    {(hrPending || []).length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-12 text-slate-400">
                          No pending leaves to validate.
                        </td>
                      </tr>
                    ) : (
                      hrPending.map((lv: any) => (
                        <tr key={lv.id} className="hover:bg-slate-50/50 dark:hover:bg-dark-900/30">
                          <td className="px-6 py-4 font-semibold text-slate-800 dark:text-dark-50">
                            {lv.employee?.firstName} {lv.employee?.lastName}
                          </td>
                          <td className="px-6 py-4 font-medium">{lv.type}</td>
                          <td className="px-6 py-4">{new Date(lv.startDate).toLocaleDateString()}</td>
                          <td className="px-6 py-4">{new Date(lv.endDate).toLocaleDateString()}</td>
                          <td className="px-6 py-4 truncate max-w-[200px]" title={lv.reason}>{lv.reason}</td>
                          <td className="px-6 py-4 text-right space-x-2">
                            <button
                              onClick={() => handleDecision(lv.id, 'Approved', 'hr')}
                              className="p-1 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400"
                              title="Validate"
                            >
                              <Check size={14} />
                            </button>
                            <button
                              onClick={() => handleDecision(lv.id, 'Rejected', 'hr')}
                              className="p-1 rounded bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-950/20 dark:text-red-400"
                              title="Reject"
                            >
                              <X size={14} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

      </div>

      {/* Submission Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs font-sans">
          <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-dark-700/50">
              <h3 className="text-sm font-bold text-slate-800 dark:text-dark-50">Submit Leave Application</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:bg-slate-50 p-1.5 rounded-lg">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit((val) => requestMutation.mutate(val))} className="mt-6 space-y-4 text-xs">
              
              {/* Type */}
              <div>
                <label className="font-semibold text-slate-600 dark:text-dark-300">Category</label>
                <select
                  {...register('type')}
                  className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-300"
                >
                  <option value="Annual">Annual Leave</option>
                  <option value="Sick">Sick Leave</option>
                  <option value="Emergency">Emergency Leave</option>
                  <option value="Unpaid">Unpaid Leave</option>
                </select>
              </div>

              {/* Start Date */}
              <div>
                <label className="font-semibold text-slate-600 dark:text-dark-300">Start Date</label>
                <input
                  type="date"
                  {...register('startDate')}
                  className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                />
                {errors.startDate && <p className="text-[10px] text-red-500 mt-1">{errors.startDate.message}</p>}
              </div>

              {/* End Date */}
              <div>
                <label className="font-semibold text-slate-600 dark:text-dark-300">End Date</label>
                <input
                  type="date"
                  {...register('endDate')}
                  className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                />
                {errors.endDate && <p className="text-[10px] text-red-500 mt-1">{errors.endDate.message}</p>}
              </div>

              {/* Reason */}
              <div>
                <label className="font-semibold text-slate-600 dark:text-dark-300">Detailed Reason</label>
                <textarea
                  {...register('reason')}
                  rows={3}
                  placeholder="Explain the reasons for your leave application..."
                  className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                ></textarea>
                {errors.reason && <p className="text-[10px] text-red-500 mt-1">{errors.reason.message}</p>}
              </div>

              {/* Form Buttons */}
              <div className="flex justify-end space-x-3 border-t border-slate-100 pt-4 dark:border-dark-700/50">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg bg-slate-100 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-200 dark:bg-dark-700 dark:text-dark-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={requestMutation.isPending}
                  className="flex items-center space-x-1.5 rounded-lg bg-brand-500 px-4 py-2 font-semibold text-white hover:bg-brand-600"
                >
                  {requestMutation.isPending && <Loader2 size={12} className="animate-spin" />}
                  <span>Submit Request</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Rejection Reason Modal */}
      {rejectionModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs font-sans">
          <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800">
            <h3 className="text-sm font-bold text-slate-800 dark:text-dark-50">Specify Rejection Reason</h3>
            <p className="text-[11px] text-slate-400 dark:text-dark-400 mt-1">Please provide a reason to notify the employee.</p>

            <div className="mt-4">
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={3}
                placeholder="e.g. Project deliverables conflict, insufficient handovers..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
              ></textarea>
            </div>

            <div className="mt-6 flex justify-end space-x-3">
              <button
                onClick={() => setRejectionModalId(null)}
                className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 dark:bg-dark-700 dark:text-dark-200"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectSubmit}
                disabled={managerDecisionMutation.isPending || hrDecisionMutation.isPending}
                className="rounded-lg bg-red-500 px-4 py-2 text-xs font-semibold text-white hover:bg-red-600"
              >
                Reject Request
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
export default Leaves;
