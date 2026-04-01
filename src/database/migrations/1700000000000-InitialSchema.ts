import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1700000000000 implements MigrationInterface {
  name = 'InitialSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // UUID extension
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    // branches
    await queryRunner.query(`
      CREATE TABLE "branches" (
        "id"         UUID NOT NULL DEFAULT uuid_generate_v4(),
        "name"       VARCHAR(200) NOT NULL,
        "is_active"  BOOLEAN NOT NULL DEFAULT true,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_branches" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_branches_name" UNIQUE ("name")
      )
    `);

    // departments
    await queryRunner.query(`
      CREATE TABLE "departments" (
        "id"         UUID NOT NULL DEFAULT uuid_generate_v4(),
        "name"       VARCHAR(200) NOT NULL,
        "branch_id"  UUID NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_departments" PRIMARY KEY ("id"),
        CONSTRAINT "FK_departments_branch" FOREIGN KEY ("branch_id")
          REFERENCES "branches"("id") ON DELETE CASCADE
      )
    `);

    // users
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id"                UUID NOT NULL DEFAULT uuid_generate_v4(),
        "name"              VARCHAR(200) NOT NULL,
        "email"             VARCHAR(300) NOT NULL,
        "password_hash"     VARCHAR NOT NULL,
        "branch_id"         UUID,
        "department_id"     UUID,
        "is_super_admin"    BOOLEAN NOT NULL DEFAULT false,
        "is_branch_admin"   BOOLEAN NOT NULL DEFAULT false,
        "is_active"         BOOLEAN NOT NULL DEFAULT true,
        "refresh_token_hash" VARCHAR,
        "created_at"        TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "FK_users_branch" FOREIGN KEY ("branch_id")
          REFERENCES "branches"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_users_department" FOREIGN KEY ("department_id")
          REFERENCES "departments"("id") ON DELETE SET NULL
      )
    `);

    // roles
    await queryRunner.query(`
      CREATE TABLE "roles" (
        "id"            UUID NOT NULL DEFAULT uuid_generate_v4(),
        "name"          VARCHAR(200) NOT NULL,
        "department_id" UUID,
        "created_at"    TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_roles" PRIMARY KEY ("id"),
        CONSTRAINT "FK_roles_department" FOREIGN KEY ("department_id")
          REFERENCES "departments"("id") ON DELETE SET NULL
      )
    `);

    // permissions
    await queryRunner.query(`
      CREATE TABLE "permissions" (
        "id"          UUID NOT NULL DEFAULT uuid_generate_v4(),
        "key"         VARCHAR(200) NOT NULL,
        "description" VARCHAR(500),
        "created_at"  TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_permissions" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_permissions_key" UNIQUE ("key")
      )
    `);

    // user_roles
    await queryRunner.query(`
      CREATE TABLE "user_roles" (
        "id"          UUID NOT NULL DEFAULT uuid_generate_v4(),
        "user_id"     UUID NOT NULL,
        "role_id"     UUID NOT NULL,
        "assigned_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_user_roles" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_user_roles" UNIQUE ("user_id", "role_id"),
        CONSTRAINT "FK_user_roles_user" FOREIGN KEY ("user_id")
          REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_user_roles_role" FOREIGN KEY ("role_id")
          REFERENCES "roles"("id") ON DELETE CASCADE
      )
    `);

    // role_permissions
    await queryRunner.query(`
      CREATE TABLE "role_permissions" (
        "id"            UUID NOT NULL DEFAULT uuid_generate_v4(),
        "role_id"       UUID NOT NULL,
        "permission_id" UUID NOT NULL,
        "assigned_at"   TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_role_permissions" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_role_permissions" UNIQUE ("role_id", "permission_id"),
        CONSTRAINT "FK_role_permissions_role" FOREIGN KEY ("role_id")
          REFERENCES "roles"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_role_permissions_permission" FOREIGN KEY ("permission_id")
          REFERENCES "permissions"("id") ON DELETE CASCADE
      )
    `);

    // leads
    await queryRunner.query(`
      CREATE TYPE "lead_status_enum" AS ENUM('new','contacted','qualified','lost','won')
    `);
    await queryRunner.query(`
      CREATE TABLE "leads" (
        "id"            UUID NOT NULL DEFAULT uuid_generate_v4(),
        "name"          VARCHAR(300) NOT NULL,
        "email"         VARCHAR(300),
        "phone"         VARCHAR(50),
        "branch_id"     UUID NOT NULL,
        "department_id" UUID,
        "assigned_to"   UUID,
        "status"        "lead_status_enum" NOT NULL DEFAULT 'new',
        "notes"         TEXT,
        "created_at"    TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at"    TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_leads" PRIMARY KEY ("id"),
        CONSTRAINT "FK_leads_branch" FOREIGN KEY ("branch_id")
          REFERENCES "branches"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_leads_department" FOREIGN KEY ("department_id")
          REFERENCES "departments"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_leads_assigned_to" FOREIGN KEY ("assigned_to")
          REFERENCES "users"("id") ON DELETE SET NULL
      )
    `);

    // pipelines
    await queryRunner.query(`
      CREATE TABLE "pipelines" (
        "id"         UUID NOT NULL DEFAULT uuid_generate_v4(),
        "name"       VARCHAR(200) NOT NULL,
        "branch_id"  UUID NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_pipelines" PRIMARY KEY ("id"),
        CONSTRAINT "FK_pipelines_branch" FOREIGN KEY ("branch_id")
          REFERENCES "branches"("id") ON DELETE CASCADE
      )
    `);

    // pipeline_stages
    await queryRunner.query(`
      CREATE TABLE "pipeline_stages" (
        "id"          UUID NOT NULL DEFAULT uuid_generate_v4(),
        "pipeline_id" UUID NOT NULL,
        "name"        VARCHAR(200) NOT NULL,
        "order"       INT NOT NULL DEFAULT 0,
        "created_at"  TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_pipeline_stages" PRIMARY KEY ("id"),
        CONSTRAINT "FK_pipeline_stages_pipeline" FOREIGN KEY ("pipeline_id")
          REFERENCES "pipelines"("id") ON DELETE CASCADE
      )
    `);

    // lead_pipelines
    await queryRunner.query(`
      CREATE TABLE "lead_pipelines" (
        "id"         UUID NOT NULL DEFAULT uuid_generate_v4(),
        "lead_id"    UUID NOT NULL,
        "stage_id"   UUID NOT NULL,
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_lead_pipelines" PRIMARY KEY ("id"),
        CONSTRAINT "FK_lead_pipelines_lead" FOREIGN KEY ("lead_id")
          REFERENCES "leads"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_lead_pipelines_stage" FOREIGN KEY ("stage_id")
          REFERENCES "pipeline_stages"("id") ON DELETE CASCADE
      )
    `);

    // Indexes for performance
    await queryRunner.query(`CREATE INDEX "IDX_users_branch_id" ON "users" ("branch_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_users_department_id" ON "users" ("department_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_leads_branch_id" ON "leads" ("branch_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_leads_assigned_to" ON "leads" ("assigned_to")`);
    await queryRunner.query(`CREATE INDEX "IDX_leads_department_id" ON "leads" ("department_id")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "lead_pipelines"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "pipeline_stages"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "pipelines"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "leads"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "lead_status_enum"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "role_permissions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "user_roles"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "permissions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "roles"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "departments"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "branches"`);
  }
}
