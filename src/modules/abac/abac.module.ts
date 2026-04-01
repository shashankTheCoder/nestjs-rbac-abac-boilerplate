import { Module, Global } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Policy, PolicySchema } from '../../database/schemas/policy.schema';
import { AbacEngineService } from './abac-engine.service';
import { AbacController } from './abac.controller';

/**
 * Global module so AbacEngineService is injectable anywhere
 * without repeated imports.
 */
@Global()
@Module({
  imports: [
    MongooseModule.forFeature([{ name: Policy.name, schema: PolicySchema }]),
  ],
  controllers: [AbacController],
  providers: [AbacEngineService],
  exports: [AbacEngineService],
})
export class AbacModule {}
