import { SetMetadata } from '@nestjs/common';

export const POLICIES_KEY = 'policies';

export interface PolicyDescriptor {
  resource: string;
  action: string;
}

/**
 * Mark a route for ABAC policy evaluation.
 * Usage: @CheckPolicies({ resource: 'lead', action: 'read' })
 */
export const CheckPolicies = (...policies: PolicyDescriptor[]) =>
  SetMetadata(POLICIES_KEY, policies);
