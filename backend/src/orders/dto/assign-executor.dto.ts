import { IsString } from 'class-validator';

export class AssignExecutorDto {
  @IsString()
  executorId: string;
}
