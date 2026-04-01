import {
  Injectable, NotFoundException, ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../../database/entities/role.entity';
import { RolePermission } from '../../database/entities/role-permission.entity';
import { Permission } from '../../database/entities/permission.entity';
import { CreateRoleDto } from './dto/create-role.dto';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
    @InjectRepository(RolePermission) private readonly rpRepo: Repository<RolePermission>,
    @InjectRepository(Permission) private readonly permRepo: Repository<Permission>,
  ) {}

  async create(dto: CreateRoleDto): Promise<Role> {
    return this.roleRepo.save(this.roleRepo.create(dto));
  }

  findAll(): Promise<Role[]> {
    return this.roleRepo.find({ relations: ['department', 'rolePermissions', 'rolePermissions.permission'] });
  }

  async findOne(id: string): Promise<Role> {
    const role = await this.roleRepo.findOne({
      where: { id },
      relations: ['department', 'rolePermissions', 'rolePermissions.permission'],
    });
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  async update(id: string, dto: Partial<CreateRoleDto>): Promise<Role> {
    const role = await this.findOne(id);
    Object.assign(role, dto);
    return this.roleRepo.save(role);
  }

  async remove(id: string): Promise<void> {
    const role = await this.findOne(id);
    await this.roleRepo.remove(role);
  }

  async assignPermission(roleId: string, permissionId: string): Promise<void> {
    const [role, perm] = await Promise.all([
      this.findOne(roleId),
      this.permRepo.findOne({ where: { id: permissionId } }),
    ]);
    if (!perm) throw new NotFoundException('Permission not found');

    const exists = await this.rpRepo.findOne({ where: { role_id: roleId, permission_id: permissionId } });
    if (exists) throw new ConflictException('Permission already assigned to role');

    await this.rpRepo.save({ role_id: roleId, permission_id: permissionId });
  }

  async removePermission(roleId: string, permissionId: string): Promise<void> {
    const rp = await this.rpRepo.findOne({ where: { role_id: roleId, permission_id: permissionId } });
    if (!rp) throw new NotFoundException('Permission not assigned to this role');
    await this.rpRepo.remove(rp);
  }
}
