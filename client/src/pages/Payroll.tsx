import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Wallet,
  Calendar,
  FileText,
  DollarSign,
  PlusCircle,
  Loader2,
  CheckCircle,
  FileSpreadsheet,
  Settings2,
  Edit2,
  X
} from 'lucide-react';
import toast from 'react-hot-toast';

export const Payroll: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'slips' | 'console'>('slips');
  const [page, setPage] = useState(1);

  // Generate parameters
  const [genMonth, setGenMonth] = useState(new Date().getMonth() + 1);
  const [genYear, setGenYear] = useState(new Date().getFullYear());

  // Edit variables
  const [editingId, setEditingId] = useState<string | null>(null);
  const [bonusInput, setBonusInput] = useState(0);
  const [deductInput, setDeductInput] = useState(0);

  const isHrOrAdmin = user?.role === 'HR' || user?.role === 'Super Admin';

  // Queries
  const { data: payrollData, isLoading: loadingPayroll } = useQuery({
    queryKey: ['payroll-list', page],
    queryFn: async () => {
      const res = await api.get('/payroll', { params: { page, limit: 10 } });
      return res.data.data;
    }
  });

  const { data: summaryData } = useQuery({
    queryKey: ['payroll-summary', genMonth, genYear],
    queryFn: async () => {
      const res = await api.get('/payroll/summary', { params: { month: genMonth, year: genYear } });
      return res.data.data.summary;
    },
    enabled: isHrOrAdmin,
  });

  const payrolls = payrollData?.records || [];
  const totalPages = payrollData?.totalPages || 1;

  // Mutations
  const generateMutation = useMutation({
    mutationFn: async () => {
      await api.post('/payroll/generate', { month: genMonth, year: genYear });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll-list'] });
      queryClient.invalidateQueries({ queryKey: ['payroll-summary'] });
      toast.success(`Payroll generated for ${genMonth}/${genYear}!`);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Generation failed.');
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, bonuses, deductions, status }: { id: string; bonuses?: number; deductions?: number; status?: string }) => {
      await api.put(`/payroll/${id}`, { bonuses, deductions, status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll-list'] });
      toast.success('Payroll entry updated!');
      setEditingId(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Update failed.');
    }
  });

  const handleDownload = async (id: string, name: string) => {
    try {
      const toastId = toast.loading('Downloading pay slip PDF...');
      const response = await api.get(`/payroll/${id}/slip`, { responseType: 'blob' });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `pay-slip-${name}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Download complete.', { id: toastId });
    } catch {
      toast.error('Failed to download PDF.');
    }
  };

  const handleOpenEdit = (pr: any) => {
    setEditingId(pr.id);
    setBonusInput(pr.bonuses);
    setDeductInput(pr.deductions);
  };

  const handleSaveEdit = () => {
    updateMutation.mutate({
      id: editingId!,
      bonuses: bonusInput,
      deductions: deductInput,
    });
  };

  const handleDisburse = (id: string) => {
    updateMutation.mutate({
      id,
      status: 'Paid',
    });
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-800 dark:text-dark-50">Payroll & Pay Slips</h1>
        <p className="text-xs text-slate-400 dark:text-dark-400 mt-0.5">Disburse salaries, manage bonuses, and review statements</p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-dark-850">
        <button
          onClick={() => setActiveTab('slips')}
          className={`px-4 py-2 text-xs font-semibold border-b-2 outline-none transition-all ${
            activeTab === 'slips'
              ? 'border-brand-500 text-brand-500'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-dark-200'
          }`}
        >
          {isHrOrAdmin ? 'Disbursements Ledger' : 'My Pay Slips'}
        </button>

        {isHrOrAdmin && (
          <button
            onClick={() => setActiveTab('console')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 outline-none transition-all ${
              activeTab === 'console'
                ? 'border-brand-500 text-brand-500'
                : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-dark-200'
            }`}
          >
            Payroll Console
          </button>
        )}
      </div>

      {/* Main Container */}
      <div className="grid grid-cols-1 gap-6">
        
        {/* Tab 1: Slips Table */}
        {activeTab === 'slips' && (
          <div className="rounded-xl border border-slate-200/80 bg-white shadow-premium dark:border-dark-800/80 dark:bg-dark-800">
            {loadingPayroll ? (
              <div className="flex justify-center items-center py-20">
                <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs text-slate-500 dark:text-dark-300">
                  <thead className="bg-slate-50 text-[10px] uppercase font-semibold text-slate-700 dark:bg-dark-900 dark:text-dark-400">
                    <tr>
                      <th className="px-6 py-4">Employee</th>
                      <th className="px-6 py-4">Period</th>
                      <th className="px-6 py-4">Base Salary</th>
                      <th className="px-6 py-4">OT Pay</th>
                      <th className="px-6 py-4">Bonuses</th>
                      <th className="px-6 py-4">Deductions</th>
                      <th className="px-6 py-4">Net Salary</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-dark-700/50">
                    {payrolls.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="text-center py-12 text-slate-400">
                          No payroll statements recorded.
                        </td>
                      </tr>
                    ) : (
                      payrolls.map((pr: any) => (
                        <tr key={pr.id} className="hover:bg-slate-50/50 dark:hover:bg-dark-900/30">
                          <td className="px-6 py-4 font-semibold text-slate-800 dark:text-dark-50">
                            {pr.employee?.firstName} {pr.employee?.lastName}
                          </td>
                          <td className="px-6 py-4">{monthNames[pr.month - 1]} {pr.year}</td>
                          <td className="px-6 py-4 font-mono">${pr.baseSalary}</td>
                          <td className="px-6 py-4 font-mono text-emerald-500">${pr.overtimePay}</td>
                          <td className="px-6 py-4 font-mono text-emerald-500">${pr.bonuses}</td>
                          <td className="px-6 py-4 font-mono text-red-500">${pr.deductions}</td>
                          <td className="px-6 py-4 font-mono font-bold text-slate-800 dark:text-dark-50">${pr.netSalary}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-block px-2 py-0.5 rounded-md text-[9px] font-bold ${
                              pr.status === 'Paid'
                                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400'
                                : 'bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400'
                            }`}>
                              {pr.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right space-x-1.5" onClick={(e) => e.stopPropagation()}>
                            {isHrOrAdmin && pr.status === 'Draft' && (
                              <>
                                <button
                                  onClick={() => handleOpenEdit(pr)}
                                  className="p-1 rounded bg-slate-50 text-slate-500 hover:text-brand-500 dark:bg-dark-750"
                                  title="Adjust Allowances"
                                >
                                  <Edit2 size={12} />
                                </button>
                                <button
                                  onClick={() => handleDisburse(pr.id)}
                                  className="p-1 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400"
                                  title="Disburse Funds"
                                >
                                  <CheckCircle size={12} />
                                </button>
                              </>
                            )}
                            <button
                              onClick={() => handleDownload(pr.id, `${pr.employee?.firstName}-${pr.month}-${pr.year}`)}
                              className="text-[10px] text-brand-500 hover:underline font-semibold"
                            >
                              PDF Slip
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Console (HR/Admin only) */}
        {activeTab === 'console' && isHrOrAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Generate card */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800 flex flex-col justify-between">
              <div className="space-y-4 text-xs">
                <div className="flex items-center space-x-2 text-brand-500">
                  <Settings2 size={18} />
                  <span className="font-bold">Generate Monthly Ledger</span>
                </div>
                <p className="text-slate-400 leading-relaxed text-[11px]">
                  Generates payroll rows for all active contract employees for the selected month, calculating base pay and overtime sums.
                </p>

                {/* Month input */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">Target Month</label>
                  <select
                    value={genMonth}
                    onChange={(e) => setGenMonth(parseInt(e.target.value))}
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white p-2 outline-none dark:border-dark-700 dark:bg-dark-900 dark:text-dark-300"
                  >
                    {monthNames.map((n, idx) => (
                      <option key={n} value={idx + 1}>{n}</option>
                    ))}
                  </select>
                </div>

                {/* Year input */}
                <div>
                  <label className="font-semibold text-slate-600 dark:text-dark-300">Target Year</label>
                  <input
                    type="number"
                    value={genYear}
                    onChange={(e) => setGenYear(parseInt(e.target.value))}
                    className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white p-2 outline-none dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                  />
                </div>
              </div>

              <button
                onClick={() => generateMutation.mutate()}
                disabled={generateMutation.isPending}
                className="mt-6 flex w-full items-center justify-center space-x-2 rounded-xl bg-brand-500 py-3 text-xs font-semibold text-white hover:bg-brand-600 focus:outline-none"
              >
                {generateMutation.isPending && <Loader2 size={12} className="animate-spin" />}
                <span>Generate Payroll Roll</span>
              </button>
            </div>

            {/* Summary details widgets */}
            <div className="lg:col-span-2 rounded-xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800">
              <h3 className="text-sm font-semibold text-slate-800 dark:text-dark-50 mb-4 border-b pb-2 dark:border-dark-700">
                Period Summary ({genMonth}/{genYear})
              </h3>
              
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="bg-slate-50 dark:bg-dark-900/60 p-4 rounded-xl">
                  <p className="text-slate-400">Total Base Salary</p>
                  <p className="text-lg font-bold text-slate-800 dark:text-dark-50 mt-1">
                    ${summaryData?.totalBase?.toLocaleString() || '0'}
                  </p>
                </div>
                <div className="bg-slate-50 dark:bg-dark-900/60 p-4 rounded-xl">
                  <p className="text-slate-400">Total Net Disbursable</p>
                  <p className="text-lg font-bold text-slate-800 dark:text-dark-50 mt-1 text-brand-500">
                    ${summaryData?.totalNet?.toLocaleString() || '0'}
                  </p>
                </div>
                <div className="bg-slate-50 dark:bg-dark-900/60 p-4 rounded-xl">
                  <p className="text-slate-400">Total Overtime Accruals</p>
                  <p className="text-lg font-bold text-slate-800 dark:text-dark-50 mt-1 text-emerald-500">
                    ${summaryData?.totalOvertime?.toLocaleString() || '0'}
                  </p>
                </div>
                <div className="bg-slate-50 dark:bg-dark-900/60 p-4 rounded-xl">
                  <p className="text-slate-400">Accounts Generated</p>
                  <p className="text-lg font-bold text-slate-800 dark:text-dark-50 mt-1">
                    {summaryData?.count || '0'} staff entries
                  </p>
                </div>
              </div>
            </div>

          </div>
        )}

      </div>

      {/* Adjust Allowances / Deductions Modal */}
      {editingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs font-sans">
          <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-dark-700">
              <h3 className="text-sm font-bold text-slate-800 dark:text-dark-50">Adjust Pay Calculations</h3>
              <button onClick={() => setEditingId(null)} className="text-slate-400 p-1 hover:bg-slate-50 rounded-lg">
                <X size={14} />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="font-semibold text-slate-600 dark:text-dark-300">Custom Bonus Additions ($)</label>
                <input
                  type="number"
                  value={bonusInput}
                  onChange={(e) => setBonusInput(parseFloat(e.target.value) || 0)}
                  className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white p-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-600 dark:text-dark-300">Custom Deductions ($)</label>
                <input
                  type="number"
                  value={deductInput}
                  onChange={(e) => setDeductInput(parseFloat(e.target.value) || 0)}
                  className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white p-2 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end space-x-3">
              <button
                onClick={() => setEditingId(null)}
                className="rounded-lg bg-slate-100 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-200 dark:bg-dark-700 dark:text-dark-200"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={updateMutation.isPending}
                className="rounded-lg bg-brand-500 px-4 py-2 font-semibold text-white hover:bg-brand-600"
              >
                Save Calculations
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
export default Payroll;
