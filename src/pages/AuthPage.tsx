import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Lock, MailCheck, ShieldCheck, UserPlus } from 'lucide-react';
import { useStore } from '../app/providers/StoreProvider';
import { apiRequest } from '../lib/apiClient';

type AuthTab = 'login' | 'register' | 'admin';

export const AuthPage: React.FC = () => {
  const { user, login, register, claimAdmin, supabaseConnected } = useStore();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const redirectingTo2faRef = useRef(false);

  const initialTab = (searchParams.get('tab') as AuthTab) || 'login';
  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [adminStatus, setAdminStatus] = useState<{ hasAdmin: boolean; passcodeRequired: boolean }>({
    hasAdmin: false,
    passcodeRequired: false,
  });

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiRequest<{ hasAdmin: boolean; passcodeRequired: boolean }>('/api/auth/admin-status')
      .then(setAdminStatus)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user && !redirectingTo2faRef.current) {
      navigate(user.role === 'admin' ? '/admin' : '/account', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (tab === 'login') {
        const loggedIn = await login(email, password);
        navigate(loggedIn.role === 'admin' ? '/admin' : '/account');
      } else if (tab === 'register') {
        redirectingTo2faRef.current = true;
        const created = await register({ email, password, fullName, phone });
        navigate(`/verify-2fa?email=${encodeURIComponent(created.email)}&from=register`);
      } else {
        await claimAdmin({ email, password, fullName, passcode });
        navigate('/admin');
      }
    } catch (err) {
      redirectingTo2faRef.current = false;
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="bg-white border border-[#D5D9D9] rounded-md overflow-hidden">
        <div className="bg-[#131F2A] text-white px-6 py-5 space-y-1">
          <h1 className="font-display font-bold text-xl">
            {tab === 'login'
              ? 'Sign in to NileCart'
              : tab === 'register'
                ? 'Create your NileCart account'
                : 'Store Administrator Setup'}
          </h1>
          <p className="text-xs text-slate-300">
            {supabaseConnected
              ? 'Connected to Supabase Auth & Postgres'
              : 'Secure session authentication · Demo storefront'}
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-3 border-b border-[#D5D9D9] bg-[#F8FAFC] text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError('');
            }}
            className={`py-3 text-center border-b-2 transition-colors ${
              tab === 'login'
                ? 'border-[#F7C948] bg-white text-[#17212B]'
                : 'border-transparent text-[#565959] hover:text-[#17212B]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError('');
            }}
            className={`py-3 text-center border-b-2 transition-colors ${
              tab === 'register'
                ? 'border-[#F7C948] bg-white text-[#17212B]'
                : 'border-transparent text-[#565959] hover:text-[#17212B]'
            }`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('admin');
              setError('');
            }}
            className={`py-3 text-center border-b-2 transition-colors ${
              tab === 'admin'
                ? 'border-[#F7C948] bg-white text-[#17212B]'
                : 'border-transparent text-[#565959] hover:text-[#17212B]'
            }`}
          >
            Admin Setup
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded bg-red-50 border border-[#B12704] text-xs text-[#B12704] flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {tab === 'admin' && adminStatus.hasAdmin && !adminStatus.passcodeRequired && (
            <div className="p-3 rounded bg-slate-50 border border-[#D5D9D9] text-xs text-[#565959]">
              An administrator account is already registered. Please use the <strong>Sign In</strong> tab with your admin email and password.
            </div>
          )}

          {(tab === 'register' || tab === 'admin') && (
            <div>
              <label htmlFor="auth-fullname" className="block text-xs font-semibold text-[#17212B] mb-1">
                Full Name *
              </label>
              <input
                id="auth-fullname"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={tab === 'admin' ? 'Store Manager Name' : 'e.g. Nadia Mansour'}
                className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-[#17212B] mb-1">
              Email Address *
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md"
            />
          </div>

          {tab === 'register' && (
            <div>
              <label htmlFor="auth-phone" className="block text-xs font-semibold text-[#17212B] mb-1">
                Egyptian Phone Number
              </label>
              <input
                id="auth-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01012345678"
                className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-password" className="block text-xs font-semibold text-[#17212B] mb-1">
              Password *
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md"
            />
          </div>

          {tab === 'admin' && adminStatus.passcodeRequired && (
            <div>
              <label htmlFor="auth-passcode" className="block text-xs font-semibold text-[#17212B] mb-1">
                Admin Setup Passcode *
              </label>
              <input
                id="auth-passcode"
                type="password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter server ADMIN_PASSCODE"
                className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={busy || (tab === 'admin' && adminStatus.hasAdmin && !adminStatus.passcodeRequired)}
            className="w-full py-2.5 px-4 bg-[#F7C948] hover:bg-[#E8B72E] disabled:opacity-50 text-[#17212B] font-bold text-sm rounded-md flex items-center justify-center gap-2 transition-colors"
          >
            {tab === 'login' ? (
              <>
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>{busy ? 'Signing in...' : 'Sign In'}</span>
              </>
            ) : tab === 'register' ? (
              <>
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                <span>{busy ? 'Creating account...' : 'Create Customer Account'}</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>{busy ? 'Activating...' : 'Claim Store Admin Account'}</span>
              </>
            )}
          </button>
          <div className="pt-3 border-t border-[#EAEDED] flex items-center justify-between text-xs">
            <span className="text-[#565959]">Need to verify a registered email?</span>
            <Link
              to="/verify-2fa"
              className="inline-flex items-center gap-1 font-semibold text-[#007185] hover:underline"
            >
              <MailCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Email 2FA Check →</span>
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};
