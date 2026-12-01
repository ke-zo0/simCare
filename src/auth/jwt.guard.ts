import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, createParamDecorator } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../database/entities';

export type Actor = Pick<User, 'userId' | 'role'>;

export const CurrentUser = createParamDecorator((_data, context: ExecutionContext): Actor =>
  context.switchToHttp().getRequest().actor,
);

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly jwt: JwtService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const token = /^Bearer (\S+)$/i.exec(request.headers.authorization ?? '')?.[1];
    if (!token) throw new UnauthorizedException('Bearer token required');

    let claims: { sub: number };
    try {
      claims = await this.jwt.verifyAsync(token, { algorithms: ['HS256'] });
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    if (!Number.isSafeInteger(claims.sub) || claims.sub < 1) throw new UnauthorizedException();
    const user = await this.users.findOneBy({ userId: claims.sub });
    if (!user) throw new UnauthorizedException();
    request.actor = { userId: user.userId, role: user.role };
    return true;
  }
}
