# НАРЯД — Backend (NestJS + Prisma + PostgreSQL)

## Быстрый старт

```bash
cp .env.example .env          # при необходимости поправьте DATABASE_URL
docker compose up -d          # локальный Postgres на :5432
npm install
npm run prisma:migrate        # создаст таблицы по prisma/schema.prisma
npm run prisma:seed           # демо-категории, исполнители, admin/client
npm run start:dev             # http://localhost:3001/api
```

Демо-логины после сида (пароль для всех: `password123`):
- `admin@naryad.demo` — администратор
- `client@naryad.demo` — клиент
- `igor@naryad.demo`, `anna@naryad.demo`, ... — исполнители (см. prisma/seed.ts)

## Структура

Модульная архитектура (1 бизнес-функция = 1 модуль), как требует PRD
("Важные требования к разработке"): `auth`, `users`, `categories`,
`executors`, `orders`, `messages`, `reviews`, `notifications`, `attachments`.
Вся бизнес-логика — на backend; фронтенд обращается только к REST API.

## Жизненный цикл заказа

Реализован как явная матрица переходов в `orders/orders.service.ts`
(`TRANSITIONS`), в точности повторяющая пайплайн статусов из PRD §6:

```
NEW → REVIEW → SEARCHING → ASSIGNED → CONFIRMED → IN_PROGRESS
    → AWAITING_CONFIRMATION → COMPLETED
Боковые ветки: CANCELLED, DISPUTE (доступны из большинства активных статусов)
```

Каждый переход — отдельный именованный метод/эндпоинт (`/orders/:id/assign`,
`/orders/:id/accept`, `/orders/:id/confirm` и т.д.), а не обобщённый
`PATCH status` — это соответствует ролям из PRD §7 ("Администратор
вручную выбирает исполнителя") и §15 ("Отмена"/"Споры").

## Что реализовано полностью

- Регистрация/логин по email+паролю, JWT (`Authorization: Bearer <token>`)
- Роли CLIENT / EXECUTOR / ADMIN с `@Roles()` + `RolesGuard`
- Профили исполнителя, специализации (many-to-many с категориями)
- Полный жизненный цикл заказа с историей статусов (audit trail)
- Чат по заказу (REST, см. "Что осталось" ниже)
- Отзывы с пересчётом рейтинга исполнителя (среднее + завершено + % отмен)
- Админ: список пользователей/заказов, назначение исполнителя, модерация отзывов, CRUD категорий

## Что осталось (сознательно упрощено на MVP)

- **Чат работает через REST + polling**, а не WebSocket. Решение отложено
  до Phase 2 — модуль `messages` уже вынесен отдельно, добавить Gateway
  можно без изменения контроллера/сервиса.
- **Загрузка файлов** — `attachments/attachments.controller.ts` сейчас
  просто регистрирует готовый URL. Реальная интеграция с S3
  (presigned URL) — по переменным `S3_*` в `.env.example`, не подключена.
- **Уведомления** — только запись в БД, без push/email.
- Автоматический подбор исполнителя, ИИ, автоматические выплаты —
  прямо исключены из MVP по PRD §21, не реализовывались намеренно.
