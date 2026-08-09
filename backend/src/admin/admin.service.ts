import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

// Минимальная статистика для /admin/stats (PRD §10). Никаких выручек —
// платформа пока не обрабатывает платежи, budget — это заявленная
// клиентом сумма, а не транзакция, поэтому агрегировать её как доход
// было бы недостоверно.
@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async getStats() {
    const [totalUsers, totalExecutors, totalOrders, statusGroups, topExecutors] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.executor.count(),
      this.prisma.order.count(),
      this.prisma.order.groupBy({ by: ['status'], _count: { status: true } }),
      this.prisma.executor.findMany({
        where: { ordersCount: { gt: 0 } },
        orderBy: [{ ratingAvg: 'desc' }, { ordersCount: 'desc' }],
        take: 5,
        include: { user: { select: { name: true } } },
      }),
    ]);

    const ordersByStatus = Object.fromEntries(
      statusGroups.map((g) => [g.status, g._count.status]),
    );

    return {
      totalUsers,
      totalExecutors,
      totalOrders,
      ordersByStatus,
      topExecutors: topExecutors.map((e) => ({
        name: e.user.name,
        ratingAvg: e.ratingAvg,
        ordersCount: e.ordersCount,
      })),
    };
  }
}
