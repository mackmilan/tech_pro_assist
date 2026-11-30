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
import { StockService } from './stock.service';

@Controller('api/v1')
export class StockController {
  constructor(private readonly stockService: StockService) {}

  // Locations
  @Get('stock-locations')
  async listLocations(
    @Query('branch_id') branchId?: string,
    @Query('search') search?: string,
  ) {
    return this.stockService.findAllLocations({ branch_id: branchId, search });
  }

  @Get('stock-locations/:id')
  async showLocation(@Param('id') id: string) {
    return this.stockService.findLocation(id);
  }

  @Post('stock-locations')
  async createLocation(@Body() body: any) {
    return this.stockService.createLocation(body);
  }

  @Put('stock-locations/:id')
  async updateLocation(@Param('id') id: string, @Body() body: any) {
    return this.stockService.updateLocation(id, body);
  }

  @Delete('stock-locations/:id')
  async deleteLocation(@Param('id') id: string) {
    return this.stockService.removeLocation(id);
  }

  // Stock Balance & Items
  @Get('stock-items')
  async listStockItems(
    @Query('branch_id') branchId?: string,
    @Query('product_id') productId?: string,
  ) {
    return this.stockService.getStockItems({ branch_id: branchId, product_id: productId });
  }

  @Get('stock/balance')
  async getStockBalance(
    @Query('branch_id') branchId?: string,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('per_page') perPage?: number,
  ) {
    return this.stockService.getStockBalance({
      branch_id: branchId,
      search,
      page,
      per_page: perPage,
    });
  }

  // Movements
  @Get('stock-movements')
  async listMovements(
    @Query('branch_id') branchId?: string,
    @Query('product_id') productId?: string,
    @Query('type') type?: string,
    @Query('page') page?: number,
    @Query('per_page') perPage?: number,
  ) {
    return this.stockService.getMovements({
      branch_id: branchId,
      product_id: productId,
      type,
      page,
      per_page: perPage,
    });
  }

  @Post('stock-movements')
  async createMovement(@Body() body: any) {
    return this.stockService.recordMovement(body);
  }

  // Available Units
  @Get('stock-transfers/available-units')
  async availableUnits(
    @Query('branch_id') branchId: string,
    @Query('product_id') productId: string,
    @Query('location_id') locationId?: string,
  ) {
    return this.stockService.getAvailableUnits({
      branch_id: branchId,
      product_id: productId,
      location_id: locationId,
    });
  }
}
