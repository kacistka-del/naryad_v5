'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { ReviewAdmin } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';

const FILTERS = ['ALL', 'VISIBLE', 'HIDDEN'] as const;
const FILTER_LABEL: Record<(typeof FILTERS)[number], string> = { ALL: 'все', VISIBLE: 'видимые', HIDDEN: 'скрытые' };

export default function AdminReviewsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [reviews, setReviews] = useState<ReviewAdmin[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (!loading && user && user.role !== 'ADMIN') router.push('/');
  }, [loading, user, router]);

  function reload() {
    setLoadingReviews(true);
    api.reviews.listForAdmin().then(setReviews).catch((err) => setError(err.message)).finally(() => setLoadingReviews(false));
  }

  useEffect(() => {
    if (user?.role === 'ADMIN') reload();
  }, [user]);

  async function toggleHidden(review: ReviewAdmin) {
    setBusyId(review.id);
    try {
      if (review.hidden) await api.reviews.unhide(review.id);
      else await api.reviews.hide(review.id);
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось изменить отзыв');
    } finally {
      setBusyId(null);
    }
  }

  const filtered = reviews.filter((r) => {
    if (filter === 'VISIBLE') return !r.hidden;
    if (filter === 'HIDDEN') return r.hidden;
    return true;
  });

  return (
    <main className="max-w-2xl mx-auto px-4 py-8">
      <div className="border-b-2 border-ink pb-3 mb-6">
        <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest">Книга отзывов</p>
        <h1 className="font-display font-bold text-2xl text-ink">Модерация отзывов</h1>
      </div>

      <div className="flex flex-wrap gap-1 mb-6">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`text-xs font-mono px-3 py-2 border-2 border-ink ${
              filter === f ? 'bg-ink text-paper' : 'bg-paper text-ink-faint hover:bg-desk'
            }`}
          >
            {FILTER_LABEL[f]}
          </button>
        ))}
      </div>

      {error && <p className="text-stamp-red text-sm mb-4">{error}</p>}
      {loadingReviews && <p className="text-ink-faint font-mono text-sm">загрузка…</p>}
      {!loadingReviews && filtered.length === 0 && <p className="text-ink-faint">Отзывов нет.</p>}

      <div className="border-t-2 border-ink">
        {filtered.map((r) => (
          <div key={r.id} className={`border-b border-line py-4 ${r.hidden ? 'opacity-50' : ''}`}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-stamp-amber text-sm">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
              <button
                onClick={() => toggleHidden(r)}
                disabled={busyId === r.id}
                className="text-xs font-mono uppercase px-3 py-1.5 border-2 border-ink text-ink-faint hover:bg-desk disabled:opacity-50"
              >
                {busyId === r.id ? '…' : r.hidden ? 'показать' : 'скрыть'}
              </button>
            </div>
            {r.comment && <p className="text-ink text-sm mb-2">{r.comment}</p>}
            <p className="text-xs text-ink-faint">
              {r.author.name} → {r.order.executor?.user.name ?? '—'} · «{r.order.description.slice(0, 60)}»
            </p>
          </div>
        ))}
      </div>
    </main>
  );
}
