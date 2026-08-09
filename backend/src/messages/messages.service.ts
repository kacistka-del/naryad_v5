import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { MessageSender, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMessageDto } from './dto/create-message.dto';

type Actor = { id: string; role: Role };

@Injectable()
export class MessagesService {
  constructor(private prisma: PrismaService) {}

  // Чат привязан к заказу (PRD §12). Реализовано через REST + поллинг
  // (см. MIGRATION-GUIDE.md) — GET можно опрашивать раз в неск. секунд;
  // WebSocket-модуль — следующий шаг, не блокирует MVP.
  async list(orderId: string, actor: Actor) {
    await this.assertParticipant(orderId, actor);
    return this.prisma.message.findMany({ where: { orderId }, orderBy: { createdAt: 'asc' } });
  }

  async create(orderId: string, actor: Actor, dto: CreateMessageDto) {
    await this.assertParticipant(orderId, actor);
    const senderRole =
      actor.role === Role.ADMIN ? MessageSender.ADMIN : actor.role === Role.EXECUTOR ? MessageSender.EXECUTOR : MessageSender.CLIENT;

    return this.prisma.message.create({
      data: { orderId, senderId: actor.id, senderRole, text: dto.text },
    });
  }

  private async assertParticipant(orderId: string, actor: Actor) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { executor: { select: { user: { select: { id: true } } } } },
    });
    if (!order) throw new NotFoundException('Заявка не найдена');
    if (actor.role === Role.ADMIN) return;
    if (actor.role === Role.CLIENT && order.clientId === actor.id) return;
    if (actor.role === Role.EXECUTOR && order.executor?.user.id === actor.id) return;
    throw new ForbiddenException('Нет доступа к чату этой заявки');
  }
}
