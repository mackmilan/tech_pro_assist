import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { BrandsService } from './brands.service';

@Controller('api/v1/brands')
export class BrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  @Get()
  async index(@Query('search') search?: string, @Query('active') active?: boolean) {
    return this.brandsService.findAll({ search, active });
  }

  @Get(':id')
  async show(@Param('id') id: string) {
    return this.brandsService.findOne(id);
  }

  @Post()
  async store(@Body() body: { name: string; active?: boolean }) {
    return this.brandsService.create(body);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: { name?: string; active?: boolean }) {
    return this.brandsService.update(id, body);
  }

  @Delete(':id')
  async destroy(@Param('id') id: string) {
    return this.brandsService.remove(id);
  }
}
