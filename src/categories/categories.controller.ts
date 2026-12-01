import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { Actor, CurrentUser, JwtGuard } from '../auth/jwt.guard';
import { CategoryDto } from '../common/dto';
import { CategoriesService } from './categories.service';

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
