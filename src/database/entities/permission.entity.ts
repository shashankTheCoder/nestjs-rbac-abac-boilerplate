import {
  Entity, PrimaryGeneratedColumn, Column,
  OneToMany, CreateDateColumn,
} from 'typeorm';
import { RolePermission } from './role-permission.entity';

@Entity('permissions')
export class Permission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // e.g. "lead:create", "lead:read", "lead:update", "lead:delete"
  @Column({ type: 'varchar', length: 200, unique: true })
  key: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string;

  @OneToMany(() => RolePermission, (rp) => rp.permission)
  rolePermissions: RolePermission[];

  @CreateDateColumn()
  created_at: Date;
}
