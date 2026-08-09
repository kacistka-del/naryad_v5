import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@UseGuards(JwtAuthGuard)
@Controller('orders/:orderId/messages')
export class MessagesController {
  constructor(private messagesService: MessagesService) {}

  @Get()
  list(@Param('orderId') orderId: string, @CurrentUser() user: { id: string; role: Role }) {
    return this.messagesService.list(orderId, user);
  }

  @Post()
  create(
    @Param('orderId') orderId: string,
    @CurrentUser() user: { id: string; role: Role },
    @Body() dto: CreateMessageDto,
  ) {
    return this.messagesService.create(orderId, user, dto);
  }
}
