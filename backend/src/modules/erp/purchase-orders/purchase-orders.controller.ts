import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { PurchaseOrdersService } from './purchase-orders.service';

@Controller('api/v1/purchase-orders')
export class PurchaseOrdersController {
  constructor(private readonly orderService: PurchaseOrdersService) {}

  @Get()
  async index(
    @Query('search') search?: string,
    @Query('branch_id') branchId?: string,
    @Query('supplier_id') supplierId?: string,
    @Query('status') status?: string,
    @Query('page') page?: number,
    @Query('per_page') perPage?: number,
  ) {
    return this.orderService.findAll({
      search,
      branch_id: branchId,
      supplier_id: supplierId,
      status,
      page,
      per_page: perPage,
    });
  }

  @Get(':id')
  async show(@Param('id') id: string) {
    return this.orderService.findOne(id);
  }

  @Post()
  async store(@Body() body: any) {
    return this.orderService.create(body);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    return this.orderService.update(id, body);
  }

  @Post(':id/approve')
  async approve(@Param('id') id: string) {
    return this.orderService.approve(id);
  }

  @Post(':id/receive')
  async receive(@Param('id') id: string, @Body() body: any) {
    return this.orderService.receive(id, body);
  }

  @Post(':id/cancel')
  async cancel(@Param('id') id: string) {
    return this.orderService.cancel(id);
  }
}
