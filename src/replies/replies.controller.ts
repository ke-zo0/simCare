import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Actor, CurrentUser, JwtGuard } from '../auth/jwt.guard';
import { ReplyDto, ReplyUpdateDto } from '../common/dto';
import { RepliesService } from './replies.service';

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
