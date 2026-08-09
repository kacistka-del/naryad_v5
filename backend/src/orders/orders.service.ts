import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { OrderStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ExecutorsService } from '../executors/executors.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { AssignExecutorDto } from './dto/assign-executor.dto';

type Actor = { id: string; role: Role };

const orderInclude = {
  category: true,
  client: { select: { id: true, name: true, phone: true } },
  executor: { include: { user: { select: { id: true, name: true, phone: true } } } },
  statusHistory: { orderBy: { changedAt: 'asc' as const } },
  // Нужно фронтенду, чтобы скрыть форму отзыва, если он уже оставлен
  // (см. orders/[id]/page.tsx — !order.review)
  review: { select: { id: true, rating: true, comment: true, hidden: true } },
};

// Матрица переходов статусов — реализация жизненного цикла заказа
// из PRD §6. Ключ — текущий статус, значение — набор статусов, в
// которые можно перейти напрямую через changeStatus().
// Именованные экшены ниже (assignExecutor, executorAccept и т.д.)
// используют эту матрицу и дополнительно проверяют роль/владение заказом.
const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  NEW: [OrderStatus.REVIEW, OrderStatus.CANCELLED],
  REVIEW: [OrderStatus.SEARCHING, OrderStatus.CANCELLED],
  SEARCHING: [OrderStatus.ASSIGNED, OrderStatus.CANCELLED],
  ASSIGNED: [OrderStatus.CONFIRMED, OrderStatus.SEARCHING, OrderStatus.CANCELLED],
  CONFIRMED: [OrderStatus.IN_PROGRESS, OrderStatus.DISPUTE, OrderStatus.CANCELLED],
  IN_PROGRESS: [OrderStatus.AWAITING_CONFIRMATION, OrderStatus.DISPUTE, OrderStatus.CANCELLED],
  AWAITING_CONFIRMATION: [OrderStatus.COMPLETED, OrderStatus.DISPUTE],
  COMPLETED: [],
  CANCELLED: [],
  DISPUTE: [OrderStatus.SEARCHING, OrderStatus.IN_PROGRESS, OrderStatus.CANCELLED, OrderStatus.COMPLETED],
};

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private executorsService: ExecutorsService,
  ) {}

  create(clientId: string, dto: CreateOrderDto) {
    return this.prisma.order.create({
      data: {
        ...dto,
        clientId,
        status: OrderStatus.NEW,
        statusHistory: { create: { status: OrderStatus.NEW, changedById: clientId } },
      },
      include: orderInclude,
    });
  }

  findMineAsClient(clientId: string) {
    return this.prisma.order.findMany({ where: { clientId }, include: orderInclude, orderBy: { createdAt: 'desc' } });
  }

  async findMineAsExecutor(userId: string) {
    const executor = await this.prisma.executor.findUnique({ where: { userId } });
    if (!executor) return [];
    return this.prisma.order.findMany({
      where: { executorId: executor.id },
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
    });
  }

  // Админ-панель: "Все заявки" с фильтром по статусу (PRD §10)
  findAllForAdmin(status?: OrderStatus) {
    return this.prisma.order.findMany({
      where: status ? { status } : undefined,
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, actor: Actor) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: orderInclude });
    if (!order) throw new NotFoundException('Заявка не найдена');
    await this.assertCanView(order, actor);
    return order;
  }

  private async assertCanView(order: { clientId: string; executor: { user: { id: string } } | null }, actor: Actor) {
    if (actor.role === Role.ADMIN) return;
    if (actor.role === Role.CLIENT && order.clientId === actor.id) return;
    if (actor.role === Role.EXECUTOR && order.executor?.user.id === actor.id) return;
    throw new ForbiddenException('Нет доступа к этой заявке');
  }

  // --- Именованные переходы жизненного цикла (PRD §6) ---

  // Администратор берёт новую заявку в обработку
  async adminReview(orderId: string, adminId: string) {
    return this.transition(orderId, OrderStatus.REVIEW, adminId);
  }

  // Администратор одобряет заявку и переводит в поиск исполнителя
  async adminApprove(orderId: string, adminId: string) {
    return this.transition(orderId, OrderStatus.SEARCHING, adminId);
  }

  // Ручной подбор исполнителя администратором (PRD §7)
  async assignExecutor(orderId: string, dto: AssignExecutorDto, adminId: string) {
    const order = await this.getOrThrow(orderId);
    this.assertTransitionAllowed(order.status, OrderStatus.ASSIGNED);
    await this.executorsService.findOne(dto.executorId); // 404 если исполнителя нет

    return this.prisma.order.update({
      where: { id: orderId },
      data: {
        executorId: dto.executorId,
        status: OrderStatus.ASSIGNED,
        statusHistory: { create: { status: OrderStatus.ASSIGNED, changedById: adminId } },
      },
      include: orderInclude,
    });
  }

  // Исполнитель принимает заказ
  async executorAccept(orderId: string, userId: string) {
    const order = await this.getOwnedByExecutorUser(orderId, userId);
    return this.transition(orderId, OrderStatus.CONFIRMED, userId, order);
  }

  // Исполнитель отказывается — заказ возвращается в поиск (PRD §15 "Отмена")
  async executorDecline(orderId: string, userId: string) {
    const order = await this.getOwnedByExecutorUser(orderId, userId);
    this.assertTransitionAllowed(order.status, OrderStatus.SEARCHING);
    return this.prisma.order.update({
      where: { id: orderId },
      data: {
        executorId: null,
        status: OrderStatus.SEARCHING,
        statusHistory: { create: { status: OrderStatus.SEARCHING, changedById: userId } },
      },
      include: orderInclude,
    });
  }

  async executorStartWork(orderId: string, userId: string) {
    const order = await this.getOwnedByExecutorUser(orderId, userId);
    return this.transition(orderId, OrderStatus.IN_PROGRESS, userId, order);
  }

  async executorRequestConfirmation(orderId: string, userId: string) {
    const order = await this.getOwnedByExecutorUser(orderId, userId);
    return this.transition(orderId, OrderStatus.AWAITING_CONFIRMATION, userId, order);
  }

  // Клиент подтверждает выполнение — после этого можно оставить отзыв,
  // и пересчитывается рейтинг исполнителя (PRD §14)
  async clientConfirmCompletion(orderId: string, userId: string) {
    const order = await this.getOwnedByClient(orderId, userId);
    const updated = await this.transition(orderId, OrderStatus.COMPLETED, userId, order);
    if (updated.executorId) await this.executorsService.recalculateStats(updated.executorId);
    return updated;
  }

  // Отмена: клиент закрывает заказ (PRD §15 "Если клиент отменил -> Заказ закрывается")
  async cancel(orderId: string, actor: Actor) {
    const order = await this.getOrThrow(orderId);
    await this.assertCanView(order, actor);
    this.assertTransitionAllowed(order.status, OrderStatus.CANCELLED);
    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.CANCELLED,
        statusHistory: { create: { status: OrderStatus.CANCELLED, changedById: actor.id } },
      },
      include: orderInclude,
    });
    if (actor.role === Role.CLIENT) {
      await this.prisma.user.update({ where: { id: actor.id }, data: { cancelCount: { increment: 1 } } });
    }
    if (updated.executorId) await this.executorsService.recalculateStats(updated.executorId);
    return updated;
  }

  // Любая сторона может открыть спор (PRD §15 "Споры")
  async openDispute(orderId: string, actor: Actor) {
    const order = await this.getOrThrow(orderId);
    await this.assertCanView(order, actor);
    this.assertTransitionAllowed(order.status, OrderStatus.DISPUTE);
    return this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.DISPUTE,
        statusHistory: { create: { status: OrderStatus.DISPUTE, changedById: actor.id } },
      },
      include: orderInclude,
    });
  }

  // --- helpers ---

  private async getOrThrow(orderId: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId }, include: orderInclude });
    if (!order) throw new NotFoundException('Заявка не найдена');
    return order;
  }

  private async getOwnedByClient(orderId: string, userId: string) {
    const order = await this.getOrThrow(orderId);
    if (order.clientId !== userId) throw new ForbiddenException('Это не ваша заявка');
    return order;
  }

  private async getOwnedByExecutorUser(orderId: string, userId: string) {
    const order = await this.getOrThrow(orderId);
    if (order.executor?.user.id !== userId) throw new ForbiddenException('Эта заявка не назначена вам');
    return order;
  }

  private assertTransitionAllowed(from: OrderStatus, to: OrderStatus) {
    if (!TRANSITIONS[from]?.includes(to)) {
      throw new BadRequestException(`Переход статуса ${from} → ${to} недопустим`);
    }
  }

  private async transition(orderId: string, to: OrderStatus, actorId: string, preloaded?: { status: OrderStatus }) {
    const order = preloaded ?? (await this.getOrThrow(orderId));
    this.assertTransitionAllowed(order.status, to);
    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: to, statusHistory: { create: { status: to, changedById: actorId } } },
      include: orderInclude,
    });
  }
}
