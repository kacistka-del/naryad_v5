'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Header } from '@/components/Header';

// Общая "шапка бланка" для всей админки — вкладки вместо отдельной
// навигации на каждой странице. Разделы: заявки, пользователи,
// категории, отзывы, статистика.
const TABS = [
  { href: '/admin', label: 'заявки' },
  { href: '/admin/users', label: 'пользователи' },
  { href: '/admin/categories', label: 'категории' },
  { href: '/admin/reviews', label: 'отзывы' },
  { href: '/admin/stats', label: 'статистика' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen">
      <Header />
      <div className="border-b-2 border-ink bg-paper">
        <nav className="max-w-5xl mx-auto px-4 flex gap-1 overflow-x-auto">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className={`px-4 py-3 font-mono text-xs uppercase tracking-wide whitespace-nowrap border-b-2 ${
                pathname === t.href ? 'border-stamp-blue text-ink' : 'border-transparent text-ink-faint hover:text-ink'
              }`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      </div>
      {children}
    </div>
  );
}
