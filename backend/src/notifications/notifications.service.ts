import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  findMine(userId: string) {
    return this.prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  }

  // Вызывается из других сервисов (заказы, чат) при событиях, требующих
  // уведомления пользователя. На MVP — просто запись в БД, без push/email.
  create(userId: string, type: string, text: string) {
    return this.prisma.notification.create({ data: { userId, type, text } });
  }

  markRead(id: string) {
    return this.prisma.notification.update({ where: { id }, data: { read: true } });
  }
}
