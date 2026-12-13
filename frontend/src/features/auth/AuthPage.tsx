import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Cpu,
  Lock,
  LogOut,
  Mail,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from './AuthContext';

interface AuthPageProps {
  initialMode?: 'login' | 'signup';
  onNavigate: (route: string) => void;
}

function formatFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in window was closed before completing.';
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorized in Firebase Console → Authentication → Settings → Authorized domains.';
    default:
      return err instanceof Error ? err.message : 'Unable to complete authentication.';
  }
}

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode = 'login', onNavigate }) => {
  const {
    user,
    firebaseReady,
    completionSummary,
    learningState,
    signInEmail,
    signUpEmail,
    signInGoogle,
    logout,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!firebaseReady) {
      setError(
        'Firebase keys are not configured in .env yet. Add your VITE_FIREBASE_* values to enable cloud login.',
      );
      return;
    }

    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await signUpEmail(name, email, password);
        setNotice('Account created and progress synced!');
      } else {
        await signInEmail(email, password);
        setNotice('Signed in! Your cloud progress and Electro-Ground projects are synced.');
      }
      setTimeout(() => onNavigate('/'), 600);
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    if (!firebaseReady) {
      setError(
        'Firebase keys are not configured in .env yet. Add your VITE_FIREBASE_* values to enable Google Sign-In.',
      );
      return;
    }
    setSubmitting(true);
    try {
      await signInGoogle();
      setNotice('Signed in with Google! Your progress is now synced.');
      setTimeout(() => onNavigate('/'), 500);
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    setSubmitting(true);
    try {
      await logout();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-24">
      <div className="mb-6">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </a>
      </div>

      {user ? (
        /* Signed-In Account & Progress Overview */
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-3xl glass-panel p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-300/45 dark:border-white/10">
            <div className="flex items-center gap-4">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName ?? 'Profile'}
                  className="w-12 h-12 rounded-2xl border border-cyan-500/35 object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-500/35 flex items-center justify-center text-cyan-700 dark:text-cyan-300 font-bold text-lg">
                  {(user.displayName || user.email || 'U')[0].toUpperCase()}
                </div>
              )}
              <div>
                <h1 className="text-xl font-bold text-slate-950 dark:text-white">
                  {user.displayName || 'FluxLearn Learner'}
                </h1>
                <p className="text-xs text-slate-600 dark:text-slate-400">{user.email}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-400/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-500/20 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>

          {/* Synced Progress Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl glass-subpanel p-4 space-y-2">
              <div className="text-xs text-slate-500 dark:text-slate-400">Basics of Electronics</div>
              <div className="text-2xl font-mono font-bold tabular-nums text-cyan-700 dark:text-cyan-300">
                {completionSummary.basicsPercent}%
              </div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {completionSummary.basicsCompleted} / {completionSummary.basicsTotal} modules
              </div>
            </div>
            <div className="rounded-2xl glass-subpanel p-4 space-y-2">
              <div className="text-xs text-slate-500 dark:text-slate-400">Analog Electronics</div>
              <div className="text-2xl font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                {completionSummary.analogPercent}%
              </div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {completionSummary.analogCompleted} / {completionSummary.analogTotal} concepts
              </div>
            </div>
            <div className="rounded-2xl glass-subpanel p-4 space-y-2">
              <div className="text-xs text-slate-500 dark:text-slate-400">Digital Electronics</div>
              <div className="text-2xl font-mono font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
                {completionSummary.digitalPercent}%
              </div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {completionSummary.digitalCompleted} / {completionSummary.digitalTotal} concepts
              </div>
            </div>
            <div className="rounded-2xl glass-subpanel p-4 space-y-2">
              <div className="text-xs text-slate-500 dark:text-slate-400">Electro-Ground</div>
              <div className="text-2xl font-mono font-bold tabular-nums text-amber-700 dark:text-amber-300">
                {learningState.projects.length}
              </div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                Saved circuit projects
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/electro-ground')}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 text-xs font-bold hover:from-cyan-400 hover:to-emerald-400 transition-all cursor-pointer"
            >
              Open Electro-Ground Projects
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-4 py-2.5 rounded-xl glass-subpanel text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              Continue Learning
            </button>
          </div>
        </motion.div>
      ) : (
        /* Login & Sign Up Card */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Context Column */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 space-y-5 pt-2"
          >
            <div className="inline-flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/35 flex items-center justify-center text-cyan-700 dark:text-cyan-300">
                <Cpu className="w-4 h-4" />
              </span>
              <span className="font-display text-lg font-bold text-slate-950 dark:text-white">
                FluxLearn Account
              </span>
            </div>

            <h1 className="text-3xl font-bold tracking-[-0.03em] text-slate-950 dark:text-white [text-wrap:balance]">
              Continue your electronics progress on any device.
            </h1>

            <p className="text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed">
              Sign in to sync your Basics of Electronics, Analog, and Digital completion levels, every topic’s 25-question MCQ scores, and all your saved Electro-Ground circuit projects to Firestore.
            </p>

            <div className="rounded-2xl glass-subpanel p-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <div className="font-semibold text-slate-900 dark:text-white">What syncs to your account:</div>
              <ul className="space-y-1.5 list-disc list-inside">
                <li>Basics of Electronics, Analog &amp; Digital completion progress</li>
                <li>Answered MCQs &amp; accuracy across all 29 topics</li>
                <li>Saved Electro-Ground schematics, breadboards &amp; logic diagrams</li>
              </ul>
            </div>
          </motion.div>

          {/* Right Form Card */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7 rounded-3xl glass-panel p-6 sm:p-8 space-y-5"
          >
            {/* Mode Tabs */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 gap-1.5 p-1 rounded-xl glass-subpanel"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white/95 dark:bg-white/15 text-slate-950 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className={`py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-white/95 dark:bg-white/15 text-slate-950 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            {!firebaseReady && (
              <div className="rounded-xl border border-amber-400/50 bg-amber-500/12 p-3.5 text-xs text-amber-950 dark:text-amber-100 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Add your unmasked Firebase web keys (<span className="font-mono">VITE_FIREBASE_*</span>) in your environment configuration to activate live cloud sign-in. Until then, your progress and Electro-Ground circuits are safely saved locally in this browser.
                </p>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-400/50 bg-rose-500/12 p-3.5 text-xs text-rose-950 dark:text-rose-100 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-300 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {notice && (
              <div className="rounded-xl border border-emerald-400/50 bg-emerald-500/12 p-3.5 text-xs text-emerald-950 dark:text-emerald-100 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0 mt-0.5" />
                <span>{notice}</span>
              </div>
            )}

            {/* Google Sign-In Button */}
            <button
              type="button"
              onClick={handleGoogle}
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-300/80 dark:border-white/15 bg-white/85 dark:bg-white/[0.06] hover:bg-white dark:hover:bg-white/[0.11] text-sm font-semibold text-slate-900 dark:text-white flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-slate-300/60 dark:border-white/10" />
              <span className="px-3 text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-transparent shrink-0">
                or with email
              </span>
              <div className="w-full border-t border-slate-300/60 dark:border-white/10" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Sharma"
                      autoComplete="name"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm bg-white/75 dark:bg-slate-950/60 border border-slate-300/80 dark:border-white/15 text-slate-950 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm bg-white/75 dark:bg-slate-950/60 border border-slate-300/80 dark:border-white/15 text-slate-950 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm bg-white/75 dark:bg-slate-950/60 border border-slate-300/80 dark:border-white/15 text-slate-950 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 text-sm font-bold hover:from-cyan-400 hover:to-emerald-400 transition-all shadow-[0_10px_28px_-8px_rgba(34,211,238,0.5)] cursor-pointer disabled:opacity-50"
              >
                {submitting
                  ? 'Please wait…'
                  : mode === 'signup'
                    ? 'Create Account'
                    : 'Sign In'}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};
