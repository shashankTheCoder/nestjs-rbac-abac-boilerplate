import {
  Controller, Get, Post, Body, Patch, Param, Delete,
  UseGuards, ParseUUIDPipe, HttpCode, HttpStatus,
} from '@nestjs/common';
import { LeadsService } from './leads.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BranchGuard, PermissionsGuard } from '../../common/guards';
import { CurrentUser, Permissions } from '../../common/decorators';
import { User } from '../../database/entities/user.entity';

/**
 * Leads Controller — demonstrates all 6 authorization layers.
 *
 * Layer order:
 *   1. JwtAuthGuard      → validates JWT
 *   2. BranchGuard       → branch isolation
 *   3. PermissionsGuard  → RBAC permission check
 *   4. ABAC              → evaluated inside LeadsService per operation
 */
@Controller('leads')
@UseGuards(JwtAuthGuard, BranchGuard, PermissionsGuard)
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Post()
  @Permissions('lead:create')
  create(@Body() dto: CreateLeadDto, @CurrentUser() user: User) {
    return this.leadsService.create(dto, user);
  }

  @Get()
  @Permissions('lead:read')
  findAll(@CurrentUser() user: User) {
    return this.leadsService.findAll(user);
  }

  @Get(':id')
  @Permissions('lead:read')
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: User) {
    return this.leadsService.findOne(id, user);
  }

  @Patch(':id')
  @Permissions('lead:update')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateLeadDto,
    @CurrentUser() user: User,
  ) {
    return this.leadsService.update(id, dto, user);
  }

  @Delete(':id')
  @Permissions('lead:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: User) {
    return this.leadsService.remove(id, user);
  }
}
