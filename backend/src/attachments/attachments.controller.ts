import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

// СТАБ: на MVP реальная загрузка в S3 не подключена (см. README backend
// "Файлы / S3"). Этот эндпоинт принимает уже загруженный URL (например,
// через presigned-URL upload на клиенте) и просто регистрирует вложение,
// либо клиент может временно слать base64 напрямую в CreateOrderDto —
// решение оставлено на следующую сессию, см. .env.example S3_*.
@UseGuards(JwtAuthGuard)
@Controller('attachments')
export class AttachmentsController {
  @Post('register')
  register(@Body() body: { url: string; filename?: string; mimeType?: string }) {
    return { registered: true, ...body };
  }
}
