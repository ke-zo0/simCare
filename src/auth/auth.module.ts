import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { User } from '../database/entities';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtGuard } from './jwt.guard';

const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) {
  throw new Error('Set JWT_SECRET in .env to at least 32 characters');
}

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    JwtModule.register({ secret, signOptions: { expiresIn: '1h', algorithm: 'HS256' } }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtGuard],
  exports: [JwtGuard, JwtModule, TypeOrmModule],
})
export class AuthModule {}
