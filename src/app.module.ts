import 'dotenv/config';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { entities } from './database/entities';
import { AuthModule } from './auth/auth.module';
import { CategoriesModule } from './categories/categories.module';
import { RepliesModule } from './replies/replies.module';
import { TicketsModule } from './tickets/tickets.module';
import { UsersModule } from './users/users.module';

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
    AuthModule,
    UsersModule,
    CategoriesModule,
    TicketsModule,
    RepliesModule,
  ],
})
export class AppModule {}
