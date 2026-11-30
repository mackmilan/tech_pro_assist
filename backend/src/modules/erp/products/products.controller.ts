import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { ProductsService } from './products.service';

@Controller('api/v1/products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  async index(
    @Query('search') search?: string,
    @Query('category_id') categoryId?: string,
    @Query('brand_id') brandId?: string,
    @Query('active') active?: boolean,
    @Query('is_supply') isSupply?: boolean,
    @Query('page') page?: number,
    @Query('per_page') perPage?: number,
    @Query('all') all?: boolean,
  ) {
    return this.productsService.findAll({
      search,
      category_id: categoryId,
      brand_id: brandId,
      active,
      is_supply: isSupply,
      page,
      per_page: perPage,
      all,
    });
  }

  @Get('by-barcode/:code')
  async byBarcode(@Param('code') code: string) {
    return this.productsService.findByBarcodeOrSku(code);
  }

  @Get(':id')
  async show(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  @Post()
  async store(@Body() body: any) {
    return this.productsService.create(body);
  }

  @Post('import')
  async importBatch(@Body() body: { items: any[] }) {
    return this.productsService.importProducts(body.items || []);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    return this.productsService.update(id, body);
  }

  @Delete(':id')
  async destroy(@Param('id') id: string) {
    return this.productsService.remove(id);
  }
}
