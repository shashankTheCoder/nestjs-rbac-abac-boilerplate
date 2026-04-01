export interface JwtPayload {
  sub: string;           // user.id
  email: string;
  branch_id: string | null;
  department_id: string | null;
  is_super_admin: boolean;
  is_branch_admin: boolean;
}

export interface JwtRefreshPayload {
  sub: string;
}
