import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateExecutorProfileDto } from './dto/update-executor-profile.dto';

const executorInclude = {
  user: { select: { id: true, name: true, email: true, phone: true, createdAt: true } },
  categories: { include: { category: true } },
  portfolio: true,
};

@Injectable()
export class ExecutorsService {
  constructor(private prisma: PrismaService) {}

  // Список для админ-панели ("Назначение исполнителя") и публичных страниц
  // категорий. Фильтр по категории — критерий подбора из PRD §7.
  findAll(categoryId?: string) {
    return this.prisma.executor.findMany({
      where: categoryId ? { categories: { some: { categoryId } } } : undefined,
      include: executorInclude,
      orderBy: { ratingAvg: 'desc' },
    });
  }

  async findOne(id: string) {
    const executor = await this.prisma.executor.findUnique({ where: { id }, include: executorInclude });
    if (!executor) throw new NotFoundException('Исполнитель не найден');
    return executor;
  }

  async findByUserId(userId: string) {
    const executor = await this.prisma.executor.findUnique({ where: { userId }, include: executorInclude });
    if (!executor) throw new NotFoundException('Профиль исполнителя не найден');
    return executor;
  }

  async updateMe(userId: string, userRole: Role, dto: UpdateExecutorProfileDto) {
    if (userRole !== Role.EXECUTOR) {
      throw new ForbiddenException('Только пользователи с ролью EXECUTOR могут иметь профиль исполнителя');
    }

    const executor = await this.prisma.executor.upsert({
      where: { userId },
      update: { bio: dto.bio },
      create: { userId, bio: dto.bio },
    });

    if (dto.categoryIds) {
      await this.prisma.executorCategory.deleteMany({ where: { executorId: executor.id } });
      await this.prisma.executorCategory.createMany({
        data: dto.categoryIds.map((categoryId) => ({ executorId: executor.id, categoryId })),
        skipDuplicates: true,
      });
    }

    return this.findOne(executor.id);
  }

  // Пересчёт рейтинга исполнителя (PRD §14): средняя оценка, число
  // заказов, доля отмен. Вызывается из OrdersService после завершения/
  // отмены заказа и из ReviewsService после нового отзыва.
  async recalculateStats(executorId: string) {
    const [reviews, completedCount, cancelledCount, totalCount] = await Promise.all([
      this.prisma.review.findMany({ where: { order: { executorId }, hidden: false }, select: { rating: true } }),
      this.prisma.order.count({ where: { executorId, status: 'COMPLETED' } }),
      this.prisma.order.count({ where: { executorId, status: 'CANCELLED' } }),
      this.prisma.order.count({ where: { executorId, status: { notIn: ['NEW', 'REVIEW', 'SEARCHING'] } } }),
    ]);

    const ratingAvg = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;
    const cancelRate = totalCount ? cancelledCount / totalCount : 0;

    return this.prisma.executor.update({
      where: { id: executorId },
      data: { ratingAvg, ordersCount: completedCount, cancelRate },
    });
  }
}
