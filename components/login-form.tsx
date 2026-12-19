'use client';

import { FormEvent, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function LoginForm(): JSX.Element {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(payload.error ?? 'Unable to log in right now.');
        return;
      }

      // Honor the ?next= path set by middleware, but only for internal
      // paths so it can't be abused as an open redirect.
      const next = searchParams.get('next');
      const destination =
        next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';
      router.push(destination);
      router.refresh();
    } catch {
      setError('Network issue. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <label className="block space-y-2">
        <span className="text-sm text-black/70">Email</span>
        <input
          required
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          className="w-full rounded-2xl border border-black/15 px-4 py-3 text-sm text-ink outline-none transition-all duration-200 ease-out focus:border-gold focus:ring-2 focus:ring-gold/30"
        />
      </label>

      <label className="block space-y-2">
        <span className="text-sm text-black/70">Password</span>
        <input
          required
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          className="w-full rounded-2xl border border-black/15 px-4 py-3 text-sm text-ink outline-none transition-all duration-200 ease-out focus:border-gold focus:ring-2 focus:ring-gold/30"
        />
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-full bg-ink px-6 py-3 text-sm font-medium text-white transition-all duration-200 ease-out hover:shadow-glow active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? 'Logging in...' : 'Login'}
      </button>
    </form>
  );
}
