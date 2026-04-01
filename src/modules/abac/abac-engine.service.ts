import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Policy, PolicyDocument, PolicyEffect } from '../../database/schemas/policy.schema';
import { User } from '../../database/entities/user.entity';

export interface AbacEvaluationContext {
  user: User;
  resource: string;
  action: string;
  resourceData?: Record<string, any>;
}

export interface EvaluationResult {
  allowed: boolean;
  matchedPolicies: string[];
  denyPolicies: string[];
}

/**
 * ABAC Engine — evaluates MongoDB policies against a runtime context.
 *
 * Evaluation algorithm:
 * 1. Fetch all active policies matching (resource, action).
 * 2. Resolve template variables in conditions: {{user.id}}, {{user.branch_id}}, etc.
 * 3. Evaluate each condition field against resourceData.
 * 4. Collect allow/deny results — deny with higher priority wins.
 * 5. Default: DENY if no matching allow policy exists.
 */
@Injectable()
export class AbacEngineService {
  private readonly logger = new Logger(AbacEngineService.name);

  constructor(
    @InjectModel(Policy.name) private readonly policyModel: Model<PolicyDocument>,
  ) {}

  async evaluate(ctx: AbacEvaluationContext): Promise<boolean> {
    const result = await this.evaluateDetailed(ctx);
    return result.allowed;
  }

  async evaluateDetailed(ctx: AbacEvaluationContext): Promise<EvaluationResult> {
    const { user, resource, action, resourceData = {} } = ctx;

    // Fetch candidate policies
    const policies = await this.policyModel
      .find({
        resource,
        action,
        isActive: true,
      })
      .sort({ priority: -1 }) // Higher priority evaluated first
      .lean()
      .exec();

    if (!policies.length) {
      this.logger.debug(`No ABAC policies for ${action}:${resource} — default DENY`);
      return { allowed: false, matchedPolicies: [], denyPolicies: [] };
    }

    const allowedPolicies: string[] = [];
    const deniedPolicies: string[] = [];

    for (const policy of policies) {
      // Branch scope pre-check
      if (policy.branchScoped && user.branch_id) {
        const resourceBranchId = resourceData.branch_id ?? resourceData.branchId;
        if (resourceBranchId && resourceBranchId !== user.branch_id) {
          continue; // Policy doesn't apply cross-branch
        }
      }

      // Department scope pre-check
      if (policy.departmentScoped && user.department_id) {
        const resourceDeptId = resourceData.department_id ?? resourceData.departmentId;
        if (resourceDeptId && resourceDeptId !== user.department_id) {
          continue;
        }
      }

      const conditionsMet = this.evaluateConditions(
        policy.conditions,
        user,
        resourceData,
      );

      if (conditionsMet) {
        if (policy.effect === 'deny') {
          deniedPolicies.push(policy.name);
        } else {
          allowedPolicies.push(policy.name);
        }
      }
    }

    // DENY overrides ALLOW (explicit deny principle)
    if (deniedPolicies.length > 0) {
      this.logger.debug(
        `ABAC DENY for ${action}:${resource} — policies: ${deniedPolicies.join(', ')}`,
      );
      return { allowed: false, matchedPolicies: allowedPolicies, denyPolicies: deniedPolicies };
    }

    const allowed = allowedPolicies.length > 0;
    this.logger.debug(
      `ABAC ${allowed ? 'ALLOW' : 'DENY (no matching allow)'} for ${action}:${resource}`,
    );

    return { allowed, matchedPolicies: allowedPolicies, denyPolicies: [] };
  }

  /**
   * Evaluate all conditions in a policy against the runtime context.
   * Supports simple equality and operator objects.
   */
  private evaluateConditions(
    conditions: Record<string, any>,
    user: User,
    resourceData: Record<string, any>,
  ): boolean {
    if (!conditions || Object.keys(conditions).length === 0) {
      return true; // No conditions = unconditional policy
    }

    for (const [field, rawValue] of Object.entries(conditions)) {
      const resolvedValue = this.resolveTemplate(rawValue, user, resourceData);
      const resourceValue = this.getNestedValue(resourceData, field);

      if (!this.matchValue(resourceValue, resolvedValue)) {
        return false;
      }
    }

    return true;
  }

  /**
   * Resolve template variables like {{user.id}}, {{user.branch_id}},
   * {{resource.assigned_to}}, etc.
   */
  private resolveTemplate(
    value: any,
    user: User,
    resourceData: Record<string, any>,
  ): any {
    if (typeof value !== 'string') return value;

    return value.replace(/\{\{([^}]+)\}\}/g, (_, path: string) => {
      const parts = path.trim().split('.');
      const root = parts[0];
      const rest = parts.slice(1);

      let source: Record<string, any>;
      if (root === 'user') {
        source = user as any;
      } else if (root === 'resource') {
        source = resourceData;
      } else {
        return ''; // Unknown root — no match
      }

      return this.getNestedValue(source, rest.join('.')) ?? '';
    });
  }

  /**
   * Evaluate a condition value — supports equality and operator syntax.
   *
   * Equality:   { assigned_to: "{{user.id}}" }
   * Operators:  { status: { $in: ["new","contacted"] } }
   *             { created_at: { $gt: "2024-01-01" } }
   */
  private matchValue(resourceValue: any, conditionValue: any): boolean {
    if (typeof conditionValue === 'object' && conditionValue !== null) {
      // Operator-based matching
      return Object.entries(conditionValue).every(([op, opVal]) => {
        switch (op) {
          case '$eq': return resourceValue === opVal;
          case '$ne': return resourceValue !== opVal;
          case '$in': return Array.isArray(opVal) && opVal.includes(resourceValue);
          case '$nin': return Array.isArray(opVal) && !opVal.includes(resourceValue);
          case '$gt': return resourceValue > opVal;
          case '$gte': return resourceValue >= opVal;
          case '$lt': return resourceValue < opVal;
          case '$lte': return resourceValue <= opVal;
          case '$exists': return opVal ? resourceValue !== undefined : resourceValue === undefined;
          default:
            this.logger.warn(`Unknown ABAC operator: ${op}`);
            return false;
        }
      });
    }

    // Simple equality
    return String(resourceValue) === String(conditionValue);
  }

  private getNestedValue(obj: Record<string, any>, path: string): any {
    return path.split('.').reduce((acc, key) => acc?.[key], obj);
  }
}
