import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'node:path';
import { getRepositoryToken } from '@nestjs/typeorm';
import { isEmail } from 'class-validator';
import { Repository } from 'typeorm';
import { AppModule } from './app.module';
import { hashPassword } from './auth/auth.service';
import { Role,User } from './database/entities';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const users = app.get<Repository<User>>(getRepositoryToken(User));
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!await users.existsBy({ role: Role.Admin })) {
    if (!email || email.length > 254 || !isEmail(email) || !password || password.length < 8 || password.length > 128) {
      throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of 8–128 characters to create the first administrator');
    }
    await users.insert({ fullName: 'SIMCare Administrator', email, role: Role.Admin, passwordHash: await hashPassword(password) });
  }
  app.useStaticAssets(join(__dirname, '..', 'web'));
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
  await app.listen(Number(process.env.PORT ?? 3000), '127.0.0.1');
}
void bootstrap().catch(error => {
  console.error(error);
  process.exit(1);
});
