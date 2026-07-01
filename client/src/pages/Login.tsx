import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, Mail, Loader2, ShieldCheck } from 'lucide-react';

const loginFormSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  rememberMe: z.boolean().default(false),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;

export const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      rememberMe: false,
    }
  });

  const onSubmit = async (data: LoginFormValues) => {
    try {
      await login(data.email, data.password, data.rememberMe);
      navigate('/dashboard');
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="w-full rounded-2xl border border-slate-200/80 bg-white/80 p-8 shadow-premium backdrop-blur-md dark:border-dark-800/80 dark:bg-dark-800/80 dark:shadow-premium-dark">
      
      {/* Brand Header */}
      <div className="flex flex-col items-center text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-500 text-white shadow-lg shadow-brand-500/30 mb-4">
          <ShieldCheck size={26} />
        </div>
        <h2 className="text-xl font-bold text-slate-800 dark:text-dark-50">Log In to EMS Portal</h2>
        <p className="text-xs text-slate-400 dark:text-dark-400 mt-1">Enter your credentials to manage your account</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
        
        {/* Email */}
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

        {/* Password */}
        <div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-600 dark:text-dark-300">Password</label>
            <Link
              to="/forgot-password"
              className="text-[10px] font-medium text-brand-500 hover:underline"
            >
              Forgot Password?
            </Link>
          </div>
          <div className="relative mt-1.5 flex items-center">
            <KeyRound size={16} className="absolute left-3 text-slate-400 dark:text-dark-500" />
            <input
              type="password"
              {...register('password')}
              placeholder="••••••••"
              className={`w-full rounded-xl border border-slate-200 bg-white/50 py-2.5 pl-10 pr-4 text-sm outline-none transition-all focus:border-brand-500 focus:ring-1 focus:ring-brand-500 dark:border-dark-700 dark:bg-dark-900/50 dark:text-dark-50 dark:focus:border-brand-500 ${
                errors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''
              }`}
            />
          </div>
          {errors.password && (
            <p className="text-[10px] text-red-500 mt-1">{errors.password.message}</p>
          )}
        </div>

        {/* Remember me */}
        <div className="flex items-center">
          <input
            type="checkbox"
            id="rememberMe"
            {...register('rememberMe')}
            className="h-4 w-4 rounded border-slate-300 text-brand-500 outline-none focus:ring-brand-500 dark:border-dark-700 dark:bg-dark-900"
          />
          <label htmlFor="rememberMe" className="ml-2 text-xs text-slate-500 dark:text-dark-400 select-none cursor-pointer">
            Remember me on this device
          </label>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center space-x-2 rounded-xl bg-brand-500 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 hover:bg-brand-600 focus:outline-none disabled:opacity-70 dark:shadow-brand-500/10"
        >
          {isSubmitting ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              <span>Verifying...</span>
            </>
          ) : (
            <span>Log In</span>
          )}
        </button>

      </form>
    </div>
  );
};
export default Login;
