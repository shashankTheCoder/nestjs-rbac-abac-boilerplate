import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/**
 * Restrict route to users with at least one of these role names.
 * Usage: @Roles('sales-manager', 'team-lead')
 */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
