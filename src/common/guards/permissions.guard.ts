import {
  Injectable, CanActivate, ExecutionContext, ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { User } from '../../database/entities/user.entity';

/**
 * STEP 5b in authorization pipeline — RBAC (permissions).
 *
 * - Super admin / branch admin bypass permission checks.
 * - Uses the flat permissions[] array hydrated by JwtStrategy.validate().
 * - Requires ALL listed permissions (AND logic).
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions || requiredPermissions.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const user: User & { permissions?: string[] } = request.user;

    if (!user) return false;
    if (user.is_super_admin || user.is_branch_admin) return true;

    const userPermissions = user.permissions ?? [];
    const hasAll = requiredPermissions.every((p) => userPermissions.includes(p));

    if (!hasAll) {
      throw new ForbiddenException('Missing required permissions');
    }

    return true;
  }
}
