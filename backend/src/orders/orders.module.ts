import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { ExecutorsModule } from '../executors/executors.module';

@Module({
  imports: [ExecutorsModule],
  providers: [OrdersService],
  controllers: [OrdersController],
})
export class OrdersModule {}
