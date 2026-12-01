import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { CategoriesModule } from '../categories/categories.module';
import { GuestFollowUp, Ticket, User } from '../database/entities';
import { GuestReportsController, TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';

@Module({
  imports: [AuthModule, CategoriesModule, TypeOrmModule.forFeature([Ticket, GuestFollowUp, User])],
  controllers: [TicketsController, GuestReportsController],
  providers: [TicketsService],
  exports: [TicketsService],
})
export class TicketsModule {}
