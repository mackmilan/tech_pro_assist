import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { StockTransfersService } from './stock-transfers.service';

@Controller('api/v1/stock-transfers')
export class StockTransfersController {
  constructor(private readonly transferService: StockTransfersService) {}

  @Get()
  async index(
    @Query('search') search?: string,
    @Query('from_branch_id') fromBranchId?: string,
    @Query('to_branch_id') toBranchId?: string,
    @Query('status') status?: string,
    @Query('page') page?: number,
    @Query('per_page') perPage?: number,
  ) {
    return this.transferService.findAll({
      search,
      from_branch_id: fromBranchId,
      to_branch_id: toBranchId,
      status,
      page,
      per_page: perPage,
    });
  }

  @Get(':id')
  async show(@Param('id') id: string) {
    return this.transferService.findOne(id);
  }

  @Post()
  async store(@Body() body: any) {
    return this.transferService.create(body);
  }

  @Post(':id/send')
  async send(@Param('id') id: string) {
    return this.transferService.send(id);
  }

  @Post(':id/receive')
  async receive(@Param('id') id: string, @Body() body: any) {
    return this.transferService.receive(id, body);
  }

  @Post(':id/cancel')
  async cancel(@Param('id') id: string) {
    return this.transferService.cancel(id);
  }
}
