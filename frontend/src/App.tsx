import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { RequireAuth } from '@/components/RequireAuth';
import { homeForRole, ROLE_ADMIN, ROLE_CASHIER } from '@/lib/auth';
import { AdminPage } from '@/pages/AdminPage';
import { AdminSectionPage } from '@/pages/AdminSectionPage';
import { CashierPage } from '@/pages/CashierPage';
import { LoginPage } from '@/pages/LoginPage';
import { InventoryPage } from '@/pages/InventoryPage';
import { UsersPage } from '@/pages/UsersPage';
import { useAuthStore } from '@/store/auth-store';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function LoginRoute() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);

  if (token && user) {
    const target = homeForRole(user.roleName);

    if (target !== '/login') {
      return <Navigate to={target} replace />;
    }
  }

  return <LoginPage />;
}

function RootRedirect() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);

  if (token && user) {
    return <Navigate to={homeForRole(user.roleName)} replace />;
  }

  return <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginRoute />} />
          <Route
            path="/caja"
            element={
              <RequireAuth allowedRoles={[ROLE_CASHIER]}>
                <CashierPage />
              </RequireAuth>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAuth allowedRoles={[ROLE_ADMIN]}>
                <AdminPage />
              </RequireAuth>
            }
          >
            <Route index element={<Navigate to="inventario" replace />} />
            <Route path="caja" element={<CashierPage embedded />} />
            <Route path="inventario" element={<InventoryPage />} />
            <Route path="estadisticas" element={<AdminSectionPage />} />
            <Route path="usuarios" element={<UsersPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" richColors closeButton />
    </QueryClientProvider>
  );
}
