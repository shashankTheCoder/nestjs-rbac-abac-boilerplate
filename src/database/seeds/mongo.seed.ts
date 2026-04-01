import mongoose from 'mongoose';
import { PolicySchema } from '../schemas/policy.schema';
import { SeedIds } from './postgres.seed';

export async function seedMongo(ids: SeedIds): Promise<void> {
  const PolicyModel = mongoose.model('Policy', PolicySchema);

  // Clear existing seed policies
  await PolicyModel.deleteMany({ name: { $regex: /^SEED:/ } });

  const policies = [
    // ── Allow ─────────────────────────────────────────────────────────────────

    /**
     * Sales agents can read leads assigned to them.
     * Condition: lead.assigned_to must equal the requesting user's ID.
     */
    {
      name: 'SEED: Agents read own assigned leads',
      resource: 'lead',
      action: 'read',
      effect: 'allow',
      conditions: { assigned_to: '{{user.id}}' },
      branchScoped: true,
      departmentScoped: false,
      priority: 10,
      isActive: true,
    },

    /**
     * Sales agents can read leads in their department.
     * Condition: lead.department_id must equal user.department_id.
     */
    {
      name: 'SEED: Agents read department leads',
      resource: 'lead',
      action: 'read',
      effect: 'allow',
      conditions: { department_id: '{{user.department_id}}' },
      branchScoped: true,
      departmentScoped: true,
      priority: 5,
      isActive: true,
    },

    /**
     * Agents can update leads assigned to them only.
     */
    {
      name: 'SEED: Agents update own leads',
      resource: 'lead',
      action: 'update',
      effect: 'allow',
      conditions: { assigned_to: '{{user.id}}' },
      branchScoped: true,
      departmentScoped: false,
      priority: 10,
      isActive: true,
    },

    /**
     * Agents can create leads (will be auto-assigned to their branch/dept).
     * No condition filter — any agent with lead:create permission can create.
     */
    {
      name: 'SEED: Agents create leads in own branch',
      resource: 'lead',
      action: 'create',
      effect: 'allow',
      conditions: {},
      branchScoped: true,
      departmentScoped: false,
      priority: 5,
      isActive: true,
    },

    // ── Deny ──────────────────────────────────────────────────────────────────

    /**
     * Deny reading leads with "won" status for regular agents (managers can override
     * because is_branch_admin bypasses ABAC entirely).
     * This demonstrates deny policies with operator syntax.
     */
    {
      name: 'SEED: Deny agents reading closed-lost leads',
      resource: 'lead',
      action: 'read',
      effect: 'deny',
      conditions: { status: { $in: ['lost'] } },
      branchScoped: true,
      departmentScoped: true,
      priority: 20, // Higher priority than allow rules
      isActive: false, // Off by default — enable to demonstrate deny override
    },
  ];

  await PolicyModel.insertMany(policies);
  console.log(`  ✅ Seeded ${policies.length} ABAC policies into MongoDB`);
}
