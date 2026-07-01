import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { useForm } from 'react-hook-form';
import { Settings, ShieldAlert, Loader2, Save, Mail, Clock, Building } from 'lucide-react';
import toast from 'react-hot-toast';

interface SettingsFormValues {
  companyName: string;
  workingHours: {
    start: string;
    end: string;
    gracePeriodMinutes: number;
  };
  emailSettings: {
    senderName: string;
    senderEmail: string;
  };
}

export const SettingsPage: React.FC = () => {
  const queryClient = useQueryClient();

  // Queries
  const { data: settingsData, isLoading } = useQuery({
    queryKey: ['company-settings'],
    queryFn: async () => {
      const res = await api.get('/settings');
      return res.data.data.settings;
    }
  });

  const {
    register,
    handleSubmit,
    setValue,
    formState: { isSubmitting },
  } = useForm<SettingsFormValues>();

  // Populate form on load
  React.useEffect(() => {
    if (settingsData) {
      setValue('companyName', settingsData.companyName || '');
      setValue('workingHours.start', settingsData.workingHours?.start || '09:00');
      setValue('workingHours.end', settingsData.workingHours?.end || '17:00');
      setValue('workingHours.gracePeriodMinutes', settingsData.workingHours?.gracePeriodMinutes || 15);
      setValue('emailSettings.senderName', settingsData.emailSettings?.senderName || 'EMS Portal');
      setValue('emailSettings.senderEmail', settingsData.emailSettings?.senderEmail || 'no-reply@ems.company.com');
    }
  }, [settingsData, setValue]);

  // Mutation
  const updateMutation = useMutation({
    mutationFn: async (values: SettingsFormValues) => {
      await api.put('/settings', values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company-settings'] });
      toast.success('Company settings saved successfully!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to save changes.');
    }
  });

  const onSubmit = (values: SettingsFormValues) => {
    updateMutation.mutate({
      ...values,
      workingHours: {
        ...values.workingHours,
        gracePeriodMinutes: Number(values.workingHours.gracePeriodMinutes)
      }
    });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-800 dark:text-dark-50">Global Portal Settings</h1>
        <p className="text-xs text-slate-400 dark:text-dark-400 mt-0.5">Configure operational business rules, SMTP details, and shift schedules</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 text-xs">
          
          {/* Card 1: Company Profile */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800">
            <div className="flex items-center space-x-2 text-slate-800 dark:text-dark-50 mb-4 border-b pb-2 dark:border-dark-700">
              <Building size={16} className="text-brand-500" />
              <span className="font-bold">Company Identity</span>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="font-semibold text-slate-600 dark:text-dark-300">Registered Corporate Name</label>
                <input
                  type="text"
                  {...register('companyName')}
                  className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white p-2.5 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                />
              </div>
            </div>
          </div>

          {/* Card 2: Shift Settings */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800">
            <div className="flex items-center space-x-2 text-slate-800 dark:text-dark-50 mb-4 border-b pb-2 dark:border-dark-700">
              <Clock size={16} className="text-brand-500" />
              <span className="font-bold">Shift & Attendance Rules</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="font-semibold text-slate-600 dark:text-dark-300">Standard Start Time</label>
                <input
                  type="text"
                  {...register('workingHours.start')}
                  placeholder="09:00"
                  className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white p-2.5 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 dark:text-dark-300">Standard End Time</label>
                <input
                  type="text"
                  {...register('workingHours.end')}
                  placeholder="17:00"
                  className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white p-2.5 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 dark:text-dark-300">Late Grace Period (Minutes)</label>
                <input
                  type="number"
                  {...register('workingHours.gracePeriodMinutes')}
                  className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white p-2.5 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                />
              </div>
            </div>
          </div>

          {/* Card 3: Email Sender Details */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-premium dark:border-dark-800/80 dark:bg-dark-800">
            <div className="flex items-center space-x-2 text-slate-800 dark:text-dark-50 mb-4 border-b pb-2 dark:border-dark-700">
              <Mail size={16} className="text-brand-500" />
              <span className="font-bold">SMTP Mail Dispatch Identity</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-semibold text-slate-600 dark:text-dark-300">Sender Display Name</label>
                <input
                  type="text"
                  {...register('emailSettings.senderName')}
                  className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white p-2.5 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 dark:text-dark-300">Sender Email Address</label>
                <input
                  type="email"
                  {...register('emailSettings.senderEmail')}
                  className="w-full mt-1.5 rounded-lg border border-slate-200 bg-white p-2.5 outline-none focus:border-brand-500 dark:border-dark-700 dark:bg-dark-900 dark:text-dark-50"
                />
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting || updateMutation.isPending}
              className="flex items-center space-x-2 rounded-xl bg-brand-500 px-6 py-3 text-xs font-semibold text-white shadow-lg shadow-brand-500/25 hover:bg-brand-600 focus:outline-none"
            >
              {(isSubmitting || updateMutation.isPending) ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Save size={14} />
              )}
              <span>Save Configurations</span>
            </button>
          </div>

        </form>
      )}

    </div>
  );
};
export default SettingsPage;
