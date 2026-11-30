import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { CategoriesService } from './categories.service';

@Controller('api/v1/categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  async index(
    @Query('search') search?: string,
    @Query('parent_id') parentId?: string,
  ) {
    return this.categoriesService.findAll({ search, parent_id: parentId });
  }

  @Get(':id')
  async show(@Param('id') id: string) {
    return this.categoriesService.findOne(id);
  }

  @Post()
  async store(@Body() body: { name: string; parent_id?: string | null }) {
    return this.categoriesService.create(body);
  }

  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() body: { name?: string; parent_id?: string | null },
  ) {
    return this.categoriesService.update(id, body);
  }

  @Delete(':id')
  async destroy(@Param('id') id: string) {
    return this.categoriesService.remove(id);
  }
}
