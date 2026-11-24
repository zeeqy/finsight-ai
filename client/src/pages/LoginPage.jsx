import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import AuthLayout from './AuthLayout';
import { Field, Notice } from '../components/ui/Controls';
import { forgetDevice, getLastAccount, setLastAccount } from '../lib/device';

// Skip common first names and honorifics so "Muhammad Haziq" is greeted as Haziq
const firstName = (full) => {
  const parts = String(full).trim().split(/\s+/);
  const skip = ['muhammad', 'mohd', 'mohammad', 'muhamad', 'nur', 'siti', 'nurul'];
  return parts.find((p) => !skip.includes(p.toLowerCase())) || parts[0] || '';
};

export default function LoginPage({ onSwitchToRegister }) {
  const { login, loading } = useAuth();
  // The last account signed in on this browser, if the user chose to remember it
  const [known, setKnown] = useState(() => getLastAccount());
  const [email, setEmail] = useState(() => known?.email || '');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(() => Boolean(known));
  const [error, setError] = useState('');

  const notMe = () => {
    forgetDevice();
    setKnown(null);
    setEmail('');
    setPassword('');
    setRemember(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Enter both your email and your password.');
      return;
    }

    try {
      const data = await login(email.trim(), password);
      setLastAccount(remember ? { email: data.user?.email || email.trim(), name: data.user?.full_name || '' } : null);
    } catch (err) {
      setError(err.message || 'Sign-in failed. Check your email and password.');
    }
  };

  // Local development only: on a public site a shared account with a published password would let
  // visitors see each other's uploads or lock the account. Set VITE_DEMO_ACCOUNT=true to show it anyway.
  const showDemo = import.meta.env.DEV || import.meta.env.VITE_DEMO_ACCOUNT === 'true';
  const fillDemoAccount = () => {
    setEmail('haziq@example.com');
    setPassword('oyen-demo-2026');
    setError('');
  };

  return (
    <AuthLayout
      headline="See where your ringgit goes"
      lead="Your bank statement, your loans, your life goals and your insurance risk, read together in one place."
    >
      <h2 className="t-section">Sign in</h2>
      <Notice tone="danger" show={Boolean(error)} className="mt-3">
        {error}
      </Notice>

      {known && (
        <div className="mt-3 rounded-xl border border-line bg-surface p-3 text-sm">
          <p>
            Welcome back{known.name ? `, ${firstName(known.name)}` : ''}. Last signed in here as{' '}
            <span className="font-semibold break-all">{known.email}</span>.
          </p>
          <button type="button" onClick={notMe} className="link mt-1">
            Not you? Use another account
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <Field label="Email">
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@example.com" required />
        </Field>
        <Field label="Password">
          <input
            type="password"
            autoComplete="current-password"
            autoFocus={Boolean(known)}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </Field>
        <label className="flex items-start gap-2.5 text-sm cursor-pointer">
          <input type="checkbox" className="mt-0.5" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          <span>
            Remember my email on this device
            <span className="block t-note">Not on a shared computer. FinSight never stores your password.</span>
          </span>
        </label>
        <button type="submit" disabled={loading} className="btn btn-primary w-full">
          {loading ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      {showDemo && (
        <button type="button" onClick={fillDemoAccount} className="btn btn-quiet w-full mt-2.5">
          Use the demo account
        </button>
      )}

      <p className="t-note mt-5 text-center">
        New here?{' '}
        <button type="button" onClick={onSwitchToRegister} className="link">
          Create an account
        </button>
      </p>
    </AuthLayout>
  );
}
