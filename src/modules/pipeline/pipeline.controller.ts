import {
  Controller, Get, Post, Body, Delete, Param,
  UseGuards, ParseUUIDPipe, HttpCode, HttpStatus,
} from '@nestjs/common';
import { PipelineService } from './pipeline.service';
import { CreatePipelineDto } from './dto/create-pipeline.dto';
import { CreatePipelineStageDto } from './dto/create-pipeline-stage.dto';
import { MoveLeadDto } from './dto/move-lead.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BranchGuard, PermissionsGuard } from '../../common/guards';
import { CurrentUser, Permissions } from '../../common/decorators';
import { User } from '../../database/entities/user.entity';

@Controller('pipeline')
@UseGuards(JwtAuthGuard, BranchGuard, PermissionsGuard)
export class PipelineController {
  constructor(private readonly pipelineService: PipelineService) {}

  // ── Pipelines ────────────────────────────────────────────────────────────
  @Post()
  @Permissions('pipeline:create')
  createPipeline(@Body() dto: CreatePipelineDto, @CurrentUser() user: User) {
    return this.pipelineService.createPipeline(dto, user);
  }

  @Get()
  @Permissions('pipeline:read')
  findAll(@CurrentUser() user: User) {
    return this.pipelineService.findAllPipelines(user);
  }

  @Get(':id')
  @Permissions('pipeline:read')
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: User) {
    return this.pipelineService.findPipeline(id, user);
  }

  @Delete(':id')
  @Permissions('pipeline:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  removePipeline(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: User) {
    return this.pipelineService.removePipeline(id, user);
  }

  // ── Stages ───────────────────────────────────────────────────────────────
  @Post(':id/stages')
  @Permissions('pipeline:update')
  addStage(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreatePipelineStageDto,
    @CurrentUser() user: User,
  ) {
    return this.pipelineService.addStage(id, dto, user);
  }

  @Delete(':id/stages/:stageId')
  @Permissions('pipeline:update')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeStage(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('stageId', ParseUUIDPipe) stageId: string,
    @CurrentUser() user: User,
  ) {
    return this.pipelineService.removeStage(id, stageId, user);
  }

  // ── Lead movement ─────────────────────────────────────────────────────────
  @Post('move-lead')
  @Permissions('lead:update')
  moveLead(@Body() dto: MoveLeadDto, @CurrentUser() user: User) {
    return this.pipelineService.moveLead(dto.lead_id, dto.stage_id, user);
  }

  @Get('leads/:leadId/history')
  @Permissions('lead:read')
  getLeadHistory(@Param('leadId', ParseUUIDPipe) leadId: string, @CurrentUser() user: User) {
    return this.pipelineService.getLeadHistory(leadId, user);
  }
}
