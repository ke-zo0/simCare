import { Body, ConflictException, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, Param, ParseIntPipe, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Actor, CurrentUser, JwtGuard, hashPassword } from './auth';
import { databaseWrite, requireRecord } from './database';
import { AccountDto, MobileNumberDto } from './dto';
import { Role, User } from './entities';

export function requireRole(actor: Actor, ...roles: Role[]) {
  if (!roles.includes(actor.role)) throw new ForbiddenException('Role cannot perform this action');
}

function accountView({ userId, fullName, email, role }: User) {
  return { userId, fullName, email, role };
}

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  async list(actor: Actor) {
    requireRole(actor, Role.Admin);
    return (await this.users.find({ order: { userId: 'ASC' } })).map(accountView);
  }

  async listCustomers(actor: Actor) {
    requireRole(actor, Role.Staff, Role.Admin);
    return this.users.find({
      where: { role: Role.Customer },
      select: { userId: true, fullName: true, email: true },
      order: { fullName: 'ASC', userId: 'ASC' },
    });
  }

  async read(actor: Actor, userId: number) {
    requireRole(actor, Role.Admin);
    return accountView(await this.find(userId));
  }

  async create(actor: Actor, body: AccountDto) {
    requireRole(actor, Role.Admin);
    const user = this.users.create(await this.fields(body, Role.Customer));
    const result = await databaseWrite(this.users.insert(user));
    return accountView(await this.find(result.identifiers[0].userId));
  }

  async update(actor: Actor, userId: number, body: AccountDto) {
    requireRole(actor, Role.Admin);
    const user = await this.find(userId);
    if (body.role && body.role !== user.role) {
      throw new ConflictException('Account roles are fixed after creation');
    }
    const result = await databaseWrite(this.users.update(userId, await this.fields(body, user.role)));
    if (!result.affected) requireRecord(null, 'User');
    return accountView(await this.find(userId));
  }

  async setCustomerPhone(actor: Actor, body: MobileNumberDto) {
    requireRole(actor, Role.Customer);
    const result = await databaseWrite(this.users.update(actor.userId, { phoneNumber: body.phoneNumber }));
    if (!result.affected) requireRecord(null, 'User');
    return { phoneNumber: body.phoneNumber };
  }

  async remove(actor: Actor, userId: number) {
    requireRole(actor, Role.Admin, Role.Staff);
    if (actor.userId === userId) throw new ConflictException('You cannot delete your own account');
    const target = await this.find(userId);
    if (actor.role === Role.Staff) requireRole(target, Role.Customer);
    try {
      const result = await databaseWrite(this.users.delete({ userId, role: target.role }));
      if (!result.affected) requireRecord(null, 'User');
    } catch (error) {
      if (error instanceof ConflictException) {
        throw new ConflictException('This account cannot be deleted while its tickets or replies are still linked to it');
      }
      throw error;
    }
  }

  private async find(userId: number) {
    return requireRecord(await this.users.findOneBy({ userId }), 'User');
  }

  private async fields(body: AccountDto, defaultRole: Role) {
    return {
      fullName: body.fullName,
      email: body.email.toLowerCase(),
      passwordHash: await hashPassword(body.password),
      role: body.role ?? defaultRole,
    };
  }
}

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
