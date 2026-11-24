import 'dotenv/config';
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController, AuthService, JwtGuard } from './auth';
import { CategoriesController, CategoriesService } from './categories';
import { entities } from './entities';
import { RepliesController, RepliesService } from './replies';
import { TicketsController, TicketsService } from './tickets';
import { UsersController, UsersService } from './users';

const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) {
  throw new Error('Set JWT_SECRET in .env to at least 32 characters');
}

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: process.env.DB_HOST ?? '127.0.0.1',
      port: Number(process.env.DB_PORT ?? 3306),
      username: process.env.DB_USER ?? 'root',
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME ?? 'simcare',
      charset: 'utf8mb4',
      timezone: 'Z',
      entities,
      synchronize: false,
      retryAttempts: 1,
    }),
    TypeOrmModule.forFeature(entities),
    JwtModule.register({
      secret,
      signOptions: { expiresIn: '1h', algorithm: 'HS256' },
    }),
  ],
  controllers: [AuthController, UsersController, CategoriesController, TicketsController, RepliesController],
  providers: [AuthService, JwtGuard, UsersService, CategoriesService, TicketsService, RepliesService],
})
export class AppModule {}
