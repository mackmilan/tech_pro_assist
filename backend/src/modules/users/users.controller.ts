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
import { UsersService } from './users.service';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('api/v1/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async index(
    @Query('search') search?: string,
    @Query('active') active?: boolean,
    @Query('page') page?: number,
    @Query('per_page') perPage?: number,
  ) {
    return this.usersService.findAll({ search, active, page, per_page: perPage });
  }

  @Get(':id')
  async show(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Post()
  async store(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser() user: any,
  ) {
    return this.usersService.update(id, dto, user?.id);
  }

  @Delete(':id')
  async destroy(@Param('id') id: string, @CurrentUser() user: any) {
    return this.usersService.remove(id, user?.id);
  }
}
