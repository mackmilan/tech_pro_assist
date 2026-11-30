import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { ProductConditionsService } from './product-conditions.service';

@Controller('api/v1/product-conditions')
export class ProductConditionsController {
  constructor(private readonly conditionsService: ProductConditionsService) {}

  @Get()
  async index(@Query('search') search?: string, @Query('active') active?: boolean) {
    return this.conditionsService.findAll({ search, active });
  }

  @Get(':id')
  async show(@Param('id') id: string) {
    return this.conditionsService.findOne(id);
  }

  @Post()
  async store(@Body() body: { name: string; active?: boolean }) {
    return this.conditionsService.create(body);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: { name?: string; active?: boolean }) {
    return this.conditionsService.update(id, body);
  }

  @Delete(':id')
  async destroy(@Param('id') id: string) {
    return this.conditionsService.remove(id);
  }
}
