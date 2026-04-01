import {
  Injectable, NotFoundException, ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Department } from '../../database/entities/department.entity';
import { User } from '../../database/entities/user.entity';
import { CreateDepartmentDto } from './dto/create-department.dto';

@Injectable()
export class DepartmentsService {
  constructor(
    @InjectRepository(Department)
    private readonly deptRepo: Repository<Department>,
  ) {}

  async create(dto: CreateDepartmentDto, requestingUser: User): Promise<Department> {
    this.assertBranchAccess(requestingUser, dto.branch_id);
    return this.deptRepo.save(this.deptRepo.create(dto));
  }

  async findAll(requestingUser: User, branchId?: string): Promise<Department[]> {
    const targetBranchId = requestingUser.is_super_admin
      ? branchId
      : requestingUser.branch_id;

    const qb = this.deptRepo
      .createQueryBuilder('dept')
      .leftJoinAndSelect('dept.branch', 'branch');

    if (targetBranchId) {
      qb.where('dept.branch_id = :branchId', { branchId: targetBranchId });
    }

    return qb.getMany();
  }

  async findOne(id: string, requestingUser: User): Promise<Department> {
    const dept = await this.deptRepo.findOne({
      where: { id },
      relations: ['branch', 'roles'],
    });
    if (!dept) throw new NotFoundException('Department not found');
    this.assertBranchAccess(requestingUser, dept.branch_id);
    return dept;
  }

  async update(id: string, dto: Partial<CreateDepartmentDto>, requestingUser: User): Promise<Department> {
    const dept = await this.findOne(id, requestingUser);
    Object.assign(dept, dto);
    return this.deptRepo.save(dept);
  }

  async remove(id: string, requestingUser: User): Promise<void> {
    const dept = await this.findOne(id, requestingUser);
    await this.deptRepo.remove(dept);
  }

  private assertBranchAccess(requestingUser: User, resourceBranchId: string) {
    if (!requestingUser.is_super_admin && requestingUser.branch_id !== resourceBranchId) {
      throw new ForbiddenException('Access denied to this branch resource');
    }
  }
}
