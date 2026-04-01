import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, HydratedDocument } from 'mongoose';

export type PolicyDocument = HydratedDocument<Policy>;

export type PolicyEffect = 'allow' | 'deny';

/**
 * A Policy document encodes an ABAC rule.
 *
 * Example:
 * {
 *   name: "Agents can only read their own leads",
 *   resource: "lead",
 *   action: "read",
 *   effect: "allow",
 *   conditions: { assigned_to: "{{user.id}}" },
 *   branchScoped: true,
 *   departmentScoped: false,
 *   priority: 10
 * }
 *
 * The conditions object supports template variables:
 *   {{user.id}}, {{user.branch_id}}, {{user.department_id}},
 *   {{resource.branch_id}}, {{resource.department_id}}, etc.
 *
 * Operators supported via condition object syntax:
 *   Simple equality: { field: value }
 *   Extended (future): { field: { $eq, $ne, $in, $gt, $lt } }
 */
@Schema({ collection: 'policies', timestamps: true })
export class Policy extends Document {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, index: true })
  resource: string;

  @Prop({ required: true, index: true })
  action: string;

  @Prop({ type: Object, default: {} })
  conditions: Record<string, any>;

  @Prop({ enum: ['allow', 'deny'], default: 'allow' })
  effect: PolicyEffect;

  @Prop({ default: true })
  branchScoped: boolean;

  @Prop({ default: false })
  departmentScoped: boolean;

  /**
   * Higher priority wins when multiple policies conflict.
   * deny with higher priority overrides allow.
   */
  @Prop({ default: 0 })
  priority: number;

  @Prop({ default: true })
  isActive: boolean;
}

export const PolicySchema = SchemaFactory.createForClass(Policy);

// Compound index for fast lookups
PolicySchema.index({ resource: 1, action: 1, isActive: 1 });
