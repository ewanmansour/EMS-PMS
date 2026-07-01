import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '../services/api';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';

export const VerifyEmail: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [errorMsg, setErrorMsg] = useState('');

  const token = searchParams.get('token');
  const email = searchParams.get('email');

  useEffect(() => {
    const triggerVerification = async () => {
      if (!token || !email) {
        setStatus('error');
        setErrorMsg('Verification parameters are missing in the URL.');
        return;
      }

      try {
        await api.get(`/auth/verify-email?token=${token}&email=${email}`);
        setStatus('success');
      } catch (err: any) {
        setStatus('error');
        setErrorMsg(err.response?.data?.message || 'Verification failed. The token may be invalid or expired.');
      }
    };

    triggerVerification();
  }, [token, email]);

  return (
    <div className="w-full rounded-2xl border border-slate-200/80 bg-white/80 p-8 shadow-premium backdrop-blur-md dark:border-dark-800/80 dark:bg-dark-800/80 text-center font-sans">
      
      {status === 'verifying' && (
        <div className="flex flex-col items-center py-6">
          <Loader2 className="h-10 w-10 animate-spin text-brand-500" />
          <h3 className="text-base font-bold text-slate-800 dark:text-dark-50 mt-4">Verifying Account</h3>
          <p className="text-xs text-slate-400 dark:text-dark-400 mt-1">Please wait while we verify your email address...</p>
        </div>
      )}

      {status === 'success' && (
        <div className="flex flex-col items-center py-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-500 dark:bg-emerald-950/30 mb-4 animate-bounce">
            <CheckCircle2 size={28} />
          </div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-dark-50">Email Verified!</h3>
          <p className="text-xs text-slate-500 dark:text-dark-400 mt-2 leading-relaxed">
            Your email address has been successfully verified. You can now proceed to log in to your account.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-block rounded-xl bg-brand-500 px-6 py-2.5 text-xs font-semibold text-white hover:bg-brand-600 shadow-lg shadow-brand-500/20"
          >
            Log In Now
          </Link>
        </div>
      )}

      {status === 'error' && (
        <div className="flex flex-col items-center py-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-500 dark:bg-red-950/30 mb-4">
            <XCircle size={28} />
          </div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-dark-50">Verification Failed</h3>
          <p className="text-xs text-slate-500 dark:text-dark-400 mt-2 leading-relaxed">
            {errorMsg}
          </p>
          <Link
            to="/login"
            className="mt-6 inline-block rounded-xl bg-slate-100 px-6 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-dark-700 dark:text-dark-200"
          >
            Back to Login
          </Link>
        </div>
      )}

    </div>
  );
};
export default VerifyEmail;
