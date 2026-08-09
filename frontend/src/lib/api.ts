// Единая точка входа для всех обращений к backend API.
// Заменяет собой все моковые CRUD-функции над window.storage из демо-прототипа.

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('naryad_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(body.message || `Ошибка запроса: ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  auth: {
    register: (data: { email: string; password: string; name: string; phone?: string; role?: 'CLIENT' | 'EXECUTOR' }) =>
      request<{ accessToken: string; user: import('./types').User }>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    login: (data: { email: string; password: string }) =>
      request<{ accessToken: string; user: import('./types').User }>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
    me: () => request<import('./types').User>('/auth/me'),
  },
  categories: {
    list: () => request<import('./types').Category[]>('/categories'),
    create: (data: { name: string; icon?: string }) =>
      request<import('./types').Category>('/categories', { method: 'POST', body: JSON.stringify(data) }),
    remove: (id: string) => request<{ deleted: true }>(`/categories/${id}`, { method: 'DELETE' }),
  },
  executors: {
    list: (categoryId?: string) => request<import('./types').Executor[]>(`/executors${categoryId ? `?categoryId=${categoryId}` : ''}`),
    get: (id: string) => request<import('./types').Executor>(`/executors/${id}`),
    me: () => request<import('./types').Executor>('/executors/me'),
    updateMe: (data: { bio?: string; categoryIds?: string[] }) =>
      request<import('./types').Executor>('/executors/me', { method: 'PATCH', body: JSON.stringify(data) }),
  },
  orders: {
    create: (data: {
      description: string; categoryId: string; budget?: number; desiredDate?: string;
      address?: string; contactName: string; contactPhone: string;
    }) => request<import('./types').Order>('/orders', { method: 'POST', body: JSON.stringify(data) }),
    mine: () => request<import('./types').Order[]>('/orders/mine'),
    allForAdmin: (status?: string) => request<import('./types').Order[]>(`/orders${status ? `?status=${status}` : ''}`),
    get: (id: string) => request<import('./types').Order>(`/orders/${id}`),
    // Переходы жизненного цикла — см. backend/src/orders/orders.controller.ts
    adminReview: (id: string) => request<import('./types').Order>(`/orders/${id}/review`, { method: 'PATCH' }),
    adminApprove: (id: string) => request<import('./types').Order>(`/orders/${id}/approve`, { method: 'PATCH' }),
    assign: (id: string, executorId: string) =>
      request<import('./types').Order>(`/orders/${id}/assign`, { method: 'PATCH', body: JSON.stringify({ executorId }) }),
    executorAccept: (id: string) => request<import('./types').Order>(`/orders/${id}/accept`, { method: 'PATCH' }),
    executorDecline: (id: string) => request<import('./types').Order>(`/orders/${id}/decline`, { method: 'PATCH' }),
    executorStart: (id: string) => request<import('./types').Order>(`/orders/${id}/start`, { method: 'PATCH' }),
    executorRequestConfirmation: (id: string) => request<import('./types').Order>(`/orders/${id}/request-confirmation`, { method: 'PATCH' }),
    clientConfirm: (id: string) => request<import('./types').Order>(`/orders/${id}/confirm`, { method: 'PATCH' }),
    cancel: (id: string) => request<import('./types').Order>(`/orders/${id}/cancel`, { method: 'PATCH' }),
    dispute: (id: string) => request<import('./types').Order>(`/orders/${id}/dispute`, { method: 'PATCH' }),
  },
  messages: {
    list: (orderId: string) => request<import('./types').Message[]>(`/orders/${orderId}/messages`),
    send: (orderId: string, text: string) =>
      request<import('./types').Message>(`/orders/${orderId}/messages`, { method: 'POST', body: JSON.stringify({ text }) }),
  },
  users: {
    list: () => request<import('./types').User[]>('/users'),
  },
  admin: {
    stats: () => request<import('./types').AdminStats>('/admin/stats'),
  },
  reviews: {
    create: (orderId: string, data: { rating: number; comment?: string }) =>
      request(`/orders/${orderId}/review`, { method: 'POST', body: JSON.stringify(data) }),
    listForAdmin: () => request<import('./types').ReviewAdmin[]>('/reviews'),
    hide: (id: string) => request<import('./types').ReviewAdmin>(`/reviews/${id}/hide`, { method: 'PATCH' }),
    unhide: (id: string) => request<import('./types').ReviewAdmin>(`/reviews/${id}/unhide`, { method: 'PATCH' }),
  },
};
