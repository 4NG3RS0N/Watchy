import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { AlertIcon, RefreshIcon } from '../components/icons';
import { Spinner } from '../components/States';
import { useAuth } from '../context/AuthProvider';
import { ApiError } from '../lib/api';
import { cn, safeReturnTo } from '../lib/utils';

// Small, dependency-free username ideas generated in the browser.
const NAME_STARTS = [
  'silent', 'midnight', 'neon', 'golden', 'cosmic', 'velvet', 'frozen', 'electric',
  'noir', 'crimson', 'lunar', 'hidden', 'retro', 'stellar', 'quiet', 'wild',
];
const NAME_ENDS = [
  'reel', 'screen', 'viewer', 'critic', 'cinema', 'frame', 'scene', 'binger',
  'marathoner', 'projector', 'watcher', 'popcorn', 'matinee', 'finale', 'plot', 'replay',
];

function randomUsername(): string {
  const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];
  const suffix = String(10 + Math.floor(Math.random() * 90));
  return `${pick(NAME_STARTS)}_${pick(NAME_ENDS)}${suffix}`;
}

function strengthOf(password: string): { score: number; label: string } {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  const capped = Math.min(score, 4);
  const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
  return { score: capped, label: labels[capped] };
}

export function SignupPage() {
  const { user, loading, signUp } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const returnTo = safeReturnTo(searchParams.get('returnTo'));

  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(() => strengthOf(password), [password]);

  useEffect(() => {
    if (!loading && user) navigate(returnTo, { replace: true });
  }, [loading, user, navigate, returnTo]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!/^[a-zA-Z0-9_]{3,24}$/.test(username.trim())) {
      setError('Username must be 3-24 characters using letters, numbers or underscores.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('Password must be at least 8 characters and include a letter and a number.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await signUp(email.trim().toLowerCase(), username.trim(), password);
      navigate(returnTo, { replace: true });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo title="Sign up" description="Create your free Watchy account." path="/signup" noindex />

      <div className="container-px flex min-h-[70vh] items-center justify-center py-28">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-white/10 bg-surface p-6 shadow-card sm:p-8">
            <h1 className="text-2xl font-bold tracking-tight text-white">Create your Watchy account</h1>
            <p className="mt-1.5 text-sm text-zinc-400">
              Save titles, track episodes and pick up exactly where you stopped.
            </p>

            {error ? (
              <div role="alert" className="mt-5 flex items-start gap-2 rounded-xl border border-accent/30 bg-accent/10 p-3 text-sm text-accent-soft">
                <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            ) : null}

            <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="signup-username" className="mb-1.5 block text-xs font-semibold text-zinc-400">
                  Username
                </label>
                <div className="flex items-stretch gap-2">
                  <input
                    id="signup-username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    className="field min-w-0 flex-1"
                    placeholder="cinephile"
                    autoComplete="username"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setUsername(randomUsername())}
                    className="btn-secondary shrink-0 gap-1.5 px-3 text-xs"
                    title="Generate a random username"
                    aria-label="Generate a random username"
                  >
                    <RefreshIcon className="h-4 w-4" />
                    <span className="hidden sm:inline">Generate</span>
                  </button>
                </div>
              </div>
              <div>
                <label htmlFor="signup-email" className="mb-1.5 block text-xs font-semibold text-zinc-400">
                  Email
                </label>
                <input
                  id="signup-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="field"
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>
              <div>
                <label htmlFor="signup-password" className="mb-1.5 block text-xs font-semibold text-zinc-400">
                  Password
                </label>
                <input
                  id="signup-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="field"
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  required
                />
                <div className="mt-2 flex items-center gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4].map((step) => (
                    <span
                      key={step}
                      className={cn(
                        'h-1.5 flex-1 rounded-full transition-colors',
                        strength.score >= step
                          ? step <= 2
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                          : 'bg-white/10'
                      )}
                    />
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-zinc-500" aria-live="polite">
                  Strength: {password ? strength.label : '—'}. Use 8+ characters with a letter and a number.
                </p>
              </div>
              <div>
                <label htmlFor="signup-confirm" className="mb-1.5 block text-xs font-semibold text-zinc-400">
                  Confirm password
                </label>
                <input
                  id="signup-confirm"
                  type="password"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  className="field"
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  required
                />
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                {submitting ? <Spinner className="h-4 w-4" /> : null}
                {submitting ? 'Creating account…' : 'Create account'}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-wider text-zinc-600">
              <span className="h-px flex-1 bg-white/10" />
              or
              <span className="h-px flex-1 bg-white/10" />
            </div>

            <button
              type="button"
              disabled
              title="Google sign-in is coming soon"
              className="btn-secondary w-full cursor-not-allowed py-3 opacity-70"
            >
              Continue with Google
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-zinc-400">
                Soon
              </span>
            </button>

            <p className="mt-6 text-center text-sm text-zinc-400">
              Already have an account?{' '}
              <Link
                to={`/login${returnTo !== '/' ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`}
                className="font-semibold text-white hover:text-accent-soft"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
