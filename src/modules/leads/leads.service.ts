import {
  Injectable, NotFoundException, ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Lead } from '../../database/entities/lead.entity';
import { User } from '../../database/entities/user.entity';
import { AbacEngineService } from '../abac/abac-engine.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';

@Injectable()
export class LeadsService {
  constructor(
    @InjectRepository(Lead) private readonly leadRepo: Repository<Lead>,
    private readonly abacEngine: AbacEngineService,
  ) {}

  async create(dto: CreateLeadDto, requestingUser: User): Promise<Lead> {
    // Default branch to requesting user's branch
    if (!requestingUser.is_super_admin) {
      dto.branch_id = requestingUser.branch_id;
    }

    const allowed = await this.abacEngine.evaluate({
      user: requestingUser,
      resource: 'lead',
      action: 'create',
      resourceData: dto as any,
    });

    if (!allowed && !requestingUser.is_super_admin && !requestingUser.is_branch_admin) {
      throw new ForbiddenException('ABAC: lead:create denied');
    }

    return this.leadRepo.save(this.leadRepo.create(dto));
  }

  async findAll(requestingUser: User): Promise<Lead[]> {
    const qb = this.leadRepo
      .createQueryBuilder('lead')
      .leftJoinAndSelect('lead.branch', 'branch')
      .leftJoinAndSelect('lead.department', 'department')
      .leftJoinAndSelect('lead.assignedUser', 'assignedUser')
      .select([
        'lead', 'branch.id', 'branch.name',
        'department.id', 'department.name',
        'assignedUser.id', 'assignedUser.name', 'assignedUser.email',
      ]);

    // Branch isolation
    if (!requestingUser.is_super_admin) {
      qb.where('lead.branch_id = :branchId', { branchId: requestingUser.branch_id });
    }

    const leads = await qb.getMany();

    // ABAC post-filter: evaluate each lead against read policy
    if (requestingUser.is_super_admin || requestingUser.is_branch_admin) {
      return leads;
    }

    const filtered: Lead[] = [];
    for (const lead of leads) {
      const allowed = await this.abacEngine.evaluate({
        user: requestingUser,
        resource: 'lead',
        action: 'read',
        resourceData: lead as any,
      });
      if (allowed) filtered.push(lead);
    }

    return filtered;
  }

  async findOne(id: string, requestingUser: User): Promise<Lead> {
    const lead = await this.leadRepo.findOne({
      where: { id },
      relations: ['branch', 'department', 'assignedUser', 'pipelineHistory', 'pipelineHistory.stage'],
    });
    if (!lead) throw new NotFoundException('Lead not found');

    this.assertBranchAccess(requestingUser, lead.branch_id);

    if (!requestingUser.is_super_admin && !requestingUser.is_branch_admin) {
      const allowed = await this.abacEngine.evaluate({
        user: requestingUser,
        resource: 'lead',
        action: 'read',
        resourceData: lead as any,
      });
      if (!allowed) throw new ForbiddenException('ABAC: lead:read denied');
    }

    return lead;
  }

  async update(id: string, dto: UpdateLeadDto, requestingUser: User): Promise<Lead> {
    const lead = await this.findOne(id, requestingUser);

    if (!requestingUser.is_super_admin && !requestingUser.is_branch_admin) {
      const allowed = await this.abacEngine.evaluate({
        user: requestingUser,
        resource: 'lead',
        action: 'update',
        resourceData: lead as any,
      });
      if (!allowed) throw new ForbiddenException('ABAC: lead:update denied');
    }

    Object.assign(lead, dto);
    return this.leadRepo.save(lead);
  }

  async remove(id: string, requestingUser: User): Promise<void> {
    const lead = await this.findOne(id, requestingUser);

    if (!requestingUser.is_super_admin && !requestingUser.is_branch_admin) {
      const allowed = await this.abacEngine.evaluate({
        user: requestingUser,
        resource: 'lead',
        action: 'delete',
        resourceData: lead as any,
      });
      if (!allowed) throw new ForbiddenException('ABAC: lead:delete denied');
    }

    await this.leadRepo.remove(lead);
  }

  private assertBranchAccess(requestingUser: User, resourceBranchId: string) {
    if (!requestingUser.is_super_admin && requestingUser.branch_id !== resourceBranchId) {
      throw new ForbiddenException('Access denied to this branch resource');
    }
  }
}
