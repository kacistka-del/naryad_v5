# НАРЯД — Frontend (Next.js, перенос с демо-прототипа)

## Быстрый старт

```bash
cp .env.local.example .env.local   # NEXT_PUBLIC_API_URL — адрес backend
npm install
npm run dev                        # http://localhost:3000
```

Backend должен быть запущен и засеян (см. `../backend/README.md`).

## Что уже перенесено на реальный API

- `src/lib/api.ts` — типизированный клиент на ВСЕ эндпоинты backend
- `src/lib/types.ts` — типы 1:1 с `backend/prisma/schema.prisma`, включая
  те же ключи и русские подписи статусов, что были в `ALL_STATUSES` демо
- `src/context/AuthContext.tsx` — JWT-логин/регистрация/сессия (localStorage)
- `/login`, `/register` — форма входа и регистрации (email+пароль)
- `/` — главная страница с поиском задачи и категориями из БД
- `/orders/new` — создание заявки → `POST /orders`
- `/client` — «Мои заявки» → `GET /orders/mine`

## Что осталось перенести

Остальные 30+ компонентов демо (`naryad-platform-demo.jsx`) — это, по сути,
тот же паттерн (React-компонент + вызов `api.*` вместо
`window.storage`/локального стейта), применённый к другим экранам. Порядок
и детали — в `../docs/MIGRATION-GUIDE.md`.
