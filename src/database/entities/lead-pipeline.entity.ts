import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne,
  JoinColumn, UpdateDateColumn,
} from 'typeorm';
import { Lead } from './lead.entity';
import { PipelineStage } from './pipeline-stage.entity';

@Entity('lead_pipelines')
export class LeadPipeline {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  lead_id: string;

  @Column({ type: 'uuid' })
  stage_id: string;

  @ManyToOne(() => Lead, (lead) => lead.pipelineHistory, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lead_id' })
  lead: Lead;

  @ManyToOne(() => PipelineStage, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'stage_id' })
  stage: PipelineStage;

  @UpdateDateColumn()
  updated_at: Date;
}
