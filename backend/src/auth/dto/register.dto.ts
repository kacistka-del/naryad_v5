import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { Role } from '@prisma/client';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8, { message: 'Пароль должен быть не короче 8 символов' })
  password: string;

  @IsString()
  @MinLength(2)
  name: string;

  @IsOptional()
  @IsString()
  phone?: string;

  // Регистрация сразу как исполнитель или клиент. Роль ADMIN нельзя
  // получить через регистрацию — только назначением в БД/другим админом.
  @IsOptional()
  @IsEnum(Role, { message: 'role должна быть CLIENT или EXECUTOR' })
  role?: Extract<Role, 'CLIENT' | 'EXECUTOR'>;
}
