import {
  Injectable, CanActivate, ExecutionContext, ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { BRANCH_SCOPED_KEY } from '../decorators/branch-scoped.decorator';
import { User } from '../../database/entities/user.entity';

/**
 * STEP 3 in authorization pipeline.
 *
 * Enforces branch isolation.
 * - Super admins bypass entirely.
 * - Regular users must match branch_id from the route param / query / body.
 *
 * The guard looks for branch_id in (in order):
 *   req.params.branchId | req.params.branch_id
 *   req.body.branch_id
 *   req.query.branch_id
 *
 * If @BranchScoped() is not applied, the guard still validates that
 * any branch_id on the request matches the user's branch (if user is not super admin).
 */
@Injectable()
export class BranchGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user: User = request.user;

    if (!user) return false;

    // Super admin passes all branch checks
    if (user.is_super_admin) return true;

    const isBranchScoped = this.reflector.getAllAndOverride<boolean>(
      BRANCH_SCOPED_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Extract branch_id from route / body / query
    const requestedBranchId =
      request.params?.branchId ||
      request.params?.branch_id ||
      request.body?.branch_id ||
      request.query?.branch_id;

    if (!requestedBranchId) {
      // No branch specified in request — allow (resource-level checks done in service)
      return true;
    }

    if (user.branch_id !== requestedBranchId) {
      throw new ForbiddenException('Access to this branch is not allowed');
    }

    return true;
  }
}
