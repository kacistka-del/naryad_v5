import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Пользователь с таким email уже зарегистрирован');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const role: Role = dto.role === 'EXECUTOR' ? Role.EXECUTOR : Role.CLIENT;

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        name: dto.name,
        phone: dto.phone,
        role,
        // Если регистрируется исполнитель — сразу создаём пустой профиль,
        // который он донаполнит через PATCH /executors/me
        executorProfile: role === Role.EXECUTOR ? { create: {} } : undefined,
      },
    });

    return this.buildAuthResponse(user);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException('Неверный email или пароль');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Неверный email или пароль');

    return this.buildAuthResponse(user);
  }

  private buildAuthResponse(user: { id: string; email: string; name: string; role: Role; passwordHash: string; phone: string | null }) {
    const token = this.jwt.sign({ sub: user.id });
    const { passwordHash, ...safeUser } = user;
    return { accessToken: token, user: safeUser };
  }
}
