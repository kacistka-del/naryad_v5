import { IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class CreateOrderDto {
  @IsString()
  @MinLength(3)
  description: string;

  @IsString()
  categoryId: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  budget?: number;

  @IsOptional()
  @IsString()
  desiredDate?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsString()
  contactName: string;

  @IsString()
  contactPhone: string;
}
