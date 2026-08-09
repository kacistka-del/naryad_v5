import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: 'Дом', icon: '🏠' },
  { name: 'IT', icon: '💻' },
  { name: 'Бизнес', icon: '💼' },
  { name: 'Красота', icon: '💅' },
  { name: 'Образование', icon: '📚' },
  { name: 'Авто', icon: '🚗' },
  { name: 'Строительство', icon: '🏗️' },
  { name: 'Фото/Видео', icon: '📷' },
  { name: 'Другое', icon: '✨' },
];

// Тот же демо-набор исполнителей, что и в naryad-platform-demo.jsx,
// чтобы фронтенд и бэкенд показывали одинаковые данные при первом запуске.
const EXECUTORS = [
  { name: 'Игорь Соколов', email: 'igor@naryad.demo', categories: ['Дом', 'Строительство'], bio: 'Электрика, сантехника, мелкий бытовой ремонт. В деле 8 лет.', ratingAvg: 4.9, ordersCount: 132 },
  { name: 'Анна Ковалёва', email: 'anna@naryad.demo', categories: ['IT'], bio: 'Backend и frontend разработка, CRM, интеграции.', ratingAvg: 4.8, ordersCount: 87 },
  { name: 'Дмитрий Волков', email: 'dmitry@naryad.demo', categories: ['Строительство', 'Дом'], bio: 'Ремонт под ключ, отделочные работы, бригада 4 человека.', ratingAvg: 4.7, ordersCount: 210 },
  { name: 'Мария Лебедева', email: 'maria@naryad.demo', categories: ['Красота'], bio: 'Визаж и причёски, выезд на дом.', ratingAvg: 5.0, ordersCount: 64 },
  { name: 'Сергей Новиков', email: 'sergey@naryad.demo', categories: ['Авто'], bio: 'Диагностика, ремонт двигателя и подвески.', ratingAvg: 4.6, ordersCount: 156 },
  { name: 'Ольга Морозова', email: 'olga@naryad.demo', categories: ['Фото/Видео'], bio: 'Съёмка мероприятий, монтаж видео.', ratingAvg: 4.9, ordersCount: 98 },
  { name: 'Павел Кузнецов', email: 'pavel@naryad.demo', categories: ['Бизнес', 'Образование'], bio: 'Бизнес-консалтинг и разработка стратегии запуска.', ratingAvg: 4.8, ordersCount: 45 },
];

async function main() {
  const defaultPasswordHash = await bcrypt.hash('password123', 10);

  const categoryByName = new Map<string, string>();
  for (const c of CATEGORIES) {
    const cat = await prisma.category.upsert({
      where: { name: c.name },
      update: {},
      create: c,
    });
    categoryByName.set(c.name, cat.id);
  }

  for (const ex of EXECUTORS) {
    const user = await prisma.user.upsert({
      where: { email: ex.email },
      update: {},
      create: {
        email: ex.email,
        name: ex.name,
        passwordHash: defaultPasswordHash,
        role: Role.EXECUTOR,
      },
    });

    const executor = await prisma.executor.upsert({
      where: { userId: user.id },
      update: { bio: ex.bio, ratingAvg: ex.ratingAvg, ordersCount: ex.ordersCount },
      create: {
        userId: user.id,
        bio: ex.bio,
        ratingAvg: ex.ratingAvg,
        ordersCount: ex.ordersCount,
      },
    });

    for (const catName of ex.categories) {
      const categoryId = categoryByName.get(catName)!;
      await prisma.executorCategory.upsert({
        where: { executorId_categoryId: { executorId: executor.id, categoryId } },
        update: {},
        create: { executorId: executor.id, categoryId },
      });
    }
  }

  // Демо-админ и демо-клиент для быстрого логина при первом запуске
  await prisma.user.upsert({
    where: { email: 'admin@naryad.demo' },
    update: {},
    create: { email: 'admin@naryad.demo', name: 'Администратор', passwordHash: defaultPasswordHash, role: Role.ADMIN },
  });
  await prisma.user.upsert({
    where: { email: 'client@naryad.demo' },
    update: {},
    create: { email: 'client@naryad.demo', name: 'Демо Клиент', passwordHash: defaultPasswordHash, role: Role.CLIENT },
  });

  console.log('Seed complete. Demo login password for all seeded users: password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
