import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Branch } from '../entities/branch.entity';
import { Department } from '../entities/department.entity';
import { User } from '../entities/user.entity';
import { Role } from '../entities/role.entity';
import { Permission } from '../entities/permission.entity';
import { UserRole } from '../entities/user-role.entity';
import { RolePermission } from '../entities/role-permission.entity';
import { Pipeline } from '../entities/pipeline.entity';
import { PipelineStage } from '../entities/pipeline-stage.entity';

export interface SeedIds {
  branchId: string;
  salesDeptId: string;
  supportDeptId: string;
  superAdminId: string;
  branchAdminId: string;
  agentId: string;
  agentRoleId: string;
  pipelineId: string;
}

const PERMISSIONS = [
  // User management
  { key: 'user:create', description: 'Create users' },
  { key: 'user:read', description: 'View users' },
  { key: 'user:update', description: 'Update users' },
  { key: 'user:delete', description: 'Delete users' },
  { key: 'user:manage-roles', description: 'Assign/remove roles from users' },
  // Lead management
  { key: 'lead:create', description: 'Create leads' },
  { key: 'lead:read', description: 'View leads' },
  { key: 'lead:update', description: 'Update leads' },
  { key: 'lead:delete', description: 'Delete leads' },
  // Role management
  { key: 'role:create', description: 'Create roles' },
  { key: 'role:read', description: 'View roles' },
  { key: 'role:update', description: 'Update roles' },
  { key: 'role:delete', description: 'Delete roles' },
  { key: 'role:manage-permissions', description: 'Assign/remove permissions from roles' },
  // Permission management
  { key: 'permission:create', description: 'Create permissions' },
  { key: 'permission:read', description: 'View permissions' },
  { key: 'permission:update', description: 'Update permissions' },
  { key: 'permission:delete', description: 'Delete permissions' },
  // Pipeline management
  { key: 'pipeline:create', description: 'Create pipelines' },
  { key: 'pipeline:read', description: 'View pipelines' },
  { key: 'pipeline:update', description: 'Update pipeline stages' },
  { key: 'pipeline:delete', description: 'Delete pipelines' },
];

export async function seedPostgres(dataSource: DataSource): Promise<SeedIds> {
  const branchRepo = dataSource.getRepository(Branch);
  const deptRepo = dataSource.getRepository(Department);
  const userRepo = dataSource.getRepository(User);
  const roleRepo = dataSource.getRepository(Role);
  const permRepo = dataSource.getRepository(Permission);
  const userRoleRepo = dataSource.getRepository(UserRole);
  const rpRepo = dataSource.getRepository(RolePermission);
  const pipelineRepo = dataSource.getRepository(Pipeline);
  const stageRepo = dataSource.getRepository(PipelineStage);

  console.log('  → Creating branch...');
  let branch = await branchRepo.findOne({ where: { name: 'Main HQ' } });
  if (!branch) {
    branch = await branchRepo.save(branchRepo.create({ name: 'Main HQ' }));
  }

  console.log('  → Creating departments...');
  let salesDept = await deptRepo.findOne({ where: { name: 'Sales', branch_id: branch.id } });
  if (!salesDept) {
    salesDept = await deptRepo.save(deptRepo.create({ name: 'Sales', branch_id: branch.id }));
  }

  let supportDept = await deptRepo.findOne({ where: { name: 'Support', branch_id: branch.id } });
  if (!supportDept) {
    supportDept = await deptRepo.save(deptRepo.create({ name: 'Support', branch_id: branch.id }));
  }

  console.log('  → Creating permissions...');
  const permMap: Record<string, Permission> = {};
  for (const p of PERMISSIONS) {
    let perm = await permRepo.findOne({ where: { key: p.key } });
    if (!perm) {
      perm = await permRepo.save(permRepo.create(p));
    }
    permMap[p.key] = perm;
  }

  console.log('  → Creating roles...');
  let agentRole = await roleRepo.findOne({ where: { name: 'Sales Agent', department_id: salesDept.id } });
  if (!agentRole) {
    agentRole = await roleRepo.save(roleRepo.create({ name: 'Sales Agent', department_id: salesDept.id }));
  }

  let managerRole = await roleRepo.findOne({ where: { name: 'Sales Manager', department_id: salesDept.id } });
  if (!managerRole) {
    managerRole = await roleRepo.save(roleRepo.create({ name: 'Sales Manager', department_id: salesDept.id }));
  }

  // Agent permissions: read leads, update own leads, create leads
  const agentPermKeys = ['lead:create', 'lead:read', 'lead:update', 'pipeline:read'];
  for (const key of agentPermKeys) {
    const exists = await rpRepo.findOne({ where: { role_id: agentRole.id, permission_id: permMap[key].id } });
    if (!exists) {
      await rpRepo.save(rpRepo.create({ role_id: agentRole.id, permission_id: permMap[key].id }));
    }
  }

  // Manager permissions: full lead + user management
  const managerPermKeys = [
    'lead:create', 'lead:read', 'lead:update', 'lead:delete',
    'user:read', 'user:create', 'user:update', 'user:manage-roles',
    'pipeline:create', 'pipeline:read', 'pipeline:update',
    'role:read', 'permission:read',
  ];
  for (const key of managerPermKeys) {
    const exists = await rpRepo.findOne({ where: { role_id: managerRole.id, permission_id: permMap[key].id } });
    if (!exists) {
      await rpRepo.save(rpRepo.create({ role_id: managerRole.id, permission_id: permMap[key].id }));
    }
  }

  console.log('  → Creating users...');
  const hashPassword = (pwd: string) => bcrypt.hash(pwd, 12);

  // Super Admin (global)
  let superAdmin = await userRepo.findOne({ where: { email: 'superadmin@example.com' } });
  if (!superAdmin) {
    superAdmin = await userRepo.save(userRepo.create({
      name: 'Super Admin',
      email: 'superadmin@example.com',
      password_hash: await hashPassword('SuperSecret123!'),
      is_super_admin: true,
      is_active: true,
    }));
  }

  // Branch Admin
  let branchAdmin = await userRepo.findOne({ where: { email: 'branchadmin@example.com' } });
  if (!branchAdmin) {
    branchAdmin = await userRepo.save(userRepo.create({
      name: 'Branch Admin',
      email: 'branchadmin@example.com',
      password_hash: await hashPassword('BranchAdmin123!'),
      branch_id: branch.id,
      department_id: salesDept.id,
      is_branch_admin: true,
      is_active: true,
    }));
  }

  // Sales Agent
  let agent = await userRepo.findOne({ where: { email: 'agent@example.com' } });
  if (!agent) {
    agent = await userRepo.save(userRepo.create({
      name: 'Sales Agent One',
      email: 'agent@example.com',
      password_hash: await hashPassword('Agent1234!'),
      branch_id: branch.id,
      department_id: salesDept.id,
      is_active: true,
    }));
  }

  // Assign Agent role
  const agentUserRole = await userRoleRepo.findOne({ where: { user_id: agent.id, role_id: agentRole.id } });
  if (!agentUserRole) {
    await userRoleRepo.save(userRoleRepo.create({ user_id: agent.id, role_id: agentRole.id }));
  }

  console.log('  → Creating pipeline...');
  let pipeline = await pipelineRepo.findOne({ where: { name: 'Main Sales Pipeline', branch_id: branch.id } });
  if (!pipeline) {
    pipeline = await pipelineRepo.save(pipelineRepo.create({ name: 'Main Sales Pipeline', branch_id: branch.id }));
    const stages = ['New Lead', 'Contacted', 'Demo Scheduled', 'Proposal Sent', 'Closed Won', 'Closed Lost'];
    for (let i = 0; i < stages.length; i++) {
      await stageRepo.save(stageRepo.create({ name: stages[i], order: i, pipeline_id: pipeline.id }));
    }
  }

  console.log('  ✅ PostgreSQL entities created');

  return {
    branchId: branch.id,
    salesDeptId: salesDept.id,
    supportDeptId: supportDept.id,
    superAdminId: superAdmin.id,
    branchAdminId: branchAdmin.id,
    agentId: agent.id,
    agentRoleId: agentRole.id,
    pipelineId: pipeline.id,
  };
}
