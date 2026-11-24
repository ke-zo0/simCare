import { Body, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Actor, CurrentUser, JwtGuard } from './auth';
import { databaseWrite, requireRecord } from './database';
import { ReplyDto, ReplyUpdateDto } from './dto';
import { Reply, Role } from './entities';
import { TicketsService } from './tickets';
import { requireRole } from './users';

@Injectable()
export class RepliesService {
  constructor(
    @InjectRepository(Reply) private readonly replies: Repository<Reply>,
    private readonly tickets: TicketsService,
  ) {}

  async list(actor: Actor, ticketId?: number) {
    if (ticketId !== undefined) await this.tickets.read(actor, ticketId);
    return this.replies.find({
      where: { ticketId, ticket: actor.role === Role.Customer ? { userId: actor.userId } : undefined },
      order: { responseId: 'ASC' },
    });
  }

  async read(actor: Actor, responseId: number) {
    const reply = requireRecord(await this.replies.findOneBy({ responseId }), 'Reply');
    if (actor.role === Role.Customer) await this.tickets.read(actor, reply.ticketId);
    return reply;
  }

  async create(actor: Actor, body: ReplyDto) {
    requireRole(actor, Role.Staff, Role.Admin);
    await this.tickets.read(actor, body.ticketId);
    const result = await databaseWrite(this.replies.insert({ ...body, staffId: actor.userId }));
    return this.read(actor, result.identifiers[0].responseId);
  }

  async update(actor: Actor, responseId: number, body: ReplyUpdateDto) {
    await this.requireEditor(actor, responseId);
    const result = await databaseWrite(this.replies.update(responseId, body));
    if (!result.affected) requireRecord(null, 'Reply');
    return this.read(actor, responseId);
  }

  async remove(actor: Actor, responseId: number) {
    await this.requireEditor(actor, responseId);
    const result = await databaseWrite(this.replies.delete(responseId));
    if (!result.affected) requireRecord(null, 'Reply');
  }

  private async requireEditor(actor: Actor, responseId: number) {
    requireRole(actor, Role.Staff, Role.Admin);
    const reply = await this.read(actor, responseId);
    if (actor.role === Role.Staff && reply.staffId !== actor.userId) {
      throw new ForbiddenException('Only the author or an administrator may edit this reply');
    }
  }
}

@Controller('staff-responses')
@UseGuards(JwtGuard)
export class RepliesController {
  constructor(private readonly replies: RepliesService) {}

  @Get()
  list(
    @CurrentUser() actor: Actor,
    @Query('ticketId', new ParseIntPipe({ optional: true })) ticketId?: number,
  ) {
    return this.replies.list(actor, ticketId);
  }

  @Get(':id')
  read(@CurrentUser() actor: Actor, @Param('id', ParseIntPipe) id: number) {
    return this.replies.read(actor, id);
  }

  @Post()
  create(@CurrentUser() actor: Actor, @Body() body: ReplyDto) {
    return this.replies.create(actor, body);
  }

  @Patch(':id')
  update(@CurrentUser() actor: Actor, @Param('id', ParseIntPipe) id: number, @Body() body: ReplyUpdateDto) {
    return this.replies.update(actor, id, body);
  }

  @Delete(':id') @HttpCode(204)
  remove(@CurrentUser() actor: Actor, @Param('id', ParseIntPipe) id: number) {
    return this.replies.remove(actor, id);
  }
}
