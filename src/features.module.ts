import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController, AuthService, JwtGuard } from './auth';
import { CategoriesController, CategoriesService } from './categories';
import { Category, GuestFollowUp, Reply, Ticket, User } from './entities';
import { RepliesController, RepliesService } from './replies';
import { GuestReportsController, TicketsController, TicketsService } from './tickets';
import { UsersController, UsersService } from './users';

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

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([User])],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([Category])],
  controllers: [CategoriesController],
  providers: [CategoriesService],
  exports: [CategoriesService],
})
export class CategoriesModule {}

@Module({
  imports: [AuthModule, CategoriesModule, TypeOrmModule.forFeature([Ticket, GuestFollowUp, User])],
  controllers: [TicketsController, GuestReportsController],
  providers: [TicketsService],
  exports: [TicketsService],
})
export class TicketsModule {}

@Module({
  imports: [AuthModule, TicketsModule, TypeOrmModule.forFeature([Reply])],
  controllers: [RepliesController],
  providers: [RepliesService],
})
export class RepliesModule {}
