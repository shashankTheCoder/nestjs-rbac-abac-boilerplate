import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { Department } from './department.entity';
import { User } from './user.entity';
import { Lead } from './lead.entity';
import { Pipeline } from './pipeline.entity';

@Entity('branches')
export class Branch {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 200, unique: true })
  name: string;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @CreateDateColumn()
  created_at: Date;

  @OneToMany(() => Department, (dept) => dept.branch)
  departments: Department[];

  @OneToMany(() => User, (user) => user.branch)
  users: User[];

  @OneToMany(() => Lead, (lead) => lead.branch)
  leads: Lead[];

  @OneToMany(() => Pipeline, (pipeline) => pipeline.branch)
  pipelines: Pipeline[];
}
