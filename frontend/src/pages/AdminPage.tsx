import {
  ChartLine,
  Croissant,
  HandCoins,
  LogOut,
  Users,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth-store';

export interface AdminSection {
  to: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

export const adminSections: AdminSection[] = [
  {
    to: '/admin/caja',
    label: 'Caja',
    description: 'Pedidos abiertos, cobros y cierre de jornada.',
    icon: HandCoins,
  },
  {
    to: '/admin/inventario',
    label: 'Inventario',
    description: 'Catálogo de productos, tipos y precios.',
    icon: Warehouse,
  },
  {
    to: '/admin/estadisticas',
    label: 'Estadísticas',
    description: 'Ventas por jornada, productos más vendidos y horas pico.',
    icon: ChartLine,
  },
  {
    to: '/admin/usuarios',
    label: 'Usuarios',
    description: 'Cuentas del equipo, roles y estado de acceso.',
    icon: Users,
  },
];

function initials(name: string | undefined) {
  if (!name) {
    return 'AD';
  }

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function SidebarTooltip({ children }: { children: ReactNode }) {
  return (
    <span className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-x-1 -translate-y-1/2 whitespace-nowrap rounded-xl bg-espresso-950 px-3 py-1.5 text-xs font-semibold text-cream-50 opacity-0 shadow-xl transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
      {children}
    </span>
  );
}

export function AdminPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const currentSection =
    adminSections.find(
      (section) =>
        location.pathname === section.to || location.pathname.startsWith(`${section.to}/`),
    ) ?? adminSections[1];

  const handleLogout = () => {
    logout();
    toast('Sesión cerrada');
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen gap-3 bg-cream-50 p-3 text-espresso-900">
      <aside className="relative sticky top-3 z-30 flex h-[calc(100vh-1.5rem)] w-[76px] shrink-0 flex-col items-center rounded-[2rem] border border-white/10 bg-espresso-950 py-5 shadow-[12px_0_40px_-28px_rgba(31,20,13,0.8)] sm:w-[88px]">
        <div className="bg-grain pointer-events-none absolute inset-0 opacity-[0.08]" />

        <NavLink
          to="/admin"
          aria-label="Panel de administración"
          className="group relative flex items-center justify-center rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oven-400"
        >
          <span className="flex size-11 items-center justify-center rounded-2xl bg-oven-400 text-espresso-950 shadow-[0_14px_26px_-14px_rgba(226,147,82,0.9)] transition-transform duration-200 group-hover:scale-105">
            <Croissant className="size-5.5" strokeWidth={1.9} />
          </span>
          <SidebarTooltip>Panel de administración</SidebarTooltip>
        </NavLink>

        <nav className="relative mt-9 flex flex-1 flex-col items-center gap-2.5" aria-label="Secciones de administración">
          {adminSections.map((section) => {
            const Icon = section.icon;

            return (
              <NavLink
                key={section.to}
                to={section.to}
                aria-label={section.label}
                className={({ isActive }) =>
                  cn(
                    'group relative flex size-12 items-center justify-center rounded-2xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oven-400',
                    isActive
                      ? 'bg-oven-400 text-espresso-950 shadow-[0_14px_26px_-14px_rgba(226,147,82,0.85)]'
                      : 'text-cream-200/55 hover:bg-white/8 hover:text-cream-50',
                  )
                }
              >
                <Icon className="size-5.5" strokeWidth={1.8} />
                <SidebarTooltip>{section.label}</SidebarTooltip>
              </NavLink>
            );
          })}
        </nav>

        <div className="relative flex flex-col items-center gap-3">
          <div
            className="flex size-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-[0.7rem] font-bold tracking-wide text-cream-100"
            title={user?.name}
          >
            {initials(user?.name)}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Cerrar sesión"
            className="group relative flex size-11 items-center justify-center rounded-2xl text-cream-200/55 transition-all duration-200 hover:bg-red-400/15 hover:text-red-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oven-400"
          >
            <LogOut className="size-5" strokeWidth={1.8} />
            <SidebarTooltip>Cerrar sesión</SidebarTooltip>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-[2rem] border border-white/70 bg-cream-50/55">
        <header className="flex items-center justify-between gap-4 border-b border-espresso-900/8 bg-cream-50/85 px-6 py-5 backdrop-blur sm:px-10">
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-oven-700">
              Panel de administración
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold tracking-[-0.02em] text-espresso-950 sm:text-4xl">
              {currentSection.label}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-espresso-900">{user?.name}</p>
              <p className="text-xs text-espresso-700/55">{user?.roleName}</p>
            </div>
            <div className="flex size-10 items-center justify-center rounded-2xl border border-oven-200 bg-oven-50 text-xs font-bold tracking-wide text-oven-700">
              {initials(user?.name)}
            </div>
          </div>
        </header>

        <main className="flex-1 px-6 py-8 sm:px-10 sm:py-10">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="h-full"
          >
            <Outlet context={{ section: currentSection }} />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
