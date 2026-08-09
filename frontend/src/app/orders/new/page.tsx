'use client';

import { Suspense } from 'react';
import { useEffect, useState, FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import type { Category } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';
import { Header } from '@/components/Header';

function NewOrderPageContent() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    description: searchParams.get('description') || '',
    categoryId: searchParams.get('categoryId') || '',
    budget: '',
    desiredDate: '',
    address: '',
    contactName: '',
    contactPhone: '',
  });

  useEffect(() => {
    api.categories.list().then(setCategories).catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [loading, user, router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const order = await api.orders.create({
        description: form.description,
        categoryId: form.categoryId,
        budget: form.budget ? Number(form.budget) : undefined,
        desiredDate: form.desiredDate || undefined,
        address: form.address || undefined,
        contactName: form.contactName,
        contactPhone: form.contactPhone,
      });
      router.push(`/client?orderCreated=${order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось создать заявку');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-xl mx-auto px-4 py-12">
        <div className="bg-paper border-2 border-ink p-6 sm:p-8">
          <p className="font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-1">Наряд-заказ</p>
          <h1 className="font-display font-bold text-2xl text-ink mb-6">Новая заявка</h1>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-1">Содержание работ</label>
              <textarea
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="field resize-none h-24"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-1">Категория</label>
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="field"
              >
                <option value="">выбрать</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-1">Бюджет, ₽</label>
                <input type="number" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} className="field" />
              </div>
              <div>
                <label className="block font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-1">Желаемый срок</label>
                <input value={form.desiredDate} onChange={(e) => setForm({ ...form, desiredDate: e.target.value })} className="field" />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-1">Адрес выполнения</label>
              <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="field" />
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-1">Контактное имя</label>
                <input required value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} className="field" />
              </div>
              <div>
                <label className="block font-mono text-[11px] text-ink-faint uppercase tracking-widest mb-1">Телефон</label>
                <input required value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} className="field" />
              </div>
            </div>

            {error && <p className="text-stamp-red text-sm">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-ink hover:bg-stamp-blue text-paper py-3 font-display font-bold tracking-wide disabled:opacity-50"
            >
              {submitting ? 'Отправляем…' : 'Оформить наряд'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

export default function NewOrderPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-desk flex items-center justify-center"><p className="text-ink-faint">загрузка...</p></div>}>
      <NewOrderPageContent />
    </Suspense>
  );
}
