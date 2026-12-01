import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Actor } from '../auth/jwt.guard';
import { CategoriesService } from '../categories/categories.service';
import { databaseWrite, requireRecord } from '../database/repository-errors';
import { FollowUpDto, GuestFollowUpDto, GuestTicketDto, TicketDto, TicketUpdateDto } from '../common/dto';
import { GuestFollowUp, Role, Status, Ticket, User } from '../database/entities';
import { requireRole } from '../common/roles';

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Ticket) private readonly tickets: Repository<Ticket>,
    @InjectRepository(GuestFollowUp) private readonly guestFollowUps: Repository<GuestFollowUp>,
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

  async createGuest(body: GuestTicketDto) {
    if (body.categoryId !== undefined) await this.categories.read(body.categoryId);
    const result = await databaseWrite(this.tickets.insert({
      userId: null,
      guestPhone: body.phoneNumber,
      categoryId: body.categoryId ?? null,
      subject: body.subject,
      description: body.description,
    }));
    return { ticketId: result.identifiers[0].ticketId, status: Status.Pending };
  }

  async createGuestFollowUp(ticketId: number, body: GuestFollowUpDto) {
    const ticket = await this.findGuestTicket(ticketId, body.phoneNumber);
    return this.saveFollowUp(ticket, body);
  }

  async createCustomerFollowUp(actor: Actor, ticketId: number, body: FollowUpDto) {
    requireRole(actor, Role.Customer);
    const ticket = await this.read(actor, ticketId);
    return this.saveFollowUp(ticket, body);
  }

  private async saveFollowUp(ticket: Ticket, body: FollowUpDto) {
    await databaseWrite(this.guestFollowUps.insert({ ticketId: ticket.ticketId, message: body.message }));
    return { ticketId: ticket.ticketId, status: ticket.status };
  }

  async listFollowUps(actor: Actor, ticketId: number) {
    await this.read(actor, ticketId);
    return this.guestFollowUps.find({ where: { ticketId }, order: { guestFollowUpId: 'ASC' } });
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

  async removeGuestReports(actor: Actor, phoneNumber: string) {
    requireRole(actor, Role.Admin, Role.Staff);
    const result = await databaseWrite(this.tickets.delete({ guestPhone: phoneNumber, userId: IsNull() }));
    if (!result.affected) requireRecord(null, 'Guest reports');
  }

  private async findGuestTicket(ticketId: number, phoneNumber: string) {
    return requireRecord(
      await this.tickets.findOneBy({ ticketId, userId: IsNull(), guestPhone: phoneNumber }),
      'Guest report',
    );
  }
}
