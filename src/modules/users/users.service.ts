import {
  Injectable, NotFoundException, ConflictException,
  ForbiddenException, BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { ConfigService } from '@nestjs/config';
import { User } from '../../database/entities/user.entity';
import { UserRole } from '../../database/entities/user-role.entity';
import { Role } from '../../database/entities/role.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(UserRole) private readonly userRoleRepo: Repository<UserRole>,
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
    private readonly config: ConfigService,
  ) {}

  async create(dto: CreateUserDto, requestingUser: User): Promise<User> {
    // Branch admins can only create users in their own branch
    if (!requestingUser.is_super_admin) {
      if (dto.branch_id && dto.branch_id !== requestingUser.branch_id) {
        throw new ForbiddenException('Cannot create user for another branch');
      }
      dto.branch_id = requestingUser.branch_id;
    }

    const exists = await this.userRepo.findOne({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Email already in use');

    const rounds = parseInt(this.config.get('BCRYPT_ROUNDS', '12'), 10);
    const password_hash = await bcrypt.hash(dto.password, rounds);

    const user = this.userRepo.create({ ...dto, password_hash });
    return this.userRepo.save(user);
  }

  async findAll(requestingUser: User): Promise<User[]> {
    const qb = this.userRepo
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.branch', 'branch')
      .leftJoinAndSelect('user.department', 'department')
      .select([
        'user.id', 'user.name', 'user.email',
        'user.branch_id', 'user.department_id',
        'user.is_super_admin', 'user.is_branch_admin', 'user.is_active',
        'user.created_at',
        'branch.id', 'branch.name',
        'department.id', 'department.name',
      ]);

    if (!requestingUser.is_super_admin) {
      qb.where('user.branch_id = :branchId', { branchId: requestingUser.branch_id });
    }

    return qb.getMany();
  }

  async findOne(id: string, requestingUser: User): Promise<User> {
    const user = await this.userRepo
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.branch', 'branch')
      .leftJoinAndSelect('user.department', 'department')
      .leftJoinAndSelect('user.userRoles', 'userRoles')
      .leftJoinAndSelect('userRoles.role', 'role')
      .select([
        'user.id', 'user.name', 'user.email',
        'user.branch_id', 'user.department_id',
        'user.is_super_admin', 'user.is_branch_admin', 'user.is_active',
        'user.created_at',
        'branch.id', 'branch.name',
        'department.id', 'department.name',
        'userRoles.id', 'role.id', 'role.name',
      ])
      .where('user.id = :id', { id })
      .getOne();

    if (!user) throw new NotFoundException('User not found');

    this.assertBranchAccess(requestingUser, user.branch_id);
    return user;
  }

  async update(id: string, dto: UpdateUserDto, requestingUser: User): Promise<User> {
    const user = await this.findOne(id, requestingUser);
    Object.assign(user, dto);
    return this.userRepo.save(user);
  }

  async remove(id: string, requestingUser: User): Promise<void> {
    const user = await this.findOne(id, requestingUser);
    await this.userRepo.remove(user);
  }

  async assignRole(userId: string, roleId: string, requestingUser: User): Promise<void> {
    const user = await this.findOne(userId, requestingUser);

    const role = await this.roleRepo.findOne({ where: { id: roleId } });
    if (!role) throw new NotFoundException('Role not found');

    const existing = await this.userRoleRepo.findOne({
      where: { user_id: userId, role_id: roleId },
    });
    if (existing) throw new ConflictException('Role already assigned');

    await this.userRoleRepo.save({ user_id: userId, role_id: roleId });
  }

  async removeRole(userId: string, roleId: string, requestingUser: User): Promise<void> {
    await this.findOne(userId, requestingUser);
    const userRole = await this.userRoleRepo.findOne({
      where: { user_id: userId, role_id: roleId },
    });
    if (!userRole) throw new NotFoundException('Role assignment not found');
    await this.userRoleRepo.remove(userRole);
  }

  private assertBranchAccess(requestingUser: User, resourceBranchId: string) {
    if (!requestingUser.is_super_admin && requestingUser.branch_id !== resourceBranchId) {
      throw new ForbiddenException('Access denied to this resource');
    }
  }
}
