'use client';

import { useState, FormEvent } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Header } from '@/components/Header';

export default function RegisterPage() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', role: 'CLIENT' as 'CLIENT' | 'EXECUTOR' });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register(form);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось зарегистрироваться');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-sm mx-auto px-4 py-16">
        <div className="bg-paper border-2 border-ink p-8">
          <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-1">Личная карточка</p>
          <h1 className="font-display font-bold text-2xl text-ink mb-6">Регистрация</h1>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-1">Имя</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field" />
            </div>
            <div>
              <label className="block font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-1">Email</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="field" />
            </div>
            <div>
              <label className="block font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-1">Пароль, от 8 символов</label>
              <input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="field" />
            </div>
            <div>
              <label className="block font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-1">Телефон</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="field" />
            </div>
            <div>
              <label className="block font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-2">Роль</label>
              <div className="flex border-2 border-ink">
                {(['CLIENT', 'EXECUTOR'] as const).map((role, i) => (
                  <button
                    type="button"
                    key={role}
                    onClick={() => setForm({ ...form, role })}
                    className={`flex-1 py-2 font-mono text-xs uppercase tracking-wide ${i === 0 ? 'border-r-2 border-ink' : ''} ${
                      form.role === role ? 'bg-ink text-paper' : 'bg-paper text-ink-faint'
                    }`}
                  >
                    {role === 'CLIENT' ? 'Заказчик' : 'Исполнитель'}
                  </button>
                ))}
              </div>
            </div>
            {error && <p className="text-stamp-red text-sm">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-ink hover:bg-stamp-blue text-paper py-3 font-display font-bold tracking-wide disabled:opacity-50"
            >
              {submitting ? 'Оформляем…' : 'Зарегистрироваться'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
