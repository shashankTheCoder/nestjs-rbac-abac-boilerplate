import {
  Injectable, CanActivate, ExecutionContext, ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { POLICIES_KEY, PolicyDescriptor } from '../decorators/check-policies.decorator';
import { User } from '../../database/entities/user.entity';
import { AbacEngineService } from '../../modules/abac/abac-engine.service';

/**
 * STEP 6 in authorization pipeline — ABAC (attribute-based policies).
 *
 * - Super admin / branch admin bypass ABAC.
 * - For each @CheckPolicies descriptor, the ABAC engine fetches
 *   matching MongoDB policies, resolves template variables, and
 *   evaluates conditions against the user context.
 *
 * Resource data for condition evaluation is pulled from:
 *   request.abacResource  (set by service layer before guard runs)
 *   or request.body / request.params as fallback
 */
@Injectable()
export class PoliciesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly abacEngine: AbacEngineService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const policies = this.reflector.getAllAndOverride<PolicyDescriptor[]>(
      POLICIES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!policies || policies.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const user: User = request.user;

    if (!user) return false;
    if (user.is_super_admin || user.is_branch_admin) return true;

    // Resource attributes for condition evaluation
    const resourceData = request.abacResource ?? {
      ...request.body,
      ...request.params,
      ...request.query,
    };

    for (const descriptor of policies) {
      const allowed = await this.abacEngine.evaluate({
        user,
        resource: descriptor.resource,
        action: descriptor.action,
        resourceData,
      });

      if (!allowed) {
        throw new ForbiddenException(
          `ABAC policy denied: ${descriptor.action} on ${descriptor.resource}`,
        );
      }
    }

    return true;
  }
}
