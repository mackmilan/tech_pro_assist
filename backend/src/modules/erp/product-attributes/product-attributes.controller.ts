import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { ProductAttributesService } from './product-attributes.service';

@Controller('api/v1/product-attributes')
export class ProductAttributesController {
  constructor(private readonly attributesService: ProductAttributesService) {}

  @Get()
  async index(
    @Query('search') search?: string,
    @Query('active') active?: boolean,
    @Query('category_id') categoryId?: string,
  ) {
    return this.attributesService.findAll({ search, active, category_id: categoryId });
  }

  @Get(':id')
  async show(@Param('id') id: string) {
    return this.attributesService.findOne(id);
  }

  @Post()
  async store(@Body() body: any) {
    return this.attributesService.create(body);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    return this.attributesService.update(id, body);
  }

  @Delete(':id')
  async destroy(@Param('id') id: string) {
    return this.attributesService.remove(id);
  }
}
