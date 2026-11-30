import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { ProductFiscalAttributesService } from './product-fiscal-attributes.service';

@Controller('api/v1/product-fiscal-attributes')
export class ProductFiscalAttributesController {
  constructor(private readonly fiscalService: ProductFiscalAttributesService) {}

  @Get()
  async index(@Query('target_type') targetType?: string, @Query('search') search?: string) {
    return this.fiscalService.findAll({ target_type: targetType, search });
  }

  @Get(':id')
  async show(@Param('id') id: string) {
    return this.fiscalService.findOne(id);
  }

  @Post()
  async store(@Body() body: any) {
    return this.fiscalService.create(body);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    return this.fiscalService.update(id, body);
  }

  @Delete(':id')
  async destroy(@Param('id') id: string) {
    return this.fiscalService.remove(id);
  }
}
