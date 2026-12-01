import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { Actor, CurrentUser, JwtGuard } from '../auth/jwt.guard';
import { AccountDto, MobileNumberDto } from '../common/dto';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  list(@CurrentUser() actor: Actor) { return this.users.list(actor); }

  @Get('customers')
  listCustomers(@CurrentUser() actor: Actor) {
    return this.users.listCustomers(actor);
  }

  @Get(':id')
  read(@CurrentUser() actor: Actor, @Param('id', ParseIntPipe) id: number) {
    return this.users.read(actor, id);
  }

  @Post()
  create(@CurrentUser() actor: Actor, @Body() body: AccountDto) {
    return this.users.create(actor, body);
  }

  @Put(':id')
  update(@CurrentUser() actor: Actor, @Param('id', ParseIntPipe) id: number, @Body() body: AccountDto) {
    return this.users.update(actor, id, body);
  }

  @Patch('me/phone')
  setCustomerPhone(@CurrentUser() actor: Actor, @Body() body: MobileNumberDto) {
    return this.users.setCustomerPhone(actor, body);
  }

  @Delete(':id') @HttpCode(204)
  remove(@CurrentUser() actor: Actor, @Param('id', ParseIntPipe) id: number) {
    return this.users.remove(actor, id);
  }
}
