import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Actor } from '../auth/jwt.guard';
import { databaseWrite, requireRecord } from '../database/repository-errors';
import { CategoryDto } from '../common/dto';
import { Category, Role } from '../database/entities';
import { requireRole } from '../common/roles';

@Injectable()
export class CategoriesService {
  constructor(@InjectRepository(Category) private readonly categories: Repository<Category>) {}

  list() {
    return this.categories.find({ order: { categoryId: 'ASC' } });
  }

  async read(categoryId: number) {
    return requireRecord(await this.categories.findOneBy({ categoryId }), 'Category');
  }

  async create(actor: Actor, body: CategoryDto) {
    requireRole(actor, Role.Admin);
    const result = await databaseWrite(this.categories.insert(body));
    return this.read(result.identifiers[0].categoryId);
  }

  async update(actor: Actor, categoryId: number, body: CategoryDto) {
    requireRole(actor, Role.Admin);
    const result = await databaseWrite(this.categories.update(categoryId, body));
    if (!result.affected) requireRecord(null, 'Category');
    return this.read(categoryId);
  }

  async remove(actor: Actor, categoryId: number) {
    requireRole(actor, Role.Admin);
    const result = await databaseWrite(this.categories.delete(categoryId));
    if (!result.affected) requireRecord(null, 'Category');
  }
}
