import {
  AlertCircle,
  Check,
  KeyRound,
  LoaderCircle,
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
  UserRoundPlus,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError, createUser, deleteUser, getUserRoles, getUsers, updateUser, updateUserPassword } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import type { ManagedUser, UserRole } from '@/types/users';

function roleLabel(roleName: string) {
  return roleName === 'ADMIN' ? 'Administrador' : roleName === 'CASHIER' ? 'Cajero' : roleName;
}

function errorMessage(error: unknown, fallback: string) {
  if (!(error instanceof ApiError)) return fallback;
  if (error.status === 409 && error.message.toLowerCase().includes('username')) {
    return 'Ese nombre de usuario ya está en uso.';
  }
  if (error.status === 400) return 'Revisa los datos ingresados e inténtalo de nuevo.';
  return error.message || fallback;
}

function PasswordDialog({
  user,
  saving,
  onClose,
  onSave,
}: {
  user: ManagedUser;
  saving: boolean;
  onClose: () => void;
  onSave: (password: string) => void;
}) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const matches = password.length >= 8 && password.length <= 72 && password === confirmation;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (matches) onSave(password);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-espresso-950/55 p-4 backdrop-blur-sm">
      <section role="dialog" aria-modal="true" aria-labelledby="password-dialog-title" className="shadow-warm w-full max-w-md rounded-[2rem] border border-white/85 bg-cream-50 p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-oven-700">Acceso de usuario</p>
            <h3 id="password-dialog-title" className="mt-2 font-display text-2xl font-semibold text-espresso-950">Cambiar contraseña</h3>
            <p className="mt-1 text-sm text-espresso-700/60">{user.name} · @{user.username}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" disabled={saving} className="flex size-9 shrink-0 items-center justify-center rounded-xl text-espresso-700/50 hover:bg-espresso-900/5 disabled:opacity-50"><X className="size-4.5" /></button>
        </div>

        <p className="mt-5 rounded-2xl border border-oven-200/70 bg-oven-50/70 px-4 py-3 text-xs leading-5 text-espresso-700/65">
          Las contraseñas actuales no se pueden consultar. Al guardar, esta clave nueva reemplazará la anterior.
        </p>
        <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="new-user-password">Nueva contraseña</Label>
            <Input id="new-user-password" autoFocus required type="password" minLength={8} maxLength={72} autoComplete="new-password" placeholder="Mínimo 8 caracteres" value={password} onChange={(event) => setPassword(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-user-password">Confirmar contraseña</Label>
            <Input id="confirm-user-password" required type="password" minLength={8} maxLength={72} autoComplete="new-password" placeholder="Escribe la contraseña de nuevo" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
          </div>
          {confirmation && password !== confirmation ? <p className="text-xs font-medium text-red-700">Las contraseñas no coinciden.</p> : null}
          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Cancelar</Button>
            <Button type="submit" disabled={!matches || saving}>{saving ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />} Guardar contraseña</Button>
          </div>
        </form>
      </section>
    </div>
  );
}

function UserDialog({
  user,
  roles,
  currentUserId,
  saving,
  passwordSaving,
  onClose,
  onSave,
  onChangePassword,
}: {
  user: ManagedUser | null;
  roles: UserRole[];
  currentUserId: number | undefined;
  saving: boolean;
  passwordSaving: boolean;
  onClose: () => void;
  onSave: (values: { name: string; username: string; role: string; active: boolean; password?: string }) => void;
  onChangePassword: (password: string) => void;
}) {
  const [name, setName] = useState(user?.name ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(user?.roleName ?? roles[0]?.name ?? '');
  const [active, setActive] = useState(user?.active ?? true);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const isSelf = user?.id === currentUserId;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim() || !username.trim() || !role || (!user && password.length < 8)) return;
    onSave({ name: name.trim(), username: username.trim(), role, active, ...(!user ? { password } : {}) });
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-950/45 p-4 backdrop-blur-sm" onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving && !passwordSaving) onClose();
      }}>
        <section role="dialog" aria-modal="true" aria-labelledby="user-dialog-title" className="shadow-warm max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto rounded-[2rem] border border-white/85 bg-cream-50 p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-oven-700">Administración de usuarios</p>
              <h2 id="user-dialog-title" className="mt-2 font-display text-3xl font-semibold tracking-tight text-espresso-950">{user ? 'Editar usuario' : 'Agregar usuario'}</h2>
              <p className="mt-2 text-sm text-espresso-700/60">{user ? `Actualiza los datos de ${user.username}.` : 'Crea una cuenta para el equipo de la panadería.'}</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Cerrar" disabled={saving || passwordSaving} className="flex size-10 shrink-0 items-center justify-center rounded-2xl text-espresso-700/55 hover:bg-espresso-900/5 disabled:opacity-50"><X className="size-5" /></button>
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="managed-user-name">Nombre completo</Label>
                <Input id="managed-user-name" autoFocus required maxLength={100} placeholder="Ej. María García" value={name} onChange={(event) => setName(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="managed-user-username">Nombre de usuario</Label>
                <Input id="managed-user-username" required maxLength={50} autoComplete="username" placeholder="Ej. MariaG" value={username} onChange={(event) => setUsername(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="managed-user-role">Rol</Label>
                <select id="managed-user-role" required value={role} onChange={(event) => setRole(event.target.value)} className="h-12 w-full rounded-2xl border border-espresso-900/15 bg-white/80 px-4 text-sm text-espresso-900 outline-none transition focus:border-oven-500 focus:ring-4 focus:ring-oven-500/15">
                  {roles.map((userRole) => <option key={userRole.id} value={userRole.name}>{roleLabel(userRole.name)}</option>)}
                </select>
              </div>
              {user ? (
                <div className="sm:col-span-2">
                  <label className={`flex items-start gap-3 rounded-2xl border px-4 py-3 ${isSelf ? 'border-oven-200 bg-oven-50/60' : 'border-espresso-900/10 bg-white/65'}`}>
                    <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} disabled={isSelf} className="mt-0.5 size-4 accent-[#964424] disabled:opacity-60" />
                    <span><span className="block text-sm font-semibold text-espresso-900">Usuario activo</span><span className="mt-0.5 block text-xs leading-5 text-espresso-700/55">{isSelf ? 'No puedes desactivar tu propia sesión.' : 'Los usuarios inactivos no pueden iniciar sesión.'}</span></span>
                  </label>
                </div>
              ) : (
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="managed-user-password">Contraseña inicial</Label>
                  <Input id="managed-user-password" required type="password" minLength={8} maxLength={72} autoComplete="new-password" placeholder="Mínimo 8 caracteres" value={password} onChange={(event) => setPassword(event.target.value)} />
                  <p className="text-xs text-espresso-700/50">Se guardará protegida; después no se podrá consultar desde el panel.</p>
                </div>
              )}
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-espresso-900/8 pt-5 sm:flex-row sm:items-center sm:justify-between">
              {user ? <Button type="button" variant="ghost" onClick={() => setPasswordDialogOpen(true)} disabled={saving || passwordSaving}><KeyRound className="size-4" /> Cambiar contraseña</Button> : <span />}
              <div className="flex flex-col-reverse gap-3 sm:flex-row">
                <Button type="button" variant="outline" onClick={onClose} disabled={saving || passwordSaving}>Cancelar</Button>
                <Button type="submit" disabled={saving || passwordSaving || !name.trim() || !username.trim() || !role || (!user && password.length < 8)}>
                  {saving ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}
                  {user ? 'Guardar cambios' : 'Crear usuario'}
                </Button>
              </div>
            </div>
          </form>
        </section>
      </div>
      {passwordDialogOpen && user ? <PasswordDialog user={user} saving={passwordSaving} onClose={() => setPasswordDialogOpen(false)} onSave={(newPassword) => onChangePassword(newPassword)} /> : null}
    </>
  );
}

function UserRow({
  user,
  isCurrentUser,
  onEdit,
  onChangePassword,
  onDelete,
}: {
  user: ManagedUser;
  isCurrentUser: boolean;
  onEdit: () => void;
  onChangePassword: () => void;
  onDelete: () => void;
}) {
  return (
    <tr className="border-t border-espresso-900/7 transition hover:bg-cream-50/70">
      <td className="px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-espresso-900 text-sm font-bold text-oven-200">{user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'U'}</span>
          <div className="min-w-0"><p className="truncate text-sm font-semibold text-espresso-950">{user.name}</p><p className="mt-0.5 text-xs text-espresso-700/45">ID {user.id}{isCurrentUser ? ' · Tú' : ''}</p></div>
        </div>
      </td>
      <td className="px-5 py-4"><span className="text-sm font-medium text-espresso-800">@{user.username}</span><p className="mt-1 text-[0.68rem] text-espresso-700/40">Contraseña protegida</p></td>
      <td className="px-5 py-4"><span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${user.roleName === 'ADMIN' ? 'border-oven-200 bg-oven-50 text-oven-800' : 'border-espresso-900/10 bg-white text-espresso-700'}`}><ShieldCheck className="size-3.5" />{roleLabel(user.roleName)}</span></td>
      <td className="px-5 py-4"><span className={`inline-flex items-center gap-2 text-xs font-semibold ${user.active ? 'text-sage-600' : 'text-espresso-700/40'}`}><span className={`size-2 rounded-full ${user.active ? 'bg-sage-500' : 'bg-espresso-900/20'}`} />{user.active ? 'Activo' : 'Inactivo'}</span></td>
      <td className="px-5 py-4"><div className="flex justify-end gap-1.5">
        <button type="button" onClick={onEdit} aria-label={`Editar ${user.name}`} title="Editar usuario" className="flex size-9 items-center justify-center rounded-xl text-espresso-700/50 transition hover:bg-oven-50 hover:text-oven-800"><Pencil className="size-4" /></button>
        <button type="button" onClick={onChangePassword} aria-label={`Cambiar contraseña de ${user.name}`} title="Cambiar contraseña" className="flex size-9 items-center justify-center rounded-xl text-espresso-700/50 transition hover:bg-oven-50 hover:text-oven-800"><KeyRound className="size-4" /></button>
        <button type="button" onClick={onDelete} aria-label={`Eliminar ${user.name}`} title={isCurrentUser ? 'No puedes eliminar tu propia cuenta' : 'Eliminar usuario'} disabled={isCurrentUser} className="flex size-9 items-center justify-center rounded-xl text-espresso-700/40 transition hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-35"><Trash2 className="size-4" /></button>
      </div></td>
    </tr>
  );
}

export function UsersPage() {
  const token = useAuthStore((state) => state.token);
  const currentUser = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [userDialogOpen, setUserDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [passwordTarget, setPasswordTarget] = useState<ManagedUser | null>(null);

  const usersQuery = useQuery({ queryKey: ['users'], queryFn: () => getUsers(token!), enabled: Boolean(token) });
  const rolesQuery = useQuery({ queryKey: ['roles'], queryFn: () => getUserRoles(token!), enabled: Boolean(token) });

  const refreshUsers = () => queryClient.invalidateQueries({ queryKey: ['users'] });
  const createMutation = useMutation({
    mutationFn: (values: { name: string; username: string; password?: string; role: string }) => createUser(token!, {
      name: values.name,
      username: values.username,
      password: values.password ?? '',
      role: values.role,
    }),
    onSuccess: async (user) => {
      toast.success(`${user.name} se agregó al equipo.`);
      setUserDialogOpen(false);
      await refreshUsers();
    },
    onError: (error) => toast.error(errorMessage(error, 'No se pudo crear el usuario.')),
  });
  const updateMutation = useMutation({
    mutationFn: (values: { id: number; name: string; username: string; active: boolean; role: string }) => updateUser(token!, values.id, {
      name: values.name,
      username: values.username,
      active: values.active,
      role: values.role,
    }),
    onSuccess: async (user) => {
      toast.success(`Se actualizaron los datos de ${user.name}.`);
      setUserDialogOpen(false);
      await refreshUsers();
    },
    onError: (error) => toast.error(errorMessage(error, 'No se pudieron guardar los cambios.')),
  });
  const passwordMutation = useMutation({
    mutationFn: ({ id, password }: { id: number; password: string }) => updateUserPassword(token!, id, { password }),
    onSuccess: async () => {
      toast.success('La contraseña se actualizó.');
      setPasswordTarget(null);
      await refreshUsers();
    },
    onError: (error) => toast.error(errorMessage(error, 'No se pudo cambiar la contraseña.')),
  });
  const deleteMutation = useMutation({
    mutationFn: (userId: number) => deleteUser(token!, userId),
    onSuccess: async () => {
      toast.success('Usuario eliminado.');
      await refreshUsers();
    },
    onError: (error) => toast.error(errorMessage(error, 'No se pudo eliminar el usuario.')),
  });

  const users = usersQuery.data ?? [];
  const roles = rolesQuery.data ?? [];
  const filteredUsers = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('es');
    if (!normalizedSearch) return users;
    return users.filter((user) => user.name.toLocaleLowerCase('es').includes(normalizedSearch)
      || user.username.toLocaleLowerCase('es').includes(normalizedSearch)
      || roleLabel(user.roleName).toLocaleLowerCase('es').includes(normalizedSearch));
  }, [users, search]);
  const activeCount = users.filter((user) => user.active).length;

  const handleOpenCreate = () => {
    setEditingUser(null);
    setUserDialogOpen(true);
  };

  const handleSaveUser = (values: { name: string; username: string; role: string; active: boolean; password?: string }) => {
    if (editingUser) {
      updateMutation.mutate({ id: editingUser.id, name: values.name, username: values.username, role: values.role, active: editingUser.id === currentUser?.id ? editingUser.active : values.active });
    } else {
      createMutation.mutate({ name: values.name, username: values.username, role: values.role, password: values.password });
    }
  };

  const handleDelete = (user: ManagedUser) => {
    if (user.id === currentUser?.id) return;
    if (window.confirm(`¿Eliminar al usuario ${user.name} (@${user.username})?`)) deleteMutation.mutate(user.id);
  };

  const loading = usersQuery.isLoading || rolesQuery.isLoading;
  const loadError = usersQuery.error ?? rolesQuery.error;

  return (
    <div className="mx-auto max-w-[92rem]">
      <div className="mb-7 flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-espresso-900/10 bg-white/75 px-3 py-1.5 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-espresso-700 shadow-sm"><ShieldCheck className="size-3.5" /> Equipo y accesos</div>
          <h2 className="mt-4 font-display text-3xl font-semibold tracking-[-0.03em] text-espresso-950 sm:text-4xl">Usuarios</h2>
          <p className="mt-2 text-sm leading-6 text-espresso-700/65 sm:text-base">Administra quién puede entrar al sistema y qué funciones puede usar.</p>
        </div>
        <Button size="lg" onClick={handleOpenCreate} disabled={rolesQuery.isLoading || roles.length === 0}><UserRoundPlus className="size-4.5" /> Agregar usuario</Button>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/85 bg-white/65 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-espresso-700/45">Cuentas</p><p className="mt-1 font-display text-2xl font-semibold text-espresso-950">{loading ? '—' : users.length}</p></div>
        <div className="rounded-2xl border border-white/85 bg-white/65 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-espresso-700/45">Activas</p><p className="mt-1 font-display text-2xl font-semibold text-sage-600">{loading ? '—' : activeCount}</p></div>
        <div className="rounded-2xl border border-white/85 bg-white/65 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-espresso-700/45">Roles</p><p className="mt-1 font-display text-2xl font-semibold text-espresso-950">{loading ? '—' : roles.length}</p></div>
      </div>

      <section className="overflow-hidden rounded-[1.8rem] border border-white/85 bg-white/65 shadow-[0_16px_36px_-30px_rgba(45,29,19,0.3)] backdrop-blur">
        <div className="flex flex-col gap-3 border-b border-espresso-900/8 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div><h3 className="text-sm font-bold text-espresso-900">Cuentas del equipo</h3><p className="mt-1 text-xs text-espresso-700/50">Las contraseñas no se muestran; puedes reemplazarlas desde las acciones.</p></div>
          <div className="relative w-full sm:max-w-xs"><Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-espresso-700/40" /><Input aria-label="Buscar usuarios" className="h-10 pl-10" placeholder="Buscar nombre o usuario..." value={search} onChange={(event) => setSearch(event.target.value)} /></div>
        </div>

        {loading ? (
          <div className="flex min-h-56 items-center justify-center gap-3 text-sm text-espresso-700/55"><LoaderCircle className="size-5 animate-spin text-oven-600" /> Cargando usuarios...</div>
        ) : loadError ? (
          <div className="flex min-h-56 flex-col items-center justify-center px-5 text-center"><AlertCircle className="size-7 text-red-500" /><p className="mt-3 text-sm font-semibold text-espresso-900">No se pudieron cargar los usuarios</p><p className="mt-1 text-xs text-espresso-700/55">{loadError instanceof Error ? loadError.message : 'Verifica que el gateway esté disponible.'}</p><Button className="mt-4" variant="outline" onClick={() => { void usersQuery.refetch(); void rolesQuery.refetch(); }}>Reintentar</Button></div>
        ) : filteredUsers.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead><tr className="bg-cream-50/65 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-espresso-700/45"><th className="px-5 py-3">Persona</th><th className="px-5 py-3">Cuenta</th><th className="px-5 py-3">Rol</th><th className="px-5 py-3">Estado</th><th className="px-5 py-3 text-right">Acciones</th></tr></thead>
              <tbody>{filteredUsers.map((user) => <UserRow key={user.id} user={user} isCurrentUser={user.id === currentUser?.id} onEdit={() => { setEditingUser(user); setUserDialogOpen(true); }} onChangePassword={() => setPasswordTarget(user)} onDelete={() => handleDelete(user)} />)}</tbody>
            </table>
          </div>
        ) : (
          <div className="flex min-h-56 flex-col items-center justify-center px-5 text-center"><div className="flex size-12 items-center justify-center rounded-2xl bg-cream-100 text-espresso-700/55"><Users className="size-5" /></div><h3 className="mt-3 font-display text-xl font-semibold text-espresso-950">{search ? 'No encontramos usuarios' : 'Todavía no hay usuarios'}</h3><p className="mt-1 max-w-sm text-sm text-espresso-700/55">{search ? 'Prueba con otro nombre o nombre de usuario.' : 'Agrega una cuenta para el equipo de la panadería.'}</p></div>
        )}
      </section>

      {userDialogOpen ? (
        <UserDialog
          user={editingUser}
          roles={roles}
          currentUserId={currentUser?.id}
          saving={createMutation.isPending || updateMutation.isPending}
          passwordSaving={passwordMutation.isPending}
          onClose={() => setUserDialogOpen(false)}
          onSave={handleSaveUser}
          onChangePassword={(password) => editingUser && passwordMutation.mutate({ id: editingUser.id, password })}
        />
      ) : null}
      {passwordTarget ? <PasswordDialog user={passwordTarget} saving={passwordMutation.isPending} onClose={() => setPasswordTarget(null)} onSave={(password) => passwordMutation.mutate({ id: passwordTarget.id, password })} /> : null}
    </div>
  );
}
