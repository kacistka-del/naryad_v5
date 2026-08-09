'use client';

import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Header } from '@/components/Header';

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось войти');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-sm mx-auto px-4 py-16">
        <div className="bg-paper border-2 border-ink p-8">
          <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-1">Пропуск в систему</p>
          <h1 className="font-display font-bold text-2xl text-ink mb-6">Вход</h1>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-1">Email</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
            </div>
            <div>
              <label className="block font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-1">Пароль</label>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="field" />
            </div>
            {error && <p className="text-stamp-red text-sm">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-ink hover:bg-stamp-blue text-paper py-3 font-display font-bold tracking-wide disabled:opacity-50"
            >
              {submitting ? 'Входим…' : 'Войти'}
            </button>
          </form>
          <p className="text-sm text-ink-faint mt-5">
            Нет аккаунта?{' '}
            <Link href="/register" className="text-stamp-blue">
              Зарегистрироваться
            </Link>
          </p>
        </div>
        <p className="text-xs text-ink-faint mt-4 font-mono text-center">
          Демо: client@naryad.demo / password123
        </p>
      </main>
    </div>
  );
}
