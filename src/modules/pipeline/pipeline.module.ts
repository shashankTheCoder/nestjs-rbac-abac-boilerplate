import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PipelineController } from './pipeline.controller';
import { PipelineService } from './pipeline.service';
import { Pipeline } from '../../database/entities/pipeline.entity';
import { PipelineStage } from '../../database/entities/pipeline-stage.entity';
import { LeadPipeline } from '../../database/entities/lead-pipeline.entity';
import { Lead } from '../../database/entities/lead.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Pipeline, PipelineStage, LeadPipeline, Lead])],
  controllers: [PipelineController],
  providers: [PipelineService],
  exports: [PipelineService],
})
export class PipelineModule {}
