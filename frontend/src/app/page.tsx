'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { Category } from '@/lib/types';
import { Header } from '@/components/Header';

// Главная — не "заголовок + строка поиска по центру" (шаблонный SaaS-hero),
// а сама страница оформлена как бланк наряда: номер, дата, разлинованное
// поле описания задачи. Пользователь буквально "заполняет наряд".
export default function HomePage() {
  const [task, setTask] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [blankNo] = useState(() => String(Math.floor(100000 + Math.random() * 899999)));
  const router = useRouter();

  useEffect(() => {
    api.categories.list().then(setCategories).catch(() => setCategories([]));
  }, []);

  function handleSubmit() {
    const params = task.trim() ? `?description=${encodeURIComponent(task.trim())}` : '';
    router.push(`/orders/new${params}`);
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-paper border-2 border-ink p-6 sm:p-10">
          <div className="flex items-start justify-between border-b-2 border-ink pb-4 mb-8">
            <div>
              <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest">Бланк №</p>
              <p className="font-mono text-lg text-ink">{blankNo}</p>
            </div>
            <div className="text-right">
              <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest">Дата</p>
              <p className="font-mono text-lg text-ink">{new Date().toLocaleDateString('ru-RU')}</p>
            </div>
          </div>

          <h1 className="font-display font-bold text-3xl text-ink mb-1">Наряд на выполнение работ</h1>
          <p className="text-ink-faint text-sm mb-6">
            Опишите задачу своими словами — не нужно заранее знать, какой специалист нужен.
          </p>

          <label className="block font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-2">
            Содержание работ
          </label>
          <textarea
            value={task}
            onChange={(e) => setTask(e.target.value)}
            placeholder="например: установить кондиционер в спальне"
            rows={3}
            className="field resize-none text-lg mb-8"
          />

          <button
            onClick={handleSubmit}
            className="w-full bg-ink hover:bg-stamp-blue text-paper py-3 font-display font-bold text-lg tracking-wide"
          >
            Оформить наряд →
          </button>
        </div>

        <div className="mt-10">
          <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-3">Категории работ</p>
          <div className="grid grid-cols-3 sm:grid-cols-5 border-t-2 border-l-2 border-ink">
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => router.push(`/orders/new?categoryId=${c.id}`)}
                className="border-r-2 border-b-2 border-ink bg-paper hover:bg-desk p-4 text-sm text-left"
              >
                <div className="text-xl mb-1">{c.icon}</div>
                {c.name}
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
