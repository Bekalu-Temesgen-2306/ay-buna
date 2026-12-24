export type UserRole = 'owner' | 'manager' | 'cashier' | 'barista';

export type Permission =
  | 'overview'
  | 'orders'
  | 'payments'
  | 'refunds'
  | 'menu'
  | 'inventory'
  | 'reports'
  | 'staff'
  | 'settings';

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  owner: ['overview', 'orders', 'payments', 'refunds', 'menu', 'inventory', 'reports', 'staff', 'settings'],
  manager: ['overview', 'orders', 'payments', 'refunds', 'menu', 'inventory', 'reports'],
  cashier: ['orders', 'payments', 'refunds'],
  barista: ['orders'],
};

export function hasPermission(role: UserRole | undefined, perm: Permission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.includes(perm) ?? false;
}

export function defaultAdminHome(role: UserRole): string {
  return hasPermission(role, 'overview') ? '/admin' : '/admin/orders';
}
