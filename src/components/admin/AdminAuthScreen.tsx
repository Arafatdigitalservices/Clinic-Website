import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MailCheck,
  RefreshCw,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '../../lib/firebase';

type AuthMode = 'signin' | 'register' | 'reset';

export const AdminAuthScreen: React.FC = () => {
  const {
    user,
    isEditorOrAbove,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    sendResetPassword,
    resendVerificationEmail,
    refreshAuthUser,
    logout,
    settings,
  } = useClinic();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Case 1: Signed in via Email/Password, awaiting email verification
  if (user && !user.emailVerified) {
    return (
      <div className="min-h-[75vh] bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 space-y-5">
          <div className="h-11 w-11 rounded-xl bg-[#DDF5FF] text-[#0958D9] flex items-center justify-center">
            <MailCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#0958D9]">Email Verification Required</p>
            <h1 className="font-display text-2xl font-semibold text-slate-900 mt-1">
              Verify Your Administrator Email
            </h1>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Signed in as <span className="font-medium text-slate-900">{user.email}</span>. For
              security, Firestore enforces verified email ownership before unlocking dashboard permissions.
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={async () => {
                setSubmitting(true);
                await refreshAuthUser();
                setSubmitting(false);
              }}
              className="w-full py-2.5 px-4 rounded-lg bg-[#1677FF] text-white text-sm font-medium hover:bg-[#0958D9] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <RefreshCw className="h-4 w-4" />
              I Verified — Refresh Status
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={async () => {
                setSubmitting(true);
                const res = await resendVerificationEmail();
                setFeedback(
                  res.ok
                    ? { type: 'success', text: 'Verification link sent. Check your inbox and spam folder.' }
                    : { type: 'error', text: res.error || 'Could not dispatch email.' }
                );
                setSubmitting(false);
              }}
              className="w-full py-2.5 px-4 rounded-lg border border-slate-300 text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors disabled:opacity-60"
            >
              Resend Verification Email
            </button>

            <button
              type="button"
              onClick={() => void logout()}
              className="w-full py-2 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              Sign Out & Switch Account
            </button>
          </div>

          {feedback && (
            <p
              className={`text-xs rounded-lg p-3 border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </div>
      </div>
    );
  }

  // Case 2: Signed in and verified, but does not hold any RBAC staff/admin role
  if (user && !isEditorOrAbove) {
    return (
      <div className="min-h-[75vh] bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <div className="h-11 w-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-semibold text-slate-900">
            Administrator Access Required
          </h1>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Signed in as <span className="font-medium text-slate-900">{user.email}</span>. This
            account does not have an active Super Admin, Clinic Admin, or Editor role.
          </p>
          <p className="text-xs text-slate-500 mt-3">
            Ask a Super Admin ({PRIMARY_SUPER_ADMIN_EMAIL}) to assign your role under Users & Roles.
          </p>
          <button
            type="button"
            onClick={() => void logout()}
            className="mt-6 px-5 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Sign Out & Switch Account
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);

    if (mode === 'signin') {
      const res = await signInWithEmail(email, password);
      if (!res.ok) {
        setFeedback({ type: 'error', text: res.error || 'Unable to sign in.' });
      }
    } else if (mode === 'register') {
      if (password.length < 8) {
        setFeedback({ type: 'error', text: 'Please choose a password of at least 8 characters.' });
        setSubmitting(false);
        return;
      }
      const res = await registerWithEmail(email, password, fullName);
      if (res.ok) {
        setFeedback({
          type: 'success',
          text: 'Account created! A verification email has been sent to your inbox.',
        });
      } else {
        setFeedback({ type: 'error', text: res.error || 'Registration failed.' });
      }
    } else if (mode === 'reset') {
      const res = await sendResetPassword(email);
      if (res.ok) {
        setFeedback({
          type: 'success',
          text: 'If an account exists for that email, a password reset link is on the way.',
        });
      } else {
        setFeedback({ type: 'error', text: res.error || 'Unable to send reset email.' });
      }
    }

    setSubmitting(false);
  };

  return (
    <div className="min-h-[80vh] bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 shadow-xs">
        <div className="mb-6">
          <p className="text-xs font-medium text-[#0958D9]">{settings.clinicName}</p>
          <h1 className="font-display text-2xl font-semibold text-slate-900 mt-1">
            Super Admin & Staff Portal
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
            Role-protected access for Super Admins, Clinic Admins, and Content Editors.
          </p>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg mb-6 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setFeedback(null);
            }}
            className={`py-2 rounded-md transition-colors flex items-center justify-center gap-1 ${
              mode === 'signin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Lock className="h-3.5 w-3.5" />
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setFeedback(null);
            }}
            className={`py-2 rounded-md transition-colors flex items-center justify-center gap-1 ${
              mode === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            First Setup
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('reset');
              setFeedback(null);
            }}
            className={`py-2 rounded-md transition-colors flex items-center justify-center gap-1 ${
              mode === 'reset' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 mb-1">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Website Owner / Administrator"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1677FF]"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 mb-1">
              Administrator Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@domain.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1677FF]"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? 8 : 6}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter password'}
                  className="w-full rounded-lg border border-slate-300 pl-3 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1677FF]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          {feedback && (
            <div
              className={`text-xs rounded-lg p-3 border leading-relaxed ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-[#1677FF] text-white text-sm font-medium hover:bg-[#0958D9] transition-colors disabled:opacity-60"
          >
            {submitting
              ? 'Processing...'
              : mode === 'signin'
                ? 'Sign In with Email'
                : mode === 'register'
                  ? 'Create Verified Admin Account'
                  : 'Send Password Reset Email'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="flex-1 h-px bg-slate-200" />
          <span className="text-xs text-slate-400">or</span>
          <div className="flex-1 h-px bg-slate-200" />
        </div>

        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="w-full py-2.5 px-4 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors"
        >
          Continue with Google Account
        </button>

        <p className="text-xs text-slate-500 mt-5 leading-relaxed">
          Developer Super Admin ({PRIMARY_SUPER_ADMIN_EMAIL}) is automatically verified upon Google
          sign-in or email verification.
        </p>
      </div>
    </div>
  );
};
