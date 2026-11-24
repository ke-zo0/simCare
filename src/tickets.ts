import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, Param, ParseEnumPipe, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Actor, CurrentUser, JwtGuard } from './auth';
import { CategoriesService } from './categories';
import { databaseWrite, requireRecord } from './database';
import { TicketDto, TicketUpdateDto } from './dto';
import { Role, Status, Ticket, User } from './entities';
import { requireRole } from './users';

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Ticket) private readonly tickets: Repository<Ticket>,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly categories: CategoriesService,
  ) {}

  list(actor: Actor, status?: Status) {
    return this.tickets.find({
      where: { userId: actor.role === Role.Customer ? actor.userId : undefined, status },
      order: { ticketId: 'DESC' },
    });
  }

  async read(actor: Actor, ticketId: number) {
    const ticket = requireRecord(await this.tickets.findOneBy({ ticketId }), 'Ticket');
    if (actor.role === Role.Customer && ticket.userId !== actor.userId) {
      throw new ForbiddenException('Ticket belongs to another customer');
    }
    return ticket;
  }

  async create(actor: Actor, body: TicketDto) {
    requireRole(actor, Role.Customer);
    await this.categories.read(body.categoryId);
    const result = await databaseWrite(this.tickets.insert({ ...body, userId: actor.userId }));
    return this.read(actor, result.identifiers[0].ticketId);
  }

  async update(actor: Actor, ticketId: number, changes: TicketUpdateDto) {
    await this.read(actor, ticketId);
    const { status, assignedStaffId, categoryId, subject, description } = changes;
    if (actor.role === Role.Customer && (status !== undefined || assignedStaffId !== undefined)) {
      throw new ForbiddenException('Customers can edit their ticket details only');
    }
    if (actor.role !== Role.Customer && (categoryId !== undefined || subject !== undefined || description !== undefined)) {
      throw new ForbiddenException('Staff and administrators can edit status and assignment');
    }
    if (!Object.values(changes).some(value => value !== undefined)) {
      throw new BadRequestException('Supply at least one ticket field');
    }
    if (categoryId !== undefined) await this.categories.read(categoryId);
    if (assignedStaffId !== undefined && assignedStaffId !== null) {
      const staff = await this.users.findOneBy({ userId: assignedStaffId, role: Role.Staff });
      if (!staff) throw new BadRequestException('Assignment must reference a staff account');
    }
    const result = await databaseWrite(this.tickets.update(ticketId, changes));
    if (!result.affected) requireRecord(null, 'Ticket');
    return this.read(actor, ticketId);
  }

  async remove(actor: Actor, ticketId: number) {
    requireRole(actor, Role.Customer, Role.Admin);
    await this.read(actor, ticketId);
    const result = await databaseWrite(this.tickets.delete(ticketId));
    if (!result.affected) requireRecord(null, 'Ticket');
  }
}

@Controller('support-tickets')
@UseGuards(JwtGuard)
export class TicketsController {
  constructor(private readonly tickets: TicketsService) {}

  @Get()
  list(
    @CurrentUser() actor: Actor,
    @Query('status', new ParseEnumPipe(Status, { optional: true })) status?: Status,
  ) {
    return this.tickets.list(actor, status);
  }

  @Get(':id')
  read(@CurrentUser() actor: Actor, @Param('id', ParseIntPipe) id: number) {
    return this.tickets.read(actor, id);
  }

  @Post()
  create(@CurrentUser() actor: Actor, @Body() body: TicketDto) {
    return this.tickets.create(actor, body);
  }

  @Patch(':id')
  update(@CurrentUser() actor: Actor, @Param('id', ParseIntPipe) id: number, @Body() body: TicketUpdateDto) {
    return this.tickets.update(actor, id, body);
  }

  @Delete(':id') @HttpCode(204)
  remove(@CurrentUser() actor: Actor, @Param('id', ParseIntPipe) id: number) {
    return this.tickets.remove(actor, id);
  }
}
