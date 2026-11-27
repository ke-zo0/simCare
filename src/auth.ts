import {
  BadRequestException, Body, CanActivate, Controller, ExecutionContext, HttpCode, Injectable,
  Post, UnauthorizedException, createParamDecorator,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Repository } from 'typeorm';
import { LoginDto } from './dto';
import { Role, User } from './entities';

const deriveKey = promisify(scrypt);
export type Actor = Pick<User, 'userId' | 'role'>;

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const key = await deriveKey(password, salt, 64) as Buffer;
  return salt + ':' + key.toString('hex');
}

async function matchesPassword(password: string, hash: string) {
  const [salt, hex] = hash.split(':');
  const key = await deriveKey(password, salt, 64) as Buffer;
  return timingSafeEqual(key, Buffer.from(hex, 'hex'));
}

export const CurrentUser = createParamDecorator((_data, context: ExecutionContext): Actor =>
  context.switchToHttp().getRequest().actor,
);

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly jwt: JwtService,
  ) {}

  async login(body: LoginDto) {
    if (Boolean(body.email) === Boolean(body.phoneNumber)) {
      throw new BadRequestException('Enter either an email address or a Philippine mobile number');
    }
    const query = this.users.createQueryBuilder('user').addSelect('user.passwordHash');
    const user = body.email
      ? await query.where('user.email = :email', { email: body.email.toLowerCase() }).getOne()
      : await query.where('user.phoneNumber = :phone AND user.role = :role', {
          phone: body.phoneNumber, role: Role.Customer,
        }).getOne();
    if (!user || !(await matchesPassword(body.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid sign-in details');
    }
    return { accessToken: await this.jwt.signAsync({ sub: user.userId }), role: user.role };
  }
}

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

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login') @HttpCode(200)
  login(@Body() body: LoginDto) {
    return this.auth.login(body);
  }
}
