import { SetMetadata } from '@nestjs/common';

export const BRANCH_SCOPED_KEY = 'branch_scoped';

/**
 * Marks a route as requiring strict branch isolation.
 * The BranchGuard will enforce that the resource branch_id
 * matches the authenticated user's branch_id.
 */
export const BranchScoped = () => SetMetadata(BRANCH_SCOPED_KEY, true);
