import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { SuppliersService } from './suppliers.service';

@Controller('api/v1/suppliers')
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Get()
  async index(@Query('search') search?: string) {
    return this.suppliersService.findAll({ search });
  }

  @Get(':id')
  async show(@Param('id') id: string) {
    return this.suppliersService.findOne(id);
  }

  @Post()
  async store(@Body() body: any) {
    return this.suppliersService.create(body);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    return this.suppliersService.update(id, body);
  }

  @Delete(':id')
  async destroy(@Param('id') id: string) {
    return this.suppliersService.remove(id);
  }
}
