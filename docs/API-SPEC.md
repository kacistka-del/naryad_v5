# НАРЯД — API Spec (v0.1, MVP backend)

Базовый URL: `http://localhost:3001/api`. Авторизация: `Authorization: Bearer <accessToken>`.
Ошибки — единый формат: `{ "statusCode": number, "message": string | string[] }`.

## Auth
| Метод | Путь | Роль | Описание |
|---|---|---|---|
| POST | `/auth/register` | — | `{ email, password, name, phone?, role? }` → `{ accessToken, user }` |
| POST | `/auth/login` | — | `{ email, password }` → `{ accessToken, user }` |
| GET | `/auth/me` | любой | текущий пользователь |

## Users
| Метод | Путь | Роль | Описание |
|---|---|---|---|
| GET | `/users` | ADMIN | все пользователи |
| GET | `/users/:id` | ADMIN | один пользователь |
| PATCH | `/users/me` | любой | обновить своё имя/телефон |

## Categories
| Метод | Путь | Роль | Описание |
|---|---|---|---|
| GET | `/categories` | публично | список категорий (БД, не хардкод — PRD §11) |
| POST | `/categories` | ADMIN | `{ name, icon? }` |
| DELETE | `/categories/:id` | ADMIN | удалить |

## Executors
| Метод | Путь | Роль | Описание |
|---|---|---|---|
| GET | `/executors?categoryId=` | публично | список исполнителей, опц. фильтр по категории |
| GET | `/executors/:id` | публично | один исполнитель |
| GET | `/executors/me` | EXECUTOR | мой профиль |
| PATCH | `/executors/me` | EXECUTOR | `{ bio?, categoryIds? }` |

## Orders — жизненный цикл (PRD §6)
| Метод | Путь | Роль | Переход статуса |
|---|---|---|---|
| POST | `/orders` | CLIENT | создаёт → `NEW` |
| GET | `/orders/mine` | любой | заявки клиента ИЛИ назначенные исполнителю |
| GET | `/orders` `?status=` | ADMIN | все заявки, опц. фильтр |
| GET | `/orders/:id` | участник/ADMIN | одна заявка с историей статусов |
| PATCH | `/orders/:id/review` | ADMIN | `NEW → REVIEW` |
| PATCH | `/orders/:id/approve` | ADMIN | `REVIEW → SEARCHING` |
| PATCH | `/orders/:id/assign` | ADMIN | `{ executorId }`, `SEARCHING → ASSIGNED` |
| PATCH | `/orders/:id/accept` | EXECUTOR | `ASSIGNED → CONFIRMED` |
| PATCH | `/orders/:id/decline` | EXECUTOR | `ASSIGNED → SEARCHING` (снимает исполнителя) |
| PATCH | `/orders/:id/start` | EXECUTOR | `CONFIRMED → IN_PROGRESS` |
| PATCH | `/orders/:id/request-confirmation` | EXECUTOR | `IN_PROGRESS → AWAITING_CONFIRMATION` |
| PATCH | `/orders/:id/confirm` | CLIENT | `AWAITING_CONFIRMATION → COMPLETED` (+ пересчёт рейтинга) |
| PATCH | `/orders/:id/cancel` | участник | `→ CANCELLED` |
| PATCH | `/orders/:id/dispute` | участник | `→ DISPUTE` |

## Messages (чат по заказу, PRD §12)
| Метод | Путь | Роль | Описание |
|---|---|---|---|
| GET | `/orders/:orderId/messages` | участник | история сообщений |
| POST | `/orders/:orderId/messages` | участник | `{ text }` |

> MVP: REST + polling на фронтенде. WebSocket — следующая итерация.

## Reviews (PRD §13)
| Метод | Путь | Роль | Описание |
|---|---|---|---|
| POST | `/orders/:orderId/review` | CLIENT | `{ rating: 1-5, comment? }`, только после `COMPLETED` |
| GET | `/reviews` | ADMIN | все отзывы (включая скрытые) для модерации |
| PATCH | `/reviews/:id/hide` | ADMIN | модерация — скрыть |
| PATCH | `/reviews/:id/unhide` | ADMIN | модерация — вернуть |

## Admin (добавлено в Phase 3)
| Метод | Путь | Роль | Описание |
|---|---|---|---|
| GET | `/admin/stats` | ADMIN | `{ totalUsers, totalExecutors, totalOrders, ordersByStatus, topExecutors[] }` — без выручки, платежи не реализованы |

## Notifications
| Метод | Путь | Роль | Описание |
|---|---|---|---|
| GET | `/notifications/mine` | любой | мои уведомления |
| PATCH | `/notifications/:id/read` | любой | отметить прочитанным |

## Attachments
| Метод | Путь | Роль | Описание |
|---|---|---|---|
| POST | `/attachments/register` | любой | СТАБ — регистрирует уже загруженный URL (реальный S3-аплоад не подключён) |
