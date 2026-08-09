import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ExecutorsService } from '../executors/executors.service';
import { CreateReviewDto } from './dto/create-review.dto';

@Injectable()
export class ReviewsService {
  constructor(
    private prisma: PrismaService,
    private executorsService: ExecutorsService,
  ) {}

  // Отзыв доступен только клиенту-владельцу после завершения заказа (PRD §13)
  async create(orderId: string, clientId: string, dto: CreateReviewDto) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Заявка не найдена');
    if (order.clientId !== clientId) throw new ForbiddenException('Это не ваша заявка');
    if (order.status !== 'COMPLETED') throw new BadRequestException('Отзыв можно оставить только после завершения заказа');

    const review = await this.prisma.review.create({
      data: { orderId, authorId: clientId, rating: dto.rating, comment: dto.comment },
    });

    if (order.executorId) await this.executorsService.recalculateStats(order.executorId);
    return review;
  }

  findForExecutor(executorId: string) {
    return this.prisma.review.findMany({
      where: { order: { executorId }, hidden: false },
      include: { author: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Полный список отзывов для модерации админом (включая скрытые)
  findAllForAdmin() {
    return this.prisma.review.findMany({
      include: {
        author: { select: { id: true, name: true } },
        order: {
          select: {
            id: true,
            description: true,
            executor: { include: { user: { select: { id: true, name: true } } } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Модерация отзывов администратором (PRD §3, §10)
  async setHidden(id: string, hidden: boolean) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException('Отзыв не найден');
    const updated = await this.prisma.review.update({ where: { id }, data: { hidden } });
    const order = await this.prisma.order.findUnique({ where: { id: updated.orderId } });
    if (order?.executorId) await this.executorsService.recalculateStats(order.executorId);
    return updated;
  }
}
