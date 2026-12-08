import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { AlertIcon } from '../components/icons';
import { Spinner } from '../components/States';
import { useAuth } from '../context/AuthProvider';
import { ApiError } from '../lib/api';
import { safeReturnTo } from '../lib/utils';

export function LoginPage() {
  const { user, loading, signIn } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const returnTo = safeReturnTo(searchParams.get('returnTo'));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate(returnTo, { replace: true });
  }, [loading, user, navigate, returnTo]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn(email.trim().toLowerCase(), password);
      navigate(returnTo, { replace: true });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo title="Login" description="Sign in to your Watchy account." path="/login" noindex />

      <div className="container-px flex min-h-[70vh] items-center justify-center py-28">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-white/10 bg-surface p-6 shadow-card sm:p-8">
            <h1 className="text-2xl font-bold tracking-tight text-white">Welcome back</h1>
            <p className="mt-1.5 text-sm text-zinc-400">Sign in to continue watching and sync your library.</p>

            {error ? (
              <div role="alert" className="mt-5 flex items-start gap-2 rounded-xl border border-accent/30 bg-accent/10 p-3 text-sm text-accent-soft">
                <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            ) : null}

            <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-zinc-400">
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="field"
                  placeholder="you@example.com"
                  required
                />
              </div>
              <div>
                <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-zinc-400">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="field"
                  placeholder="Your password"
                  required
                />
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                {submitting ? <Spinner className="h-4 w-4" /> : null}
                {submitting ? 'Signing in…' : 'Sign in'}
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
              New to Watchy?{' '}
              <Link
                to={`/signup${returnTo !== '/' ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`}
                className="font-semibold text-white hover:text-accent-soft"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
