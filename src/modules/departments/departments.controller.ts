import {
  Controller, Get, Post, Body, Patch, Param, Delete,
  UseGuards, ParseUUIDPipe, Query, HttpCode, HttpStatus,
} from '@nestjs/common';
import { DepartmentsService } from './departments.service';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BranchGuard } from '../../common/guards';
import { CurrentUser } from '../../common/decorators';
import { User } from '../../database/entities/user.entity';

@Controller('departments')
@UseGuards(JwtAuthGuard, BranchGuard)
export class DepartmentsController {
  constructor(private readonly departmentsService: DepartmentsService) {}

  @Post()
  create(@Body() dto: CreateDepartmentDto, @CurrentUser() user: User) {
    return this.departmentsService.create(dto, user);
  }

  @Get()
  findAll(@CurrentUser() user: User, @Query('branch_id') branchId?: string) {
    return this.departmentsService.findAll(user, branchId);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: User) {
    return this.departmentsService.findOne(id, user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: Partial<CreateDepartmentDto>,
    @CurrentUser() user: User,
  ) {
    return this.departmentsService.update(id, dto, user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: User) {
    return this.departmentsService.remove(id, user);
  }
}
