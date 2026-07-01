import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../services/api';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { KeyRound, Loader2, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(6, 'Password must be at least 6 characters long')
      .refine((val) => /[A-Z]/.test(val), 'Must contain at least one uppercase letter')
      .refine((val) => /[0-9]/.test(val), 'Must contain at least one number')
      .refine((val) => /[^A-Za-z0-9]/.test(val), 'Must contain at least one special character'),
    confirmPassword: z.string().min(1, 'Confirm password is required'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export const ResetPassword: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [success, setSuccess] = useState(false);

  const token = searchParams.get('token');
  const email = searchParams.get('email');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const onSubmit = async (data: ResetPasswordValues) => {
    if (!token || !email) {
      toast.error('Verification parameters are missing. Please request a new link.');
      return;
    }

    try {
      await api.post('/auth/reset-password', {
        token,
        email,
        newPassword: data.newPassword,
      });
      setSuccess(true);
      toast.success('Password updated successfully!');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Password reset failed.');
    }
  };

  if (!token || !email) {
    return (
      <div className="w-full rounded-2xl border border-slate-200/80 bg-white/80 p-8 shadow-premium backdrop-blur-md dark:border-dark-800/80 dark:bg-dark-800/80 text-center">
        <h2 className="text-lg font-bold text-red-500">Invalid Link</h2>
        <p className="text-xs text-slate-500 dark:text-dark-400 mt-2">
          The password reset parameters are missing from this URL. Please verify your email link or request a new reset email.
        </p>
        <Link
          to="/forgot-password"
          className="mt-6 inline-block rounded-xl bg-brand-500 px-6 py-2.5 text-xs font-semibold text-white hover:bg-brand-600"
        >
          Request New Link
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full rounded-2xl border border-slate-200/80 bg-white/80 p-8 shadow-premium backdrop-blur-md dark:border-dark-800/80 dark:bg-dark-800/80 dark:shadow-premium-dark">
      
      {!success ? (
        <>
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-500 text-white shadow-lg shadow-brand-500/30 mb-4">
              <KeyRound size={24} />
            </div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-dark-50">Set New Password</h2>
            <p className="text-xs text-slate-400 dark:text-dark-400 mt-1">
              Please enter your new secure password below
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
            
            {/* Password */}
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-dark-300">New Password</label>
              <div className="relative mt-1.5 flex items-center">
                <KeyRound size={16} className="absolute left-3 text-slate-400 dark:text-dark-500" />
                <input
                  type="password"
                  {...register('newPassword')}
                  placeholder="••••••••"
                  className={`w-full rounded-xl border border-slate-200 bg-white/50 py-2.5 pl-10 pr-4 text-sm outline-none transition-all focus:border-brand-500 focus:ring-1 focus:ring-brand-500 dark:border-dark-700 dark:bg-dark-900/50 dark:text-dark-50 dark:focus:border-brand-500 ${
                    errors.newPassword ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''
                  }`}
                />
              </div>
              {errors.newPassword && (
                <p className="text-[10px] text-red-500 mt-1">{errors.newPassword.message}</p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-dark-300">Confirm Password</label>
              <div className="relative mt-1.5 flex items-center">
                <KeyRound size={16} className="absolute left-3 text-slate-400 dark:text-dark-500" />
                <input
                  type="password"
                  {...register('confirmPassword')}
                  placeholder="••••••••"
                  className={`w-full rounded-xl border border-slate-200 bg-white/50 py-2.5 pl-10 pr-4 text-sm outline-none transition-all focus:border-brand-500 focus:ring-1 focus:ring-brand-500 dark:border-dark-700 dark:bg-dark-900/50 dark:text-dark-50 dark:focus:border-brand-500 ${
                    errors.confirmPassword ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''
                  }`}
                />
              </div>
              {errors.confirmPassword && (
                <p className="text-[10px] text-red-500 mt-1">{errors.confirmPassword.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center space-x-2 rounded-xl bg-brand-500 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 hover:bg-brand-600 focus:outline-none disabled:opacity-70 dark:shadow-brand-500/10"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Reset Password</span>
              )}
            </button>
          </form>
        </>
      ) : (
        <div className="text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-500 mx-auto mb-4 dark:bg-emerald-950/30">
            <CheckCircle2 size={24} />
          </div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-dark-50">Reset Complete</h3>
          <p className="text-xs text-slate-500 dark:text-dark-400 mt-2">
            Your password has been changed successfully. You can now use your new password to log in.
          </p>
          <div className="mt-6">
            <button
              onClick={() => navigate('/login')}
              className="rounded-xl bg-brand-500 px-6 py-2.5 text-xs font-semibold text-white hover:bg-brand-600"
            >
              Login Now
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
export default ResetPassword;
