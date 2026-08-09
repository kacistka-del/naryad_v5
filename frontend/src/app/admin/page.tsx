'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { Order, OrderStatus } from '@/lib/types';
import { STATUS_LABELS } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';
import { StatusStamp } from '@/components/StatusStamp';
import { AssignExecutorModal } from '@/components/AssignExecutorModal';

const FILTERS: (OrderStatus | 'ALL')[] = [
  'ALL', 'NEW', 'REVIEW', 'SEARCHING', 'ASSIGNED', 'CONFIRMED',
  'IN_PROGRESS', 'AWAITING_CONFIRMATION', 'COMPLETED', 'CANCELLED', 'DISPUTE',
];

export default function AdminOrdersPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [filter, setFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [assigningOrder, setAssigningOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (!loading && user && user.role !== 'ADMIN') router.push('/');
  }, [loading, user, router]);

  function reload() {
    setLoadingOrders(true);
    api.orders
      .allForAdmin(filter === 'ALL' ? undefined : filter)
      .then(setOrders)
      .catch((err) => setError(err.message))
      .finally(() => setLoadingOrders(false));
  }

  useEffect(() => {
    if (user?.role === 'ADMIN') reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, filter]);

  async function handleReview(order: Order) {
    await api.orders.adminReview(order.id);
    reload();
  }

  async function handleApprove(order: Order) {
    await api.orders.adminApprove(order.id);
    reload();
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <div className="border-b-2 border-ink pb-3 mb-6">
        <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest">Реестр нарядов</p>
        <h1 className="font-display font-bold text-2xl text-ink">Все заявки</h1>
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
              {f === 'ALL' ? 'все' : STATUS_LABELS[f].short}
            </button>
          ))}
        </div>

        {error && <p className="text-stamp-red text-sm mb-4">{error}</p>}
        {loadingOrders && <p className="text-ink-faint font-mono text-sm">загрузка…</p>}
        {!loadingOrders && orders.length === 0 && <p className="text-ink-faint">Заявок нет.</p>}

        <div className="border-t-2 border-ink">
          {orders.map((order) => (
            <div key={order.id} className="border-b border-line py-4 flex items-center justify-between gap-4">
              <button onClick={() => router.push(`/orders/${order.id}`)} className="min-w-0 flex-1 text-left">
                <div className="flex items-center gap-3 mb-1">
                  <span className="font-mono text-xs text-ink-faint">{order.category.name}</span>
                  <span className="font-mono text-xs text-ink-faint">{new Date(order.createdAt).toLocaleDateString('ru-RU')}</span>
                </div>
                <p className="text-ink truncate hover:text-stamp-blue">{order.description}</p>
                <p className="text-xs text-ink-faint mt-1">
                  Заказчик: {order.client.name}
                  {order.executor && ` · Исполнитель: ${order.executor.user.name}`}
                </p>
              </button>
              <div className="flex items-center gap-2 shrink-0">
                <StatusStamp status={order.status} />
                {order.status === 'NEW' && (
                  <button onClick={() => handleReview(order)} className="bg-ink hover:bg-stamp-blue text-paper text-xs font-mono uppercase px-3 py-2">
                    в обработку
                  </button>
                )}
                {order.status === 'REVIEW' && (
                  <button onClick={() => handleApprove(order)} className="bg-ink hover:bg-stamp-blue text-paper text-xs font-mono uppercase px-3 py-2">
                    одобрить
                  </button>
                )}
                {order.status === 'SEARCHING' && (
                  <button onClick={() => setAssigningOrder(order)} className="bg-stamp-blue text-paper text-xs font-mono uppercase px-3 py-2">
                    назначить
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

      {assigningOrder && (
        <AssignExecutorModal
          categoryId={assigningOrder.categoryId}
          onClose={() => setAssigningOrder(null)}
          onAssign={async (executorId) => {
            await api.orders.assign(assigningOrder.id, executorId);
            reload();
          }}
        />
      )}
    </main>
  );
}
