'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { AdminStats, OrderStatus } from '@/lib/types';
import { STATUS_LABELS } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';

// Простая статистика без сторонних chart-библиотек — горизонтальные
// бары на чистом Tailwind, в духе бухгалтерской ведомости. Никакой
// "выручки": платформа не обрабатывает платежи, а budget в заказе —
// заявленная клиентом сумма, а не транзакция, агрегировать её как
// доход было бы недостоверно (см. NEXT-SESSION.md).
export default function AdminStatsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (!loading && user && user.role !== 'ADMIN') router.push('/');
  }, [loading, user, router]);

  useEffect(() => {
    if (user?.role !== 'ADMIN') return;
    api.admin.stats().then(setStats).catch((err) => setError(err.message));
  }, [user]);

  if (error) return <main className="max-w-2xl mx-auto px-4 py-8"><p className="text-stamp-red text-sm">{error}</p></main>;
  if (!stats) return <main className="max-w-2xl mx-auto px-4 py-8"><p className="text-ink-faint font-mono text-sm">загрузка…</p></main>;

  const statusEntries = Object.entries(stats.ordersByStatus) as [OrderStatus, number][];
  const maxStatusCount = Math.max(1, ...statusEntries.map(([, n]) => n));

  return (
    <main className="max-w-2xl mx-auto px-4 py-8">
      <div className="border-b-2 border-ink pb-3 mb-6">
        <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest">Сводная ведомость</p>
        <h1 className="font-display font-bold text-2xl text-ink">Статистика</h1>
      </div>

      <div className="grid grid-cols-3 border-t-2 border-l-2 border-ink mb-8">
        {[
          ['Всего нарядов', stats.totalOrders],
          ['Пользователей', stats.totalUsers],
          ['Исполнителей', stats.totalExecutors],
        ].map(([label, value]) => (
          <div key={label as string} className="border-r-2 border-b-2 border-ink bg-paper p-4 text-center">
            <p className="font-mono text-2xl text-ink">{value}</p>
            <p className="font-mono text-[10px] text-ink-faint uppercase tracking-widest mt-1">{label}</p>
          </div>
        ))}
      </div>

      <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-3">Заказы по статусам</p>
      <div className="space-y-2 mb-8">
        {statusEntries.map(([status, count]) => (
          <div key={status} className="flex items-center gap-3">
            <span className="w-40 shrink-0 text-xs font-mono text-ink-faint uppercase truncate">{STATUS_LABELS[status].short}</span>
            <div className="flex-1 bg-desk border border-line h-5 relative">
              <div className="bg-stamp-blue h-full" style={{ width: `${(count / maxStatusCount) * 100}%` }} />
            </div>
            <span className="w-8 text-right font-mono text-sm">{count}</span>
          </div>
        ))}
      </div>

      <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-3">Топ исполнителей</p>
      {stats.topExecutors.length === 0 && <p className="text-ink-faint text-sm">Пока нет исполнителей с завершёнными заказами.</p>}
      <div className="border-t-2 border-ink">
        {stats.topExecutors.map((e, i) => (
          <div key={i} className="border-b border-line py-2.5 flex items-center justify-between">
            <span className="text-sm">{e.name}</span>
            <span className="font-mono text-xs text-ink-faint">★ {e.ratingAvg.toFixed(1)} · {e.ordersCount} заказов</span>
          </div>
        ))}
      </div>
    </main>
  );
}
