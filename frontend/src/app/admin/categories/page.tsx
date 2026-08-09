'use client';

import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { Category } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';

export default function AdminCategoriesPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (!loading && user && user.role !== 'ADMIN') router.push('/');
  }, [loading, user, router]);

  function reload() {
    setLoadingCats(true);
    api.categories.list().then(setCategories).finally(() => setLoadingCats(false));
  }

  useEffect(() => {
    if (user?.role === 'ADMIN') reload();
  }, [user]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.categories.create({ name, icon: icon || undefined });
      setName('');
      setIcon('');
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось создать категорию');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    setError(null);
    try {
      await api.categories.remove(id);
      reload();
    } catch (err) {
      // Категория может быть занята активными заказами/исполнителями —
      // backend вернёт понятную ошибку, показываем как есть
      setError(err instanceof Error ? err.message : 'Не удалось удалить категорию');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-8">
      <div className="border-b-2 border-ink pb-3 mb-6">
        <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest">Классификатор работ</p>
        <h1 className="font-display font-bold text-2xl text-ink">Категории</h1>
      </div>

      <form onSubmit={handleCreate} className="bg-paper border-2 border-ink p-4 mb-6 flex gap-3 items-end flex-wrap">
        <div className="flex-1 min-w-[140px]">
          <label className="block font-mono text-[10px] text-ink-faint uppercase tracking-widest mb-1">Название</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="field" />
        </div>
        <div className="w-20">
          <label className="block font-mono text-[10px] text-ink-faint uppercase tracking-widest mb-1">Иконка</label>
          <input value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="🏠" className="field text-center" />
        </div>
        <button type="submit" disabled={submitting} className="bg-ink hover:bg-stamp-blue text-paper px-4 py-2 text-sm font-mono uppercase disabled:opacity-50">
          {submitting ? '…' : '+ добавить'}
        </button>
      </form>

      {error && <p className="text-stamp-red text-sm mb-4">{error}</p>}
      {loadingCats && <p className="text-ink-faint font-mono text-sm">загрузка…</p>}

      <div className="border-t-2 border-l-2 border-ink grid grid-cols-2 sm:grid-cols-3">
        {categories.map((c) => (
          <div key={c.id} className="border-r-2 border-b-2 border-ink bg-paper p-3 flex items-center justify-between gap-2">
            <span className="text-sm truncate">{c.icon} {c.name}</span>
            <button
              onClick={() => handleDelete(c.id)}
              disabled={deletingId === c.id}
              className="text-stamp-red text-xs font-mono shrink-0 disabled:opacity-50"
              title="Удалить категорию"
            >
              {deletingId === c.id ? '…' : '✕'}
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}
