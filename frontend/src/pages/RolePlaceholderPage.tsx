import { Croissant, LogOut, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/auth-store';

interface RolePlaceholderPageProps {
  eyebrow: string;
  title: string;
  description: string;
}

export function RolePlaceholderPage({
  eyebrow,
  title,
  description,
}: RolePlaceholderPageProps) {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = () => {
    logout();
    toast('Sesión cerrada');
    navigate('/login', { replace: true });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-cream-50 text-espresso-900">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -right-32 -top-40 h-[30rem] w-[30rem] rounded-full bg-oven-200/50 blur-3xl" />
        <div className="absolute -bottom-52 -left-40 h-[32rem] w-[32rem] rounded-full bg-oven-100/80 blur-3xl" />
        <div className="bg-grain absolute inset-0 opacity-30" />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-6 sm:px-8">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-espresso-900 text-oven-300">
              <Croissant className="size-5.5" strokeWidth={1.8} />
            </div>
            <div>
              <p className="font-display text-xl font-semibold leading-none text-espresso-950">
                La Panadería
              </p>
              <p className="mt-1 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-espresso-700/55">
                {eyebrow}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-espresso-900">{user?.name}</p>
              <p className="text-xs text-espresso-700/55">{user?.roleName}</p>
            </div>
            <Button variant="outline" size="icon" onClick={handleLogout} aria-label="Cerrar sesión">
              <LogOut className="size-4.5" />
            </Button>
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center py-12">
          <div className="shadow-warm w-full max-w-2xl rounded-[2rem] border border-white/85 bg-white/75 p-8 text-center backdrop-blur-xl sm:p-12">
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-oven-100 text-oven-700">
              <Sparkles className="size-5" />
            </div>
            <p className="mt-5 text-[0.68rem] font-bold uppercase tracking-[0.18em] text-oven-700">
              Sesión iniciada
            </p>
            <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.025em] text-espresso-950 sm:text-5xl">
              {title}
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-espresso-700/70">
              {description}
            </p>
            <div className="mt-8 flex justify-center">
              <Button variant="outline" onClick={handleLogout}>
                <LogOut className="size-4" />
                Cerrar sesión
              </Button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
