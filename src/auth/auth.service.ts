import {
  BadRequestException, Injectable, UnauthorizedException
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Repository } from 'typeorm';
import { LoginDto } from '../common/dto';
import { Role, User } from '../database/entities';

const deriveKey = promisify(scrypt);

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
