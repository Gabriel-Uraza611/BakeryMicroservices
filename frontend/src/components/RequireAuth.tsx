import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { homeForRole } from '@/lib/auth';
import { useAuthStore } from '@/store/auth-store';

interface RequireAuthProps {
  allowedRoles: string[];
  children: ReactNode;
}

export function RequireAuth({ allowedRoles, children }: RequireAuthProps) {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.roleName)) {
    return <Navigate to={homeForRole(user.roleName)} replace />;
  }

  return <>{children}</>;
}
