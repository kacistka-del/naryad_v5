import { createParamDecorator, ExecutionContext } from '@nestjs/common';

// Достаёт пользователя, положенного JwtStrategy.validate() в request.user
export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest();
  return request.user;
});
