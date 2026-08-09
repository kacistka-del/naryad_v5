'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { Order } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';
import { Header } from '@/components/Header';
import { StatusStamp } from '@/components/StatusStamp';

// Список — не карточки с тенями, а строки бухгалтерской книги: тонкая
// линовка, номер наряда моноширинным, без скруглений.
export default function ClientDashboard() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (!loading && user && user.role !== 'CLIENT') router.push('/');
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    api.orders.mine().then(setOrders).finally(() => setLoadingOrders(false));
  }, [user]);

  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-3xl mx-auto px-4 py-12">
        <div className="flex items-end justify-between border-b-2 border-ink pb-3 mb-6">
          <div>
            <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest">Книга учёта</p>
            <h1 className="font-display font-bold text-2xl text-ink">Мои наряды</h1>
          </div>
          <button
            onClick={() => router.push('/orders/new')}
            className="bg-ink hover:bg-stamp-blue text-paper px-4 py-2 text-sm font-mono uppercase tracking-wide"
          >
            + новый наряд
          </button>
        </div>

        {loadingOrders && <p className="text-ink-faint font-mono text-sm">загрузка…</p>}
        {!loadingOrders && orders.length === 0 && <p className="text-ink-faint">Заявок пока нет.</p>}

        <div className="border-t-2 border-ink">
          {orders.map((order) => (
            <button
              key={order.id}
              onClick={() => router.push(`/orders/${order.id}`)}
              className="w-full text-left border-b border-line py-4 flex items-start justify-between gap-4 hover:bg-paper px-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-3 mb-1">
                  <span className="font-mono text-xs text-ink-faint">{order.category.name}</span>
                  <span className="font-mono text-xs text-ink-faint">{new Date(order.createdAt).toLocaleDateString('ru-RU')}</span>
                </div>
                <p className="text-ink truncate">{order.description}</p>
                {order.executor && <p className="text-sm text-ink-faint mt-1">Исполнитель: {order.executor.user.name}</p>}
              </div>
              <StatusStamp status={order.status} className="shrink-0" />
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
