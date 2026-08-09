'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

// "Шапка бланка" — вместо обычного SaaS-хедера: номер слева (как штамп
// бюро), название по центру-лево набрано разрядкой, справа — сторона,
// от чьего лица сейчас заполняется документ (роль).
export function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="border-b-2 border-ink bg-paper">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="font-display font-bold text-2xl tracking-wide text-ink">НАРЯД</span>
          <span className="font-mono text-[10px] text-ink-faint hidden sm:inline">служба заказов</span>
        </Link>
        <nav className="flex items-center gap-5 font-mono text-xs uppercase tracking-wide">
          {user ? (
            <>
              <Link
                href={user.role === 'ADMIN' ? '/admin' : user.role === 'EXECUTOR' ? '/executor' : '/client'}
                className="text-ink-faint hover:text-stamp-blue"
              >
                {user.role === 'ADMIN' ? 'заявки' : user.role === 'EXECUTOR' ? 'мои заказы' : 'мои наряды'}
              </Link>
              {user.role === 'EXECUTOR' && (
                <Link href="/executor/profile" className="text-ink-faint hover:text-stamp-blue">
                  профиль
                </Link>
              )}
              <span className="text-ink-faint normal-case font-body hidden sm:inline">{user.name}</span>
              <button onClick={logout} className="text-ink-faint hover:text-stamp-red">
                выйти
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-ink-faint hover:text-stamp-blue">
                вход
              </Link>
              <Link href="/register" className="bg-ink text-paper px-4 py-2 hover:bg-stamp-blue">
                регистрация
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
