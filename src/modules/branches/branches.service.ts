import {
  Injectable, NotFoundException, ForbiddenException, ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Branch } from '../../database/entities/branch.entity';
import { User } from '../../database/entities/user.entity';
import { CreateBranchDto } from './dto/create-branch.dto';

@Injectable()
export class BranchesService {
  constructor(
    @InjectRepository(Branch) private readonly branchRepo: Repository<Branch>,
  ) {}

  async create(dto: CreateBranchDto, requestingUser: User): Promise<Branch> {
    if (!requestingUser.is_super_admin) {
      throw new ForbiddenException('Only super admins can create branches');
    }
    const exists = await this.branchRepo.findOne({ where: { name: dto.name } });
    if (exists) throw new ConflictException('Branch name already exists');
    return this.branchRepo.save(this.branchRepo.create(dto));
  }

  async findAll(requestingUser: User): Promise<Branch[]> {
    if (requestingUser.is_super_admin) {
      return this.branchRepo.find();
    }
    return this.branchRepo.find({ where: { id: requestingUser.branch_id } });
  }

  async findOne(id: string, requestingUser: User): Promise<Branch> {
    const branch = await this.branchRepo.findOne({
      where: { id },
      relations: ['departments'],
    });
    if (!branch) throw new NotFoundException('Branch not found');

    if (!requestingUser.is_super_admin && requestingUser.branch_id !== id) {
      throw new ForbiddenException('Access denied to this branch');
    }

    return branch;
  }

  async update(id: string, dto: Partial<CreateBranchDto>, requestingUser: User): Promise<Branch> {
    const branch = await this.findOne(id, requestingUser);
    if (!requestingUser.is_super_admin) {
      throw new ForbiddenException('Only super admins can update branches');
    }
    Object.assign(branch, dto);
    return this.branchRepo.save(branch);
  }

  async remove(id: string, requestingUser: User): Promise<void> {
    if (!requestingUser.is_super_admin) {
      throw new ForbiddenException('Only super admins can delete branches');
    }
    const branch = await this.findOne(id, requestingUser);
    await this.branchRepo.remove(branch);
  }
}
