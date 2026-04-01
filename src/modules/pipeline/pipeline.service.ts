import {
  Injectable, NotFoundException, ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Pipeline } from '../../database/entities/pipeline.entity';
import { PipelineStage } from '../../database/entities/pipeline-stage.entity';
import { LeadPipeline } from '../../database/entities/lead-pipeline.entity';
import { Lead } from '../../database/entities/lead.entity';
import { User } from '../../database/entities/user.entity';
import { CreatePipelineDto } from './dto/create-pipeline.dto';
import { CreatePipelineStageDto } from './dto/create-pipeline-stage.dto';

@Injectable()
export class PipelineService {
  constructor(
    @InjectRepository(Pipeline) private readonly pipelineRepo: Repository<Pipeline>,
    @InjectRepository(PipelineStage) private readonly stageRepo: Repository<PipelineStage>,
    @InjectRepository(LeadPipeline) private readonly leadPipelineRepo: Repository<LeadPipeline>,
    @InjectRepository(Lead) private readonly leadRepo: Repository<Lead>,
  ) {}

  // ── Pipelines ────────────────────────────────────────────────────────────
  async createPipeline(dto: CreatePipelineDto, user: User): Promise<Pipeline> {
    this.assertBranchAccess(user, dto.branch_id);
    return this.pipelineRepo.save(this.pipelineRepo.create(dto));
  }

  async findAllPipelines(user: User): Promise<Pipeline[]> {
    const qb = this.pipelineRepo
      .createQueryBuilder('pipeline')
      .leftJoinAndSelect('pipeline.stages', 'stages')
      .orderBy('stages.order', 'ASC');

    if (!user.is_super_admin) {
      qb.where('pipeline.branch_id = :branchId', { branchId: user.branch_id });
    }
    return qb.getMany();
  }

  async findPipeline(id: string, user: User): Promise<Pipeline> {
    const pipeline = await this.pipelineRepo.findOne({
      where: { id },
      relations: ['stages', 'branch'],
      order: { stages: { order: 'ASC' } },
    });
    if (!pipeline) throw new NotFoundException('Pipeline not found');
    this.assertBranchAccess(user, pipeline.branch_id);
    return pipeline;
  }

  async removePipeline(id: string, user: User): Promise<void> {
    const pipeline = await this.findPipeline(id, user);
    await this.pipelineRepo.remove(pipeline);
  }

  // ── Stages ───────────────────────────────────────────────────────────────
  async addStage(pipelineId: string, dto: CreatePipelineStageDto, user: User): Promise<PipelineStage> {
    const pipeline = await this.findPipeline(pipelineId, user);
    return this.stageRepo.save(
      this.stageRepo.create({ ...dto, pipeline_id: pipeline.id }),
    );
  }

  async removeStage(pipelineId: string, stageId: string, user: User): Promise<void> {
    await this.findPipeline(pipelineId, user); // branch check
    const stage = await this.stageRepo.findOne({ where: { id: stageId, pipeline_id: pipelineId } });
    if (!stage) throw new NotFoundException('Stage not found');
    await this.stageRepo.remove(stage);
  }

  // ── Lead movement ─────────────────────────────────────────────────────────
  async moveLead(leadId: string, stageId: string, user: User): Promise<LeadPipeline> {
    const lead = await this.leadRepo.findOne({ where: { id: leadId } });
    if (!lead) throw new NotFoundException('Lead not found');
    this.assertBranchAccess(user, lead.branch_id);

    const stage = await this.stageRepo.findOne({
      where: { id: stageId },
      relations: ['pipeline'],
    });
    if (!stage) throw new NotFoundException('Stage not found');
    this.assertBranchAccess(user, stage.pipeline.branch_id);

    // Upsert — one active stage per lead (most recent)
    const entry = this.leadPipelineRepo.create({ lead_id: leadId, stage_id: stageId });
    return this.leadPipelineRepo.save(entry);
  }

  async getLeadHistory(leadId: string, user: User): Promise<LeadPipeline[]> {
    const lead = await this.leadRepo.findOne({ where: { id: leadId } });
    if (!lead) throw new NotFoundException('Lead not found');
    this.assertBranchAccess(user, lead.branch_id);

    return this.leadPipelineRepo.find({
      where: { lead_id: leadId },
      relations: ['stage', 'stage.pipeline'],
      order: { updated_at: 'DESC' },
    });
  }

  private assertBranchAccess(user: User, resourceBranchId: string) {
    if (!user.is_super_admin && user.branch_id !== resourceBranchId) {
      throw new ForbiddenException('Access denied to this branch resource');
    }
  }
}
