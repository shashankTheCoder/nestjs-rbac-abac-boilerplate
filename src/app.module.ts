import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MongooseModule } from '@nestjs/mongoose';
import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';

import { appConfig, databaseConfig, jwtConfig } from './config';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { BranchesModule } from './modules/branches/branches.module';
import { DepartmentsModule } from './modules/departments/departments.module';
import { RolesModule } from './modules/roles/roles.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { LeadsModule } from './modules/leads/leads.module';
import { PipelineModule } from './modules/pipeline/pipeline.module';
import { AbacModule } from './modules/abac/abac.module';

// TypeORM Entities
import { Branch } from './database/entities/branch.entity';
import { Department } from './database/entities/department.entity';
import { User } from './database/entities/user.entity';
import { Role } from './database/entities/role.entity';
import { Permission } from './database/entities/permission.entity';
import { UserRole } from './database/entities/user-role.entity';
import { RolePermission } from './database/entities/role-permission.entity';
import { Lead } from './database/entities/lead.entity';
import { Pipeline } from './database/entities/pipeline.entity';
import { PipelineStage } from './database/entities/pipeline-stage.entity';
import { LeadPipeline } from './database/entities/lead-pipeline.entity';

@Module({
  imports: [
    // Config
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, jwtConfig],
      envFilePath: '.env',
    }),

    // Winston Logger
    WinstonModule.forRoot({
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.colorize(),
            winston.format.printf(({ timestamp, level, message, context }) => {
              return `[${timestamp}] [${level}] ${context ? `[${context}]` : ''} ${message}`;
            }),
          ),
        }),
        new winston.transports.File({
          filename: 'logs/error.log',
          level: 'error',
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.json(),
          ),
        }),
        new winston.transports.File({
          filename: 'logs/combined.log',
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.json(),
          ),
        }),
      ],
    }),

    // PostgreSQL
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('database.postgres.host'),
        port: config.get<number>('database.postgres.port'),
        username: config.get('database.postgres.username'),
        password: config.get('database.postgres.password'),
        database: config.get('database.postgres.database'),
        entities: [
          Branch, Department, User, Role, Permission,
          UserRole, RolePermission, Lead, Pipeline,
          PipelineStage, LeadPipeline,
        ],
        migrations: ['dist/database/migrations/*.js'],
        synchronize: false, // Always use migrations in production
        logging: config.get('app.nodeEnv') === 'development',
      }),
    }),

    // MongoDB
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('database.mongodb.uri'),
      }),
    }),

    // Feature Modules
    AuthModule,
    UsersModule,
    BranchesModule,
    DepartmentsModule,
    RolesModule,
    PermissionsModule,
    LeadsModule,
    PipelineModule,
    AbacModule,
  ],
})
export class AppModule {}
