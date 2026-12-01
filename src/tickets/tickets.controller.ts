import { Body, Controller, Delete, Get, HttpCode, Param, ParseEnumPipe, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Actor, CurrentUser, JwtGuard } from '../auth/jwt.guard';
import { FollowUpDto, GuestFollowUpDto, GuestTicketDto, MobileNumberDto, TicketDto, TicketUpdateDto } from '../common/dto';
import { Role, Status } from '../database/entities';
import { requireRole } from '../common/roles';
import { TicketsService } from './tickets.service';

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

  @Get(':id/follow-ups')
  listFollowUps(@CurrentUser() actor: Actor, @Param('id', ParseIntPipe) id: number) {
    return this.tickets.listFollowUps(actor, id);
  }

  @Post(':id/follow-ups')
  createFollowUp(@CurrentUser() actor: Actor, @Param('id', ParseIntPipe) id: number, @Body() body: FollowUpDto) {
    return this.tickets.createCustomerFollowUp(actor, id, body);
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

@Controller('guest-reports')
export class GuestReportsController {
  constructor(private readonly tickets: TicketsService) {}

  @Post()
  create(@Body() body: GuestTicketDto) {
    return this.tickets.createGuest(body);
  }

  @Delete('by-phone') @HttpCode(204)
  @UseGuards(JwtGuard)
  removeGuestReports(@CurrentUser() actor: Actor, @Body() body: MobileNumberDto) {
    return this.tickets.removeGuestReports(actor, body.phoneNumber);
  }

  @Post(':ticketId/follow-ups')
  createFollowUp(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @Body() body: GuestFollowUpDto,
  ) {
    return this.tickets.createGuestFollowUp(ticketId, body);
  }

  @Get(':ticketId/follow-ups')
  @UseGuards(JwtGuard)
  listFollowUps(
    @CurrentUser() actor: Actor,
    @Param('ticketId', ParseIntPipe) ticketId: number,
  ) {
    requireRole(actor, Role.Staff, Role.Admin);
    return this.tickets.listFollowUps(actor, ticketId);
  }
}
