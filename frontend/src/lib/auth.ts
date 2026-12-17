export const ROLE_ADMIN = 'ADMIN';
export const ROLE_CASHIER = 'CASHIER';

export function homeForRole(roleName: string | undefined): string {
  if (roleName === ROLE_ADMIN) {
    return '/admin';
  }

  if (roleName === ROLE_CASHIER) {
    return '/caja';
  }

  return '/login';
}
