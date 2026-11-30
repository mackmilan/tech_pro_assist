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
import { BranchesService } from './branches.service';
import { CreateBranchDto, UpdateBranchDto } from './dto/branch.dto';

@Controller('api/v1/branches')
export class BranchesController {
  constructor(private readonly branchesService: BranchesService) {}

  @Get()
  async index(
    @Query('search') search?: string,
    @Query('active') active?: boolean,
    @Query('page') page?: number,
    @Query('per_page') perPage?: number,
    @Query('all') all?: string,
  ) {
    if (all === 'true') {
      const data = await this.branchesService.listAllActive();
      return { data };
    }
    return this.branchesService.findAll({ search, active, page, per_page: perPage });
  }

  @Get(':id')
  async show(@Param('id') id: string) {
    return this.branchesService.findOne(id);
  }

  @Post()
  async store(@Body() dto: CreateBranchDto) {
    return this.branchesService.create(dto);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateBranchDto) {
    return this.branchesService.update(id, dto);
  }

  @Delete(':id')
  async destroy(@Param('id') id: string) {
    return this.branchesService.remove(id);
  }
}
