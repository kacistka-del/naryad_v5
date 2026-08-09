import { Module } from '@nestjs/common';
import { ExecutorsService } from './executors.service';
import { ExecutorsController } from './executors.controller';

@Module({
  providers: [ExecutorsService],
  controllers: [ExecutorsController],
  exports: [ExecutorsService],
})
export class ExecutorsModule {}
