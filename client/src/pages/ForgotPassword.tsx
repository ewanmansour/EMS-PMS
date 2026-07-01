import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../services/api';
import { Link } from 'react-router-dom';
import { Mail, Loader2, ArrowLeft, Send } from 'lucide-react';
import toast from 'react-hot-toast';

const forgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const ForgotPassword: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotPasswordValues) => {
    try {
      await api.post('/auth/forgot-password', data);
      setSubmitted(true);
      toast.success('Reset link dispatched if account exists.');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Something went wrong.');
    }
  };

  return (
    <div className="w-full rounded-2xl border border-slate-200/80 bg-white/80 p-8 shadow-premium backdrop-blur-md dark:border-dark-800/80 dark:bg-dark-800/80 dark:shadow-premium-dark">
      
      {/* Back to Login */}
      <Link
        to="/login"
        className="inline-flex items-center space-x-2 text-[10px] font-semibold text-slate-500 hover:text-brand-500 dark:text-dark-400"
      >
        <ArrowLeft size={12} />
        <span>Back to login</span>
      </Link>

      {!submitted ? (
        <>
          <div className="mt-4 flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-500 text-white shadow-lg shadow-brand-500/30 mb-4">
              <Send size={22} />
            </div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-dark-50">Forgot Password?</h2>
            <p className="text-xs text-slate-400 dark:text-dark-400 mt-1">
              Enter your email and we'll send you a password reset link
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-dark-300">Email Address</label>
              <div className="relative mt-1.5 flex items-center">
                <Mail size={16} className="absolute left-3 text-slate-400 dark:text-dark-500" />
                <input
                  type="email"
                  {...register('email')}
                  placeholder="name@company.com"
                  className={`w-full rounded-xl border border-slate-200 bg-white/50 py-2.5 pl-10 pr-4 text-sm outline-none transition-all focus:border-brand-500 focus:ring-1 focus:ring-brand-500 dark:border-dark-700 dark:bg-dark-900/50 dark:text-dark-50 dark:focus:border-brand-500 ${
                    errors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''
                  }`}
                />
              </div>
              {errors.email && (
                <p className="text-[10px] text-red-500 mt-1">{errors.email.message}</p>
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
                  <span>Sending Link...</span>
                </>
              ) : (
                <span>Send Reset Link</span>
              )}
            </button>
          </form>
        </>
      ) : (
        <div className="mt-6 text-center">
          <h3 className="text-lg font-bold text-slate-800 dark:text-dark-50">Check Your Inbox</h3>
          <p className="text-xs text-slate-500 dark:text-dark-400 mt-2 leading-relaxed">
            If an account is associated with this email, we have dispatched a password reset link to it. Please check your inbox and follow the instructions.
          </p>
          <div className="mt-6">
            <Link
              to="/login"
              className="inline-block rounded-xl bg-slate-100 px-6 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-dark-700 dark:text-dark-200 dark:hover:bg-dark-600"
            >
              Return to Login
            </Link>
          </div>
        </div>
      )}

    </div>
  );
};
export default ForgotPassword;
