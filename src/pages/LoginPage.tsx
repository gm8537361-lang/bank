import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, RotateCcw, ArrowLeft } from 'lucide-react';
import { useBank } from '../context/BankContext';
import { BrandLogo } from '../components/BrandLogo';
import { DEMO_USERS_GUIDE } from '../services/seedData';
import { confirmPasswordReset, requestPasswordReset } from '../services/bankStore';

export function LoginPage() {
  const { db, login, updateDb, notify, resetDemoData, askConfirm } = useBank();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>('login');
  const [identifier, setIdentifier] = useState('admin@idrisi-demo.bank');
  const [password, setPassword] = useState('Idrisi@123');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Reset password flow state
  const [resetCodeInput, setResetCodeInput] = useState('');
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Enter both your username/email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await login(identifier, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) return;
    setError('');
    try {
      const res = requestPasswordReset(db, identifier);
      updateDb(res.nextDb);
      setGeneratedCode(res.resetCode);
      setResetCodeInput(res.resetCode);
      setMode('reset');
      notify('info', 'Demo recovery code generated', `Code for ${res.email}: ${res.resetCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start password recovery.');
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) return;
    setError('');
    setSubmitting(true);
    try {
      const nextDb = await confirmPasswordReset(db, identifier, resetCodeInput, newPassword);
      updateDb(nextDb);
      setPassword(newPassword);
      setMode('login');
      setGeneratedCode(null);
      notify('success', 'Password updated', 'Sign in using your new password.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickFill = (email: string, pw: string) => {
    setIdentifier(email);
    setPassword(pw);
    setError('');
    setMode('login');
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[var(--idrisi-bg)]">
      {/* Left institutional visual column */}
      <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between p-10 overflow-hidden bg-[#0B1B36]">
        <img
          src="/src/assets/images/login_bank_hall_1797737248380.jpg"
          alt="IDRISI Bank Studio headquarters hall"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08152B] via-[#0B1E3D]/70 to-[#08152B]/65" />

        <div className="relative z-10 flex items-center gap-3">
          <BrandLogo logoDataUrl={db?.bankProfile.logoDataUrl} size={42} />
          <div>
            <p className="font-display text-lg font-bold tracking-wide text-white">
              {db?.bankProfile.bankName ?? 'IDRISI BANK STUDIO'}
            </p>
            <p className="text-xs text-slate-300">
              {db?.bankProfile.branchName ?? 'Connaught Place Main Branch'} ·{' '}
              {db?.bankProfile.branchCode ?? 'IDR0001'}
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-xl space-y-4">
          <h1
            className="font-display text-4xl font-bold tracking-tight text-white leading-tight"
            style={{ textWrap: 'balance' }}
          >
            Complete Branch Operations, Unified in One Studio.
          </h1>
          <p className="text-sm text-slate-200/90 leading-relaxed max-w-lg">
            Manage customers, deposit accounts, teller transactions, daily cash registers,
            loan workflows, staff attendance, audit logs, and custom themes inside an
            independent demo banking workspace.
          </p>
          <div className="pt-4 border-t border-white/15 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-amber-200/90">
            <span>Independent Demo System</span>
            <span aria-hidden="true">·</span>
            <span>Fictional Records Only</span>
            <span aria-hidden="true">·</span>
            <span>No Real Money Moved</span>
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-300/80">
          IFSC Demo Identifier: {db?.bankProfile.ifscDemoCode ?? 'IDRI0DEMO01'} · Branch Desk
          Administration Portal
        </div>
      </div>

      {/* Right login form column */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-6 py-10 sm:px-10 bg-white dark:bg-[#0D1627]">
        <div className="w-full max-w-md mx-auto space-y-6">
          <div className="flex lg:hidden items-center gap-3 pb-2">
            <BrandLogo logoDataUrl={db?.bankProfile.logoDataUrl} size={38} />
            <div>
              <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                {db?.bankProfile.bankName ?? 'IDRISI BANK STUDIO'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Branch Management Demo System
              </p>
            </div>
          </div>

          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
              {mode === 'login'
                ? 'Sign in to Branch Desk'
                : mode === 'forgot'
                  ? 'Reset Demo Password'
                  : 'Enter Recovery Code'}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {mode === 'login'
                ? 'Authenticate with your username or email address.'
                : mode === 'forgot'
                  ? 'Generate a one-time recovery code for your demo account.'
                  : 'Confirm the 6-digit recovery code and choose a new password.'}
            </p>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Username or Email
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                  placeholder="admin@idrisi-demo.bank"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111B2E] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--idrisi-accent)]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setMode('forgot');
                    }}
                    className="text-xs font-medium text-[var(--idrisi-secondary)] dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111B2E] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--idrisi-accent)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white hover:opacity-95 disabled:opacity-60 transition-opacity cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleRequestReset} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Account Email or Username
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111B2E] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--idrisi-accent)]"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white hover:opacity-95 cursor-pointer"
              >
                Generate Recovery Code
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
              </button>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleConfirmReset} className="space-y-4">
              {generatedCode && (
                <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200">
                  Demo Recovery Code:{' '}
                  <strong className="font-mono-num text-sm">{generatedCode}</strong>
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  6-Digit Code
                </label>
                <input
                  type="text"
                  value={resetCodeInput}
                  onChange={(e) => setResetCodeInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111B2E] text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  New Password (min 6 characters)
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111B2E] text-slate-900 dark:text-slate-100"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white hover:opacity-95 cursor-pointer"
              >
                Save New Password
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
              </button>
            </form>
          )}

          {/* Clearly labeled local demo credentials */}
          <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Demo Role Accounts (click to fill)
              </p>
              <button
                type="button"
                onClick={() =>
                  askConfirm({
                    title: 'Reset Demo Data',
                    message:
                      'Restore all fictional customers, accounts, transactions, loans, employees, and demo passwords back to factory defaults?',
                    confirmLabel: 'Reset Data',
                    danger: true,
                    onConfirm: resetDemoData,
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset Demo Data
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_USERS_GUIDE.map((u) => (
                <button
                  key={u.username}
                  type="button"
                  onClick={() => handleQuickFill(u.email, u.password)}
                  className={`text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                    identifier === u.email
                      ? 'border-[var(--idrisi-accent)] bg-[var(--idrisi-accent-soft)]'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {u.role}
                  </p>
                  <p className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400 truncate">
                    {u.username} / {u.password}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
