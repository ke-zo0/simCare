import { ForbiddenException } from '@nestjs/common';
import { Actor } from '../auth/jwt.guard';
import { Role } from '../database/entities';

export function requireRole(actor: Actor, ...roles: Role[]) {
  if (!roles.includes(actor.role)) throw new ForbiddenException('Role cannot perform this action');
}
