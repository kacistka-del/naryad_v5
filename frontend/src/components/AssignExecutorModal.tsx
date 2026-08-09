'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Executor } from '@/lib/types';

export function AssignExecutorModal({
  categoryId,
  onAssign,
  onClose,
}: {
  categoryId: string;
  onAssign: (executorId: string) => Promise<void>;
  onClose: () => void;
}) {
  const [executors, setExecutors] = useState<Executor[]>([]);
  const [loading, setLoading] = useState(true);
  const [assigningId, setAssigningId] = useState<string | null>(null);

  useEffect(() => {
    api.executors.list(categoryId).then(setExecutors).finally(() => setLoading(false));
  }, [categoryId]);

  async function handleAssign(executorId: string) {
    setAssigningId(executorId);
    try {
      await onAssign(executorId);
      onClose();
    } finally {
      setAssigningId(null);
    }
  }

  return (
    <div className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50 px-4">
      <div className="bg-paper max-w-md w-full max-h-[80vh] overflow-y-auto border-2 border-ink">
        <div className="flex items-center justify-between p-4 border-b-2 border-ink">
          <div>
            <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest">Наряд-требование</p>
            <h2 className="font-display font-bold text-lg text-ink">Назначить исполнителя</h2>
          </div>
          <button onClick={onClose} className="text-ink-faint hover:text-stamp-red text-lg">
            ✕
          </button>
        </div>
        <div className="p-2">
          {loading && <p className="text-ink-faint text-sm font-mono p-2">загрузка…</p>}
          {!loading && executors.length === 0 && (
            <p className="text-ink-faint text-sm p-2">Нет исполнителей в этой категории.</p>
          )}
          {executors.map((ex) => (
            <div key={ex.id} className="border-b border-line p-3 flex items-center justify-between">
              <div>
                <p className="text-ink font-medium">{ex.user.name}</p>
                <p className="text-xs text-ink-faint font-mono">
                  ★ {ex.ratingAvg.toFixed(1)} · {ex.ordersCount} заказов · отмены {(ex.cancelRate * 100).toFixed(0)}%
                </p>
              </div>
              <button
                onClick={() => handleAssign(ex.id)}
                disabled={assigningId === ex.id}
                className="bg-ink hover:bg-stamp-blue text-paper text-sm px-3 py-2 disabled:opacity-50"
              >
                {assigningId === ex.id ? '…' : 'Выбрать'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
