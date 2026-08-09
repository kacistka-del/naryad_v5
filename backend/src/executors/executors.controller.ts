import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ExecutorsService } from './executors.service';
import { UpdateExecutorProfileDto } from './dto/update-executor-profile.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('executors')
export class ExecutorsController {
  constructor(private executorsService: ExecutorsService) {}

  // Публичный: карточки исполнителей на странице категории
  @Get()
  findAll(@Query('categoryId') categoryId?: string) {
    return this.executorsService.findAll(categoryId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  findMe(@CurrentUser() user: { id: string }) {
    return this.executorsService.findByUserId(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('me')
  updateMe(@CurrentUser() user: { id: string; role: any }, @Body() dto: UpdateExecutorProfileDto) {
    return this.executorsService.updateMe(user.id, user.role, dto);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.executorsService.findOne(id);
  }
}
