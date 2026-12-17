import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  ClipboardList,
  Clock3,
  Croissant,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  UserRound,
  Wheat,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError, login, startCurrentWorkday } from '@/lib/api';
import { homeForRole, ROLE_CASHIER } from '@/lib/auth';
import { useAuthStore } from '@/store/auth-store';

const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, 'Ingresa tu usuario.')
    .max(50, 'El usuario no puede superar los 50 caracteres.'),
  password: z.string().min(1, 'Ingresa tu contraseña.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const features = [
  {
    icon: ClipboardList,
    title: 'Pedidos claros',
    description: 'Cada mesa, para llevar o domicilio en su lugar.',
  },
  {
    icon: LockKeyhole,
    title: 'Cierre sin enredos',
    description: 'La jornada se cierra con calma y control.',
  },
  {
    icon: BarChart3,
    title: 'Decisiones con datos',
    description: 'Ventas, productos y horas pico a la vista.',
  },
];

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || 'bienvenido';
}

function loginErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'Usuario o contraseña incorrectos.';
    }

    if (error.status === 403) {
      return error.message;
    }

    return error.message || 'No se pudo iniciar sesión.';
  }

  return 'Ocurrió un error inesperado. Intenta de nuevo.';
}

export function LoginPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    clearErrors();

    try {
      const session = await login(values);

      if (session.user.roleName === ROLE_CASHIER) {
        try {
          await startCurrentWorkday(session.token);
        } catch (error) {
          setServerError(
            error instanceof ApiError
              ? error.message
              : 'No se pudo iniciar la jornada. Intenta de nuevo.',
          );
          return;
        }
      }

      setSession(session.token, session.user);
      toast.success(`Hola, ${firstName(session.user.name)}`);
      navigate(homeForRole(session.user.roleName), { replace: true });
    } catch (error) {
      if (error instanceof ApiError && error.fieldErrors) {
        const usernameError = error.fieldErrors.username;
        const passwordError = error.fieldErrors.password;

        if (usernameError || passwordError) {
          if (usernameError) {
            setError('username', { type: 'server', message: usernameError });
          }

          if (passwordError) {
            setError('password', { type: 'server', message: passwordError });
          }

          return;
        }
      }

      setServerError(loginErrorMessage(error));
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-cream-50 text-espresso-900">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 -top-40 h-[34rem] w-[34rem] rounded-full bg-oven-200/55 blur-3xl" />
        <div className="absolute -bottom-52 right-[-10rem] h-[38rem] w-[38rem] rounded-full bg-oven-100/80 blur-3xl" />
        <div className="bg-grain absolute inset-0 opacity-35" />
      </div>

      <div className="relative mx-auto grid min-h-screen w-full max-w-[90rem] lg:grid-cols-[1.08fr_0.92fr]">
        <section className="relative hidden flex-col justify-between overflow-hidden p-12 lg:flex xl:p-16">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="flex items-center gap-3"
          >
            <div className="flex size-12 items-center justify-center rounded-2xl bg-espresso-900 text-oven-300 shadow-[0_16px_30px_-16px_rgba(45,29,19,0.9)]">
              <Croissant className="size-6" strokeWidth={1.8} />
            </div>
            <div>
              <p className="font-display text-2xl font-semibold leading-none tracking-tight text-espresso-950">
                La Panadería
              </p>
              <p className="mt-1.5 text-xs font-medium uppercase tracking-[0.2em] text-espresso-700/55">
                Mostrador · Caja · Administración
              </p>
            </div>
          </motion.div>

          <div className="max-w-2xl py-10">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: 'easeOut' }}
              className="inline-flex items-center gap-2 rounded-full border border-oven-300/70 bg-white/55 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-oven-700 backdrop-blur"
            >
              <Clock3 className="size-3.5" />
              Jornada de 06:00 a 20:00
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.14, ease: 'easeOut' }}
              className="mt-6 font-display text-5xl font-semibold leading-[0.98] tracking-[-0.03em] text-espresso-950 xl:text-6xl"
            >
              Cada pedido,
              <br />
              <span className="text-oven-600">en su punto.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.2, ease: 'easeOut' }}
              className="mt-6 max-w-xl text-base leading-7 text-espresso-700/80"
            >
              Un solo lugar para llevar el mostrador, la caja y las cuentas del día.
              Entra con tu usuario y empieza la jornada con todo en orden.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.26, ease: 'easeOut' }}
              className="mt-9 grid gap-3 sm:grid-cols-3"
            >
              {features.map((feature) => {
                const Icon = feature.icon;

                return (
                  <div
                    key={feature.title}
                    className="rounded-2xl border border-white/70 bg-white/45 p-4 backdrop-blur-sm"
                  >
                    <div className="flex size-9 items-center justify-center rounded-xl bg-oven-100 text-oven-700">
                      <Icon className="size-4.5" strokeWidth={1.9} />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-espresso-900">
                      {feature.title}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-espresso-700/65">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.34, ease: 'easeOut' }}
            className="relative max-w-sm"
          >
            <div className="absolute -right-8 -top-8 size-24 rounded-full bg-oven-300/45 blur-2xl" />
            <div className="relative -rotate-[1.5deg] rounded-[1.6rem] border border-white/80 bg-white/70 p-5 shadow-warm backdrop-blur-md">
              <div className="flex items-center justify-between">
                <span className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-espresso-700/50">
                  Pedido de ejemplo
                </span>
                <span className="rounded-full bg-oven-100 px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-[0.12em] text-oven-700">
                  En mesa
                </span>
              </div>
              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-espresso-700/80">2 × Pan aliñado</span>
                  <span className="font-semibold text-espresso-900">$10.000</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-espresso-700/80">1 × Café</span>
                  <span className="font-semibold text-espresso-900">$4.000</span>
                </div>
                <div className="flex items-center justify-between border-t border-dashed border-espresso-900/15 pt-3">
                  <span className="font-semibold text-espresso-900">Total</span>
                  <span className="font-display text-xl font-semibold text-oven-700">
                    $14.000
                  </span>
                </div>
              </div>
            </div>
            <p className="mt-5 flex items-center gap-2 text-xs font-medium text-espresso-700/55">
              <Wheat className="size-3.5" />
              Hecho con calma, vendido con orden.
            </p>
          </motion.div>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-12">
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="w-full max-w-md"
          >
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-espresso-900 text-oven-300">
                <Croissant className="size-5.5" strokeWidth={1.8} />
              </div>
              <div>
                <p className="font-display text-xl font-semibold leading-none text-espresso-950">
                  La Panadería
                </p>
                <p className="mt-1 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-espresso-700/55">
                  Gestión de mostrador
                </p>
              </div>
            </div>

            <div className="shadow-warm rounded-[2rem] border border-white/85 bg-white/80 p-7 backdrop-blur-xl sm:p-9">
              <div className="flex items-center gap-2 text-[0.68rem] font-bold uppercase tracking-[0.18em] text-oven-700">
                <Sparkles className="size-3.5" />
                Acceso al sistema
              </div>

              <h2 className="mt-4 font-display text-4xl font-semibold leading-[1.05] tracking-[-0.025em] text-espresso-950 sm:text-[2.65rem]">
                Bienvenido
                <br />
                de nuevo.
              </h2>

              <p className="mt-3 text-sm leading-6 text-espresso-700/70">
                Ingresa con tu usuario para abrir la caja o administrar la panadería.
              </p>

              <form className="mt-8 space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
                <div className="space-y-2">
                  <Label htmlFor="username">Usuario</Label>
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute left-4 top-1/2 size-4.5 -translate-y-1/2 text-espresso-700/45" />
                    <Input
                      id="username"
                      autoFocus
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="Tu nombre de usuario"
                      className="pl-11"
                      aria-invalid={Boolean(errors.username)}
                      aria-describedby={errors.username ? 'username-error' : undefined}
                      {...register('username')}
                    />
                  </div>
                  {errors.username && (
                    <p id="username-error" className="text-xs font-medium text-red-600">
                      {errors.username.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <Label htmlFor="password">Contraseña</Label>
                    <span className="text-xs text-espresso-700/50">Solo personal autorizado</span>
                  </div>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-4.5 -translate-y-1/2 text-espresso-700/45" />
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Tu contraseña"
                      className="pl-11 pr-12"
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={errors.password ? 'password-error' : undefined}
                      {...register('password')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      className="absolute right-3 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-xl text-espresso-700/50 transition-colors hover:bg-espresso-900/5 hover:text-espresso-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oven-500"
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    >
                      {showPassword ? (
                        <EyeOff className="size-4.5" />
                      ) : (
                        <Eye className="size-4.5" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p id="password-error" className="text-xs font-medium text-red-600">
                      {errors.password.message}
                    </p>
                  )}
                </div>

                {serverError && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    role="alert"
                    aria-live="polite"
                    className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/85 px-4 py-3 text-sm text-red-700"
                  >
                    <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
                    <p className="leading-5">{serverError}</p>
                  </motion.div>
                )}

                <Button type="submit" size="lg" className="mt-2 w-full" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <LoaderCircle className="size-4.5 animate-spin" />
                      Validando acceso...
                    </>
                  ) : (
                    <>
                      Entrar al mostrador
                      <ArrowRight className="size-4.5" />
                    </>
                  )}
                </Button>
              </form>

              <div className="mt-7 flex items-center gap-2 border-t border-espresso-900/10 pt-5 text-xs text-espresso-700/55">
                <ShieldCheck className="size-4 shrink-0 text-sage-600" />
                Tu sesión queda protegida en este dispositivo.
              </div>
            </div>

            <p className="mt-6 text-center text-xs text-espresso-700/45">
              La Panadería · Sistema de gestión artesanal
            </p>
          </motion.div>
        </section>
      </div>
    </div>
  );
}
