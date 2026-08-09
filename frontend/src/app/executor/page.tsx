'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { Order } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';
import { Header } from '@/components/Header';
import { StatusStamp } from '@/components/StatusStamp';

export default function ExecutorDashboard() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (!loading && user && user.role !== 'EXECUTOR') router.push('/');
  }, [loading, user, router]);

  function reload() {
    setLoadingOrders(true);
    api.orders.mine().then(setOrders).finally(() => setLoadingOrders(false));
  }

  useEffect(() => {
    if (user?.role === 'EXECUTOR') reload();
  }, [user]);

  async function runAction(id: string, action: () => Promise<Order>) {
    setBusyId(id);
    setError(null);
    try {
      await action();
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось выполнить действие');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-3xl mx-auto px-4 py-12">
        <div className="border-b-2 border-ink pb-3 mb-6">
          <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest">Наряд-лист исполнителя</p>
          <h1 className="font-display font-bold text-2xl text-ink">Текущие заказы</h1>
        </div>

        {error && <p className="text-stamp-red text-sm mb-4">{error}</p>}
        {loadingOrders && <p className="text-ink-faint font-mono text-sm">загрузка…</p>}
        {!loadingOrders && orders.length === 0 && <p className="text-ink-faint">Заказов пока нет.</p>}

        <div className="border-t-2 border-ink">
          {orders.map((order) => (
            <div key={order.id} className="border-b border-line py-4 px-2">
              <div className="flex items-start justify-between gap-4 mb-3">
                <button onClick={() => router.push(`/orders/${order.id}`)} className="min-w-0 text-left">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-mono text-xs text-ink-faint">{new Date(order.createdAt).toLocaleDateString('ru-RU')}</span>
                  </div>
                  <p className="text-ink truncate hover:text-stamp-blue">{order.description}</p>
                  <p className="text-sm text-ink-faint mt-1">Заказчик: {order.client.name}</p>
                </button>
                <StatusStamp status={order.status} className="shrink-0" />
              </div>

              <div className="flex gap-2">
                {order.status === 'ASSIGNED' && (
                  <>
                    <button
                      disabled={busyId === order.id}
                      onClick={() => runAction(order.id, () => api.orders.executorAccept(order.id))}
                      className="bg-ink hover:bg-stamp-blue text-paper text-xs font-mono uppercase px-3 py-2 disabled:opacity-50"
                    >
                      Принять
                    </button>
                    <button
                      disabled={busyId === order.id}
                      onClick={() => runAction(order.id, () => api.orders.executorDecline(order.id))}
                      className="border-2 border-line text-ink-faint text-xs font-mono uppercase px-3 py-2 disabled:opacity-50"
                    >
                      Отказаться
                    </button>
                  </>
                )}
                {order.status === 'CONFIRMED' && (
                  <button
                    disabled={busyId === order.id}
                    onClick={() => runAction(order.id, () => api.orders.executorStart(order.id))}
                    className="bg-ink hover:bg-stamp-blue text-paper text-xs font-mono uppercase px-3 py-2 disabled:opacity-50"
                  >
                    Начать работу
                  </button>
                )}
                {order.status === 'IN_PROGRESS' && (
                  <button
                    disabled={busyId === order.id}
                    onClick={() => runAction(order.id, () => api.orders.executorRequestConfirmation(order.id))}
                    className="bg-ink hover:bg-stamp-blue text-paper text-xs font-mono uppercase px-3 py-2 disabled:opacity-50"
                  >
                    Сдать на проверку
                  </button>
                )}
                <button
                  onClick={() => router.push(`/orders/${order.id}`)}
                  className="text-xs font-mono uppercase px-3 py-2 text-ink-faint hover:text-stamp-blue"
                >
                  чат →
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
