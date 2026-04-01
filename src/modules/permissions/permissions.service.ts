import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Permission } from '../../database/entities/permission.entity';
import { CreatePermissionDto } from './dto/create-permission.dto';

@Injectable()
export class PermissionsService {
  constructor(
    @InjectRepository(Permission) private readonly permRepo: Repository<Permission>,
  ) {}

  async create(dto: CreatePermissionDto): Promise<Permission> {
    const exists = await this.permRepo.findOne({ where: { key: dto.key } });
    if (exists) throw new ConflictException('Permission key already exists');
    return this.permRepo.save(this.permRepo.create(dto));
  }

  findAll(): Promise<Permission[]> {
    return this.permRepo.find();
  }

  async findOne(id: string): Promise<Permission> {
    const perm = await this.permRepo.findOne({ where: { id } });
    if (!perm) throw new NotFoundException('Permission not found');
    return perm;
  }

  async update(id: string, dto: Partial<CreatePermissionDto>): Promise<Permission> {
    const perm = await this.findOne(id);
    Object.assign(perm, dto);
    return this.permRepo.save(perm);
  }

  async remove(id: string): Promise<void> {
    const perm = await this.findOne(id);
    await this.permRepo.remove(perm);
  }
}
