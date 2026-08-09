import type { OrderStatus } from '@/lib/types';

// Печать статуса — сигнатурный визуальный элемент продукта (docs/DESIGN.md).
// Цвет кодирует КАТЕГОРИЮ статуса (не украшение, а информация):
// серый — заявка ещё не в работе, синий — в работе, янтарный — ожидание
// стороны, зелёный — успешно завершено, красный — отменено/спор.
const STAMP: Record<OrderStatus, { text: string; color: string }> = {
  NEW: { text: 'принято', color: 'text-ink-faint' },
  REVIEW: { text: 'на проверке', color: 'text-ink-faint' },
  SEARCHING: { text: 'поиск исполнителя', color: 'text-stamp-amber' },
  ASSIGNED: { text: 'исполнитель назначен', color: 'text-stamp-blue' },
  CONFIRMED: { text: 'подтверждено', color: 'text-stamp-blue' },
  IN_PROGRESS: { text: 'в работе', color: 'text-stamp-blue' },
  AWAITING_CONFIRMATION: { text: 'на сдаче', color: 'text-stamp-amber' },
  COMPLETED: { text: 'выполнено', color: 'text-stamp-green' },
  CANCELLED: { text: 'отменено', color: 'text-stamp-red' },
  DISPUTE: { text: 'спор', color: 'text-stamp-red' },
};

export function StatusStamp({
  status,
  animate = false,
  className = '',
}: {
  status: OrderStatus;
  animate?: boolean;
  className?: string;
}) {
  const s = STAMP[status];
  return (
    <span key={animate ? status : undefined} className={`stamp ${s.color} ${animate ? 'animate-stampdown' : ''} ${className}`}>
      {s.text}
    </span>
  );
}
