'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { User, Role } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';

const ROLE_LABEL: Record<Role, string> = { CLIENT: 'заказчик', EXECUTOR: 'исполнитель', ADMIN: 'админ' };
const FILTERS: (Role | 'ALL')[] = ['ALL', 'CLIENT', 'EXECUTOR', 'ADMIN'];

// Список пользователей для админа. Редактирование роли сознательно
// не реализовано в этой фазе: смена CLIENT→EXECUTOR требует создавать
// executorProfile "на лету", а EXECUTOR→CLIENT — решать, что делать
// с его текущими заказами. Это отдельная, более рискованная задача —
// см. NEXT-SESSION.md, раздел P1.
export default function AdminUsersPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [filter, setFilter] = useState<Role | 'ALL'>('ALL');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (!loading && user && user.role !== 'ADMIN') router.push('/');
  }, [loading, user, router]);

  useEffect(() => {
    if (user?.role !== 'ADMIN') return;
    api.users.list().then(setUsers).catch((err) => setError(err.message)).finally(() => setLoadingUsers(false));
  }, [user]);

  const filtered = filter === 'ALL' ? users : users.filter((u) => u.role === filter);

  return (
    <main className="max-w-3xl mx-auto px-4 py-8">
      <div className="border-b-2 border-ink pb-3 mb-6">
        <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest">Личный состав</p>
        <h1 className="font-display font-bold text-2xl text-ink">Пользователи</h1>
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
            {f === 'ALL' ? 'все' : ROLE_LABEL[f]}
          </button>
        ))}
      </div>

      {error && <p className="text-stamp-red text-sm mb-4">{error}</p>}
      {loadingUsers && <p className="text-ink-faint font-mono text-sm">загрузка…</p>}
      {!loadingUsers && filtered.length === 0 && <p className="text-ink-faint">Никого не найдено.</p>}

      <div className="border-t-2 border-ink">
        {filtered.map((u) => (
          <div key={u.id} className="border-b border-line py-3 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-ink truncate">{u.name}</p>
              <p className="text-xs text-ink-faint truncate">{u.email}{u.phone ? ` · ${u.phone}` : ''}</p>
            </div>
            <div className="text-right shrink-0">
              <span className="font-mono text-[11px] uppercase tracking-wide text-ink-faint">{ROLE_LABEL[u.role]}</span>
              <p className="text-xs text-ink-faint mt-0.5">{new Date(u.createdAt).toLocaleDateString('ru-RU')}</p>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
