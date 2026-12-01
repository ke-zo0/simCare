import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { hashPassword } from '../auth/auth.service';
import { Actor } from '../auth/jwt.guard';
import { requireRole } from '../common/roles';
import { databaseWrite, requireRecord } from '../database/repository-errors';
import { AccountDto, MobileNumberDto } from '../common/dto';
import { Role, User } from '../database/entities';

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
