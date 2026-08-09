import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@UseGuards(JwtAuthGuard)
@Controller()
export class ReviewsController {
  constructor(private reviewsService: ReviewsService) {}

  @Roles(Role.CLIENT)
  @UseGuards(RolesGuard)
  @Post('orders/:orderId/review')
  create(@Param('orderId') orderId: string, @CurrentUser() user: { id: string }, @Body() dto: CreateReviewDto) {
    return this.reviewsService.create(orderId, user.id, dto);
  }

  // Полный список отзывов для модерации (PRD §10 "модерация отзывов")
  @Roles(Role.ADMIN)
  @UseGuards(RolesGuard)
  @Get('reviews')
  findAllForAdmin() {
    return this.reviewsService.findAllForAdmin();
  }

  // Модерация: скрыть/показать отзыв (PRD §3 "модерация отзывов")
  @Roles(Role.ADMIN)
  @UseGuards(RolesGuard)
  @Patch('reviews/:id/hide')
  hide(@Param('id') id: string) {
    return this.reviewsService.setHidden(id, true);
  }

  @Roles(Role.ADMIN)
  @UseGuards(RolesGuard)
  @Patch('reviews/:id/unhide')
  unhide(@Param('id') id: string) {
    return this.reviewsService.setHidden(id, false);
  }
}
