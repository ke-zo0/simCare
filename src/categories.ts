import { Body, Controller, Delete, Get, HttpCode, Injectable, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Actor, CurrentUser, JwtGuard } from './auth';
import { databaseWrite, requireRecord } from './database';
import { CategoryDto } from './dto';
import { Category, Role } from './entities';
import { requireRole } from './users';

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

@Controller('issue-categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  list() { return this.categories.list(); }

  @UseGuards(JwtGuard)
  @Get(':id')
  read(@Param('id', ParseIntPipe) id: number) { return this.categories.read(id); }

  @UseGuards(JwtGuard)
  @Post()
  create(@CurrentUser() actor: Actor, @Body() body: CategoryDto) {
    return this.categories.create(actor, body);
  }

  @UseGuards(JwtGuard)
  @Patch(':id')
  update(@CurrentUser() actor: Actor, @Param('id', ParseIntPipe) id: number, @Body() body: CategoryDto) {
    return this.categories.update(actor, id, body);
  }

  @UseGuards(JwtGuard)
  @Delete(':id') @HttpCode(204)
  remove(@CurrentUser() actor: Actor, @Param('id', ParseIntPipe) id: number) {
    return this.categories.remove(actor, id);
  }
}
