// Типы соответствуют backend/prisma/schema.prisma 1:1.

export type Role = 'CLIENT' | 'EXECUTOR' | 'ADMIN';

export type OrderStatus =
  | 'NEW'
  | 'REVIEW'
  | 'SEARCHING'
  | 'ASSIGNED'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'AWAITING_CONFIRMATION'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'DISPUTE';

// Те же ключи и русские подписи, что были в ALL_STATUSES демо-прототипа —
// сохраняем 1:1 при переносе, чтобы визуально ничего не поменялось.
export const STATUS_LABELS: Record<OrderStatus, { label: string; short: string }> = {
  NEW: { label: 'Новая', short: 'Новая' },
  REVIEW: { label: 'На проверке', short: 'Проверка' },
  SEARCHING: { label: 'Поиск исполнителя', short: 'Поиск' },
  ASSIGNED: { label: 'Исполнитель назначен', short: 'Назначен' },
  CONFIRMED: { label: 'Исполнитель подтвердил', short: 'Подтверждён' },
  IN_PROGRESS: { label: 'Выполняется', short: 'В работе' },
  AWAITING_CONFIRMATION: { label: 'Ждёт подтверждения клиента', short: 'Ждёт клиента' },
  COMPLETED: { label: 'Завершено', short: 'Готово' },
  CANCELLED: { label: 'Отменено', short: 'Отменено' },
  DISPUTE: { label: 'Спор', short: 'Спор' },
};

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: Role;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string | null;
}

export interface Executor {
  id: string;
  userId: string;
  bio: string | null;
  ratingAvg: number;
  ordersCount: number;
  cancelRate: number;
  user: Pick<User, 'id' | 'name' | 'phone'>;
  categories: { category: Category }[];
}

export interface OrderStatusHistoryEntry {
  id: string;
  status: OrderStatus;
  changedAt: string;
}

export interface Order {
  id: string;
  description: string;
  categoryId: string;
  category: Category;
  budget: number | null;
  desiredDate: string | null;
  address: string | null;
  contactName: string;
  contactPhone: string;
  status: OrderStatus;
  clientId: string;
  client: Pick<User, 'id' | 'name' | 'phone'>;
  executorId: string | null;
  executor: (Pick<Executor, 'id' | 'ratingAvg'> & { user: Pick<User, 'id' | 'name' | 'phone'> }) | null;
  createdAt: string;
  statusHistory: OrderStatusHistoryEntry[];
  review: { id: string; rating: number; comment: string | null; hidden: boolean } | null;
}

export interface Message {
  id: string;
  orderId: string;
  senderId: string | null;
  senderRole: 'CLIENT' | 'EXECUTOR' | 'ADMIN' | 'SYSTEM';
  text: string;
  createdAt: string;
}

export interface AdminStats {
  totalUsers: number;
  totalExecutors: number;
  totalOrders: number;
  ordersByStatus: Partial<Record<OrderStatus, number>>;
  topExecutors: { name: string; ratingAvg: number; ordersCount: number }[];
}

export interface ReviewAdmin {
  id: string;
  rating: number;
  comment: string | null;
  hidden: boolean;
  createdAt: string;
  author: { id: string; name: string };
  order: { id: string; description: string; executor: { user: { id: string; name: string } } | null };
}
