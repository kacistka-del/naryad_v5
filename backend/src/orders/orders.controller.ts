import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { OrderStatus, Role } from '@prisma/client';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { AssignExecutorDto } from './dto/assign-executor.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

type SafeUser = { id: string; role: Role };

@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private ordersService: OrdersService) {}

  @Roles(Role.CLIENT)
  @UseGuards(RolesGuard)
  @Post()
  create(@CurrentUser() user: SafeUser, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(user.id, dto);
  }

  // "Мои заявки" — набор зависит от роли текущего пользователя
  @Get('mine')
  findMine(@CurrentUser() user: SafeUser) {
    if (user.role === Role.EXECUTOR) return this.ordersService.findMineAsExecutor(user.id);
    return this.ordersService.findMineAsClient(user.id);
  }

  @Roles(Role.ADMIN)
  @UseGuards(RolesGuard)
  @Get()
  findAllForAdmin(@Query('status') status?: OrderStatus) {
    return this.ordersService.findAllForAdmin(status);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: SafeUser) {
    return this.ordersService.findOne(id, user);
  }

  // --- Переходы статуса — см. матрицу в orders.service.ts ---

  @Roles(Role.ADMIN)
  @UseGuards(RolesGuard)
  @Patch(':id/review')
  adminReview(@Param('id') id: string, @CurrentUser() user: SafeUser) {
    return this.ordersService.adminReview(id, user.id);
  }

  @Roles(Role.ADMIN)
  @UseGuards(RolesGuard)
  @Patch(':id/approve')
  adminApprove(@Param('id') id: string, @CurrentUser() user: SafeUser) {
    return this.ordersService.adminApprove(id, user.id);
  }

  @Roles(Role.ADMIN)
  @UseGuards(RolesGuard)
  @Patch(':id/assign')
  assignExecutor(@Param('id') id: string, @Body() dto: AssignExecutorDto, @CurrentUser() user: SafeUser) {
    return this.ordersService.assignExecutor(id, dto, user.id);
  }

  @Roles(Role.EXECUTOR)
  @UseGuards(RolesGuard)
  @Patch(':id/accept')
  executorAccept(@Param('id') id: string, @CurrentUser() user: SafeUser) {
    return this.ordersService.executorAccept(id, user.id);
  }

  @Roles(Role.EXECUTOR)
  @UseGuards(RolesGuard)
  @Patch(':id/decline')
  executorDecline(@Param('id') id: string, @CurrentUser() user: SafeUser) {
    return this.ordersService.executorDecline(id, user.id);
  }

  @Roles(Role.EXECUTOR)
  @UseGuards(RolesGuard)
  @Patch(':id/start')
  executorStartWork(@Param('id') id: string, @CurrentUser() user: SafeUser) {
    return this.ordersService.executorStartWork(id, user.id);
  }

  @Roles(Role.EXECUTOR)
  @UseGuards(RolesGuard)
  @Patch(':id/request-confirmation')
  executorRequestConfirmation(@Param('id') id: string, @CurrentUser() user: SafeUser) {
    return this.ordersService.executorRequestConfirmation(id, user.id);
  }

  @Roles(Role.CLIENT)
  @UseGuards(RolesGuard)
  @Patch(':id/confirm')
  clientConfirmCompletion(@Param('id') id: string, @CurrentUser() user: SafeUser) {
    return this.ordersService.clientConfirmCompletion(id, user.id);
  }

  @Patch(':id/cancel')
  cancel(@Param('id') id: string, @CurrentUser() user: SafeUser) {
    return this.ordersService.cancel(id, user);
  }

  @Patch(':id/dispute')
  openDispute(@Param('id') id: string, @CurrentUser() user: SafeUser) {
    return this.ordersService.openDispute(id, user);
  }
}
