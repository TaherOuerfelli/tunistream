import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import { useAuth } from '../context/AuthContext';

interface AuthPageProps {
  mode: 'login' | 'signup';
}

const AuthPage: React.FC<AuthPageProps> = ({ mode }) => {
  const navigate = useNavigate();
  const { user, configured, signInWithEmail, signUpWithEmail, signInWithGoogle } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const isSignup = mode === 'signup';

  useEffect(() => {
    setError(null);
    setMessage(null);
  }, [mode]);

  useEffect(() => {
    if (user) {
      navigate('/Home', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }
    if (isSignup && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (isSignup && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      if (isSignup) {
        const result = await signUpWithEmail(email.trim(), password);
        if (result.error) {
          setError(result.error);
        } else if (result.needsConfirmation) {
          setMessage('Account created! Check your email to confirm your address before signing in.');
        } else {
          navigate('/Home', { replace: true });
        }
      } else {
        const result = await signInWithEmail(email.trim(), password);
        if (result.error) {
          setError(result.error);
        } else {
          navigate('/Home', { replace: true });
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const result = await signInWithGoogle();
      if (result.error) {
        setError(result.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="card w-full max-w-md bg-base-200 shadow-2xl">
          <div className="card-body">
            <h1 className="text-3xl font-bold text-center">
              {isSignup ? 'Create Account' : 'Welcome Back'}
            </h1>
            <p className="text-center text-sm opacity-75 mb-4">
              {isSignup
                ? 'Sync your bookmarks, theme, and watch progress across devices.'
                : 'Sign in to access your synced bookmarks and watch history.'}
            </p>

            {!configured && (
              <div role="alert" className="alert alert-warning text-sm mb-3">
                <span>
                  Supabase is not configured yet. Add <code>VITE_SUPABASE_URL</code> and{' '}
                  <code>VITE_SUPABASE_ANON_KEY</code> to your environment to enable sign-in.
                </span>
              </div>
            )}

            {error && (
              <div role="alert" className="alert alert-error text-sm mb-3">
                <span>{error}</span>
              </div>
            )}

            {message && (
              <div role="alert" className="alert alert-success text-sm mb-3">
                <span>{message}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="form-control">
                <label className="label" htmlFor="auth-email">
                  <span className="label-text">Email</span>
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="input input-bordered w-full"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <div className="form-control">
                <label className="label" htmlFor="auth-password">
                  <span className="label-text">Password</span>
                </label>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  placeholder="••••••••"
                  className="input input-bordered w-full"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              {isSignup && (
                <div className="form-control">
                  <label className="label" htmlFor="auth-confirm-password">
                    <span className="label-text">Confirm Password</span>
                  </label>
                  <input
                    id="auth-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="••••••••"
                    className="input input-bordered w-full"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={submitting}
                    required
                  />
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary w-full"
                disabled={submitting || !configured}
              >
                {submitting ? <span className="loading loading-spinner loading-sm" /> : null}
                {isSignup ? 'Sign Up' : 'Sign In'}
              </button>
            </form>

            <div className="divider text-xs opacity-60">OR</div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="btn btn-outline w-full gap-2"
              disabled={submitting || !configured}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
                <path d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z" />
              </svg>
              Continue with Google
            </button>

            <p className="text-center text-sm mt-4 opacity-80">
              {isSignup ? (
                <>
                  Already have an account?{' '}
                  <Link to="/login" className="link link-primary font-semibold">
                    Sign In
                  </Link>
                </>
              ) : (
                <>
                  Don&apos;t have an account?{' '}
                  <Link to="/signup" className="link link-primary font-semibold">
                    Sign Up
                  </Link>
                </>
              )}
            </p>
            <p className="text-center text-xs opacity-60 mt-1">
              <Link to="/Home" className="link link-hover">
                Continue watching as guest
              </Link>
            </p>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default AuthPage;
