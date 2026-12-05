import React, { useState } from 'react';
import { X, Zap, Mail, Lock } from 'lucide-react';
import { KestrelLogo } from './KestrelLogo';
import {
  isFirebaseConfigured,
  loginAsGuest,
  loginWithGoogle,
  loginWithEmail,
} from '../lib/firebase';

export function AuthModal({ open, onClose, onAuthenticated }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      const user = await loginWithGoogle();
      onAuthenticated(user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await loginWithEmail(email, password, isSignUp);
      onAuthenticated(user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setError('');
    setLoading(true);
    try {
      const user = await loginAsGuest();
      onAuthenticated(user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-[420px] rounded-3xl bg-surface p-6 ring-1 ring-line card-elevated">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-lg text-ink-faint transition-colors hover:bg-raised hover:text-ink cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <KestrelLogo size="md" showWordmark subtitle="Authentication" />

        <h3 className="mt-5 font-serif text-[26px] font-light leading-[1.15] tracking-[-0.05em] text-ink">
          {isSignUp ? 'Create your on-call workspace' : 'Sign in to Kestrel'}
        </h3>
        <p className="mt-1.5 text-[13.5px] leading-[1.5] text-ink-muted/65">
          Authenticate with Firebase or jump straight into the live sandbox workspace.
        </p>

        {/* 1-Click Firebase Anonymous Guest Login */}
        <button
          type="button"
          disabled={loading}
          onClick={handleGuest}
          className="btn-kestrel mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-[14px] font-medium leading-none disabled:opacity-50 cursor-pointer"
        >
          <Zap className="h-4 w-4" />
          {loading ? 'Signing in...' : 'Continue as Guest (1-Click Firebase Auth)'}
        </button>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-hairline" />
          <span className="font-mono text-[11px] text-ink-faint">or Firebase Auth</span>
          <div className="h-px flex-1 bg-hairline" />
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogle}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-line bg-raised px-4 py-2.5 text-[14px] font-medium text-ink transition-colors hover:bg-pill disabled:opacity-50 cursor-pointer"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
            />
          </svg>
          Continue with Google
        </button>

        <form onSubmit={handleEmailSubmit} className="mt-3.5 space-y-2.5">
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-faint" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="engineer@company.com"
              className="w-full rounded-xl border border-line bg-raised py-2.5 pl-9 pr-3 text-[13.5px] text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
            />
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-faint" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 chars)"
              className="w-full rounded-xl border border-line bg-raised py-2.5 pl-9 pr-3 text-[13.5px] text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12.5px] leading-[1.45] text-red-400">
              {error}
            </div>
          )}

          {!isFirebaseConfigured && !error && (
            <p className="font-mono text-[11px] leading-[1.45] text-ink-faint">
              Tip: Add VITE_FIREBASE_* keys in frontend/.env to enable live Google/Email login.
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-ink py-2.5 text-[13.5px] font-medium text-surface transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Authenticating...' : isSignUp ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setIsSignUp((v) => !v);
            setError('');
          }}
          className="mt-3 w-full text-center text-[12.5px] text-ink-faint hover:text-ink cursor-pointer"
        >
          {isSignUp ? 'Already have an account? Sign in' : 'Need an account? Create one'}
        </button>
      </div>
    </div>
  );
}
