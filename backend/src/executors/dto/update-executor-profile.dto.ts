import { ArrayNotEmpty, IsArray, IsOptional, IsString } from 'class-validator';

export class UpdateExecutorProfileDto {
  @IsOptional()
  @IsString()
  bio?: string;

  // Список ID категорий-специализаций (PRD §9 "Выбор специализаций")
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  categoryIds?: string[];
}
