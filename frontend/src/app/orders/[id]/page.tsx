'use client';

import { useEffect, useState, useRef, FormEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { Order, Message } from '@/lib/types';
import { STATUS_LABELS } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';
import { Header } from '@/components/Header';
import { StatusStamp } from '@/components/StatusStamp';
import { AssignExecutorModal } from '@/components/AssignExecutorModal';

const POLL_MS = 4000;

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading } = useAuth();
  const router = useRouter();

  const [order, setOrder] = useState<Order | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [justStamped, setJustStamped] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAssign, setShowAssign] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [loading, user, router]);

  function reloadOrder() {
    api.orders.get(id).then(setOrder).catch((err) => setError(err.message));
  }

  useEffect(() => {
    if (!user) return;
    reloadOrder();
  }, [user, id]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    function poll() {
      api.messages.list(id).then((m) => !cancelled && setMessages(m)).catch(() => {});
    }
    poll();
    const interval = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [user, id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    const sent = text;
    setText('');
    try {
      const msg = await api.messages.send(id, sent);
      setMessages((prev) => [...prev, msg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось отправить сообщение');
    }
  }

  async function runAction(action: () => Promise<Order>) {
    setBusy(true);
    setError(null);
    try {
      const updated = await action();
      setOrder(updated);
      setJustStamped(true);
      setTimeout(() => setJustStamped(false), 400);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось выполнить действие');
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitReview(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.reviews.create(id, { rating, comment: comment || undefined });
      setReviewSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось отправить отзыв');
    } finally {
      setBusy(false);
    }
  }

  if (!order || !user) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="max-w-3xl mx-auto px-4 py-12">
          {error ? (
            <div className="bg-paper border-2 border-stamp-red p-6">
              <p className="font-mono text-[11px] text-stamp-red uppercase tracking-widest mb-1">Отказано</p>
              <p className="text-ink">{error}</p>
            </div>
          ) : (
            <p className="text-ink-faint font-mono text-sm">загрузка…</p>
          )}
        </main>
      </div>
    );
  }

  const isClient = order.clientId === user.id;
  const isExecutor = order.executor?.user.id === user.id;
  const isAdmin = user.role === 'ADMIN';
  const isActive = !['COMPLETED', 'CANCELLED'].includes(order.status);
  const shortId = order.id.slice(-6).toUpperCase();

  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-3xl mx-auto px-4 py-12">
        {/* --- Бланк наряда --- */}
        <div className="bg-paper border-2 border-ink p-6 sm:p-8 mb-6 relative overflow-hidden">
          <div className="flex items-start justify-between border-b-2 border-ink pb-4 mb-5">
            <div>
              <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest">Наряд №</p>
              <p className="font-mono text-lg text-ink">{shortId}</p>
            </div>
            <div className="text-right">
              <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest">Выдан</p>
              <p className="font-mono text-sm text-ink">{new Date(order.createdAt).toLocaleDateString('ru-RU')}</p>
            </div>
            <div className={justStamped ? 'animate-stampdown' : ''}>
              <StatusStamp status={order.status} />
            </div>
          </div>

          <p className="text-ink text-lg mb-5">{order.description}</p>

          <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm border-t border-line pt-4 mb-5">
            <div>
              <p className="font-mono text-[10px] text-ink-faint uppercase tracking-widest">Категория</p>
              <p className="text-ink">{order.category.name}</p>
            </div>
            {order.budget && (
              <div>
                <p className="font-mono text-[10px] text-ink-faint uppercase tracking-widest">Бюджет</p>
                <p className="text-ink">{order.budget} ₽</p>
              </div>
            )}
            {order.address && (
              <div>
                <p className="font-mono text-[10px] text-ink-faint uppercase tracking-widest">Адрес</p>
                <p className="text-ink">{order.address}</p>
              </div>
            )}
            {order.desiredDate && (
              <div>
                <p className="font-mono text-[10px] text-ink-faint uppercase tracking-widest">Срок</p>
                <p className="text-ink">{order.desiredDate}</p>
              </div>
            )}
            <div>
              <p className="font-mono text-[10px] text-ink-faint uppercase tracking-widest">Заказчик</p>
              <p className="text-ink">{order.client.name}</p>
            </div>
            {order.executor && (
              <div>
                <p className="font-mono text-[10px] text-ink-faint uppercase tracking-widest">Исполнитель</p>
                <p className="text-ink">{order.executor.user.name}</p>
              </div>
            )}
          </div>

          {error && <p className="text-stamp-red text-sm mb-3">{error}</p>}

          <div className="flex flex-wrap gap-2">
            {isAdmin && order.status === 'NEW' && (
              <button disabled={busy} onClick={() => runAction(() => api.orders.adminReview(id))} className="bg-ink hover:bg-stamp-blue text-paper text-xs font-mono uppercase px-3 py-2 disabled:opacity-50">
                взять в обработку
              </button>
            )}
            {isAdmin && order.status === 'REVIEW' && (
              <button disabled={busy} onClick={() => runAction(() => api.orders.adminApprove(id))} className="bg-ink hover:bg-stamp-blue text-paper text-xs font-mono uppercase px-3 py-2 disabled:opacity-50">
                одобрить и искать исполнителя
              </button>
            )}
            {isAdmin && order.status === 'SEARCHING' && (
              <button onClick={() => setShowAssign(true)} className="bg-stamp-blue text-paper text-xs font-mono uppercase px-3 py-2">
                назначить исполнителя
              </button>
            )}
            {isExecutor && order.status === 'ASSIGNED' && (
              <>
                <button disabled={busy} onClick={() => runAction(() => api.orders.executorAccept(id))} className="bg-ink hover:bg-stamp-blue text-paper text-xs font-mono uppercase px-3 py-2 disabled:opacity-50">
                  принять
                </button>
                <button disabled={busy} onClick={() => runAction(() => api.orders.executorDecline(id))} className="border-2 border-line text-ink-faint text-xs font-mono uppercase px-3 py-2 disabled:opacity-50">
                  отказаться
                </button>
              </>
            )}
            {isExecutor && order.status === 'CONFIRMED' && (
              <button disabled={busy} onClick={() => runAction(() => api.orders.executorStart(id))} className="bg-ink hover:bg-stamp-blue text-paper text-xs font-mono uppercase px-3 py-2 disabled:opacity-50">
                начать работу
              </button>
            )}
            {isExecutor && order.status === 'IN_PROGRESS' && (
              <button disabled={busy} onClick={() => runAction(() => api.orders.executorRequestConfirmation(id))} className="bg-ink hover:bg-stamp-blue text-paper text-xs font-mono uppercase px-3 py-2 disabled:opacity-50">
                сдать на проверку
              </button>
            )}
            {isClient && order.status === 'AWAITING_CONFIRMATION' && (
              <button disabled={busy} onClick={() => runAction(() => api.orders.clientConfirm(id))} className="bg-stamp-green text-paper text-xs font-mono uppercase px-3 py-2 disabled:opacity-50">
                подтвердить завершение
              </button>
            )}
            {(isClient || isExecutor || isAdmin) && isActive && (
              <button disabled={busy} onClick={() => runAction(() => api.orders.cancel(id))} className="border-2 border-line text-ink-faint text-xs font-mono uppercase px-3 py-2 disabled:opacity-50">
                отменить
              </button>
            )}
            {(isClient || isExecutor) && isActive && order.status !== 'NEW' && (
              <button disabled={busy} onClick={() => runAction(() => api.orders.dispute(id))} className="border-2 border-stamp-red text-stamp-red text-xs font-mono uppercase px-3 py-2 disabled:opacity-50">
                открыть спор
              </button>
            )}
          </div>
        </div>

        {/* --- История: цепочка печатей (реальный audit trail, не декор) --- */}
        {order.statusHistory.length > 0 && (
          <div className="mb-6">
            <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-3">История наряда</p>
            <div className="border-l-2 border-ink pl-5 space-y-4">
              {order.statusHistory.map((h) => (
                <div key={h.id} className="relative">
                  <div className="absolute -left-[26px] top-1 w-2.5 h-2.5 bg-ink rounded-full" />
                  <div className="flex items-center gap-3">
                    <StatusStamp status={h.status} />
                    <span className="font-mono text-xs text-ink-faint">
                      {new Date(h.changedAt).toLocaleString('ru-RU')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* --- Заказать снова (после завершения) --- */}
        {isClient && order.status === 'COMPLETED' && (
          <button
            onClick={() => router.push(`/orders/new?description=${encodeURIComponent(order.description)}&categoryId=${order.categoryId}`)}
            className="w-full border-2 border-ink text-ink hover:bg-desk py-3 mb-6 font-mono text-xs uppercase tracking-wide"
          >
            ↻ заказать снова
          </button>
        )}

        {/* --- Отзыв клиента после завершения --- */}
        {isClient && order.status === 'COMPLETED' && !order.review && !reviewSubmitted && (
          <form onSubmit={handleSubmitReview} className="bg-paper border-2 border-ink p-6 mb-6 space-y-3">
            <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest">Акт приёмки работ</p>
            <h2 className="font-display font-bold text-lg text-ink mb-1">Оставить отзыв</h2>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button type="button" key={n} onClick={() => setRating(n)} className={`text-2xl ${n <= rating ? 'text-stamp-amber' : 'text-line'}`}>
                  ★
                </button>
              ))}
            </div>
            <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Комментарий (необязательно)" className="field resize-none h-20" />
            <button type="submit" disabled={busy} className="bg-ink hover:bg-stamp-blue text-paper px-4 py-2 text-sm font-mono uppercase disabled:opacity-50">
              {busy ? 'отправляем…' : 'отправить отзыв'}
            </button>
          </form>
        )}
        {reviewSubmitted && <p className="text-stamp-green text-sm mb-6 font-mono uppercase tracking-wide">✓ спасибо за отзыв</p>}

        {/* --- Чат: подшитая переписка по наряду --- */}
        <div className="bg-paper border-2 border-ink flex flex-col h-96">
          <div className="px-4 py-3 border-b-2 border-ink">
            <p className="font-mono text-[10px] text-ink-faint uppercase tracking-widest">Переписка по наряду</p>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {messages.map((m) => (
              <div key={m.id} className={`text-sm ${m.senderId === user.id ? 'text-right' : ''}`}>
                <span
                  className={`inline-block px-3 py-2 max-w-[80%] ${
                    m.senderRole === 'SYSTEM'
                      ? 'bg-desk text-ink-faint font-mono text-xs'
                      : m.senderId === user.id
                        ? 'bg-ink text-paper'
                        : 'bg-desk text-ink'
                  }`}
                >
                  {m.text}
                </span>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          <form onSubmit={handleSend} className="flex border-t-2 border-ink">
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="сообщение…" className="flex-1 px-4 py-3 bg-transparent outline-none text-ink placeholder:text-ink-faint" />
            <button type="submit" className="bg-ink hover:bg-stamp-blue text-paper px-5 font-mono">
              →
            </button>
          </form>
        </div>

        {showAssign && (
          <AssignExecutorModal
            categoryId={order.categoryId}
            onClose={() => setShowAssign(false)}
            onAssign={async (executorId) => {
              const updated = await api.orders.assign(id, executorId);
              setOrder(updated);
            }}
          />
        )}
      </main>
    </div>
  );
}
