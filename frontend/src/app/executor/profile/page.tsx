'use client';

import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { Category, Executor } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';
import { Header } from '@/components/Header';

export default function ExecutorProfilePage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [profile, setProfile] = useState<Executor | null>(null);
  const [bio, setBio] = useState('');
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (!loading && user && user.role !== 'EXECUTOR') router.push('/');
  }, [loading, user, router]);

  useEffect(() => {
    if (user?.role !== 'EXECUTOR') return;
    Promise.all([api.categories.list(), api.executors.me()]).then(([cats, me]) => {
      setCategories(cats);
      setProfile(me);
      setBio(me.bio || '');
      setSelectedCategoryIds(me.categories.map((c) => c.category.id));
    });
  }, [user]);

  function toggleCategory(id: string) {
    setSelectedCategoryIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const updated = await api.executors.updateMe({ bio, categoryIds: selectedCategoryIds });
      setProfile(updated);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-xl mx-auto px-4 py-12">
        <div className="bg-paper border-2 border-ink p-6 sm:p-8">
          <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-1">Личное дело исполнителя</p>
          <h1 className="font-display font-bold text-2xl text-ink mb-1">Мой профиль</h1>
          {profile && (
            <p className="text-sm text-ink-faint font-mono mb-6">
              ★ {profile.ratingAvg.toFixed(1)} · {profile.ordersCount} завершённых заказов
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-1">О себе</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Опыт, специализация, что умеете"
                className="field resize-none h-24"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-2">Специализации</label>
              <div className="grid grid-cols-2 border-t-2 border-l-2 border-ink">
                {categories.map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => toggleCategory(c.id)}
                    className={`text-left px-3 py-2 border-r-2 border-b-2 border-ink text-sm ${
                      selectedCategoryIds.includes(c.id) ? 'bg-ink text-paper' : 'bg-paper text-ink-faint hover:bg-desk'
                    }`}
                  >
                    {c.icon} {c.name}
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="text-stamp-red text-sm">{error}</p>}
            {saved && <p className="text-stamp-green text-sm font-mono uppercase tracking-wide">✓ сохранено</p>}

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-ink hover:bg-stamp-blue text-paper py-3 font-display font-bold tracking-wide disabled:opacity-50"
            >
              {saving ? 'Сохраняем…' : 'Сохранить'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
