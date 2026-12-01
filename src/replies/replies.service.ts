import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Actor } from '../auth/jwt.guard';
import { databaseWrite, requireRecord } from '../database/repository-errors';
import { ReplyDto, ReplyUpdateDto } from '../common/dto';
import { Reply, Role } from '../database/entities';
import { TicketsService } from '../tickets/tickets.service';
import { requireRole } from '../common/roles';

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
