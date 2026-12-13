import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FilterBar, {
    FilterReset,
    FilterSelect,
} from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import SectionHeader from '@/Components/ui/SectionHeader';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import { Plus, ShieldCheck, UserCheck, UserX, Users } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type UserRow = {
    id: number;
    name: string;
    username: string;
    email: string;
    roles: string[];
    is_active: boolean;
    is_direksi: boolean;
    last_login_at?: string;
};

export default function UsersIndex({
    users,
    roles,
}: {
    users: UserRow[];
    roles: string[];
}) {
    const [editing, setEditing] = useState<UserRow | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const [deactivating, setDeactivating] = useState<UserRow | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [resetTarget, setResetTarget] = useState<UserRow | null>(null);
    const resetForm = useForm({
        password: '',
        password_confirmation: '',
    });
    const [resetting, setResetting] = useState(false);
    const [query, setQuery] = useState('');
    const [roleFilter, setRoleFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const debouncedQuery = useDebouncedValue(query);

    const filtered = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return users.filter((user) => {
            if (
                needle &&
                ![user.name, user.username, user.email].some((value) =>
                    value.toLowerCase().includes(needle),
                )
            ) {
                return false;
            }
            if (roleFilter && !user.roles.includes(roleFilter)) return false;
            if (statusFilter === '1' && !user.is_active) return false;
            if (statusFilter === '0' && user.is_active) return false;

            return true;
        });
    }, [users, debouncedQuery, roleFilter, statusFilter]);
    const pagination = usePagination(filtered);
    const activeCount = users.filter((user) => user.is_active).length;
    const neverLogin = users.filter((user) => !user.last_login_at).length;
    const activeFilters = [query.trim(), roleFilter, statusFilter].filter(
        Boolean,
    ).length;

    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            onClear: () => setQuery(''),
        });
    }
    if (roleFilter) {
        filterChips.push({
            key: 'role',
            label: `Peran: ${roleFilter}`,
            onClear: () => setRoleFilter(''),
        });
    }
    if (statusFilter) {
        filterChips.push({
            key: 'status',
            label: `Status: ${statusFilter === '1' ? 'Aktif' : 'Nonaktif'}`,
            onClear: () => setStatusFilter(''),
        });
    }

    const resetFilters = () => {
        setQuery('');
        setRoleFilter('');
        setStatusFilter('');
    };

    const form = useForm({
        name: '',
        username: '',
        email: '',
        role: 'ADMIN',
        password: '',
        password_confirmation: '',
        is_active: true,
    });

    const closeForm = () => {
        setFormOpen(false);
        setEditing(null);
        form.reset();
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (editing) {
            form.put(route('users.update', editing.id), {
                onSuccess: () => {
                    setEditing(null);
                    form.reset();
                    closeForm();
                },
            });
        } else {
            form.post(route('users.store'), {
                onSuccess: () => {
                    form.reset();
                    closeForm();
                },
            });
        }
    };

    const startEdit = (user: UserRow) => {
        setEditing(user);
        form.setData({
            name: user.name,
            username: user.username,
            email: user.email,
            role: user.roles[0] ?? 'ADMIN',
            password: '',
            password_confirmation: '',
            is_active: user.is_active,
        });
        setFormOpen(true);
    };

    const openCreate = () => {
        setEditing(null);
        form.reset();
        setFormOpen(true);
    };

    const submitResetPassword = () => {
        if (!resetTarget) return;

        resetForm.post(route('users.reset-password', resetTarget.id), {
            preserveScroll: true,
            onStart: () => setResetting(true),
            onSuccess: () => {
                setResetTarget(null);
                resetForm.reset();
            },
            onFinish: () => setResetting(false),
        });
    };

    const confirmDeactivate = () => {
        if (!deactivating) return;
        router.delete(route('users.destroy', deactivating.id), {
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setDeactivating(null);
            },
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Pengguna" />

            <PageHeader
                title="Pengguna"
                subtitle="Admin tidak dapat mengelola akun Direksi."
                breadcrumb={[{ label: 'SDM' }, { label: 'Pengguna' }]}
                actions={
                    <button
                        type="button"
                        className="btn btn-ink btn-sm"
                        onClick={openCreate}
                    >
                        <Plus className="h-3.5 w-3.5" />
                        Tambah Pengguna
                    </button>
                }
            />

            <div className="flex flex-col gap-5">
                <KpiGrid>
                    <StatCard
                        label="Total akun"
                        value={<CountUp value={users.length} />}
                        icon={Users}
                        tone="brand"
                    />
                    <StatCard
                        label="Aktif"
                        value={<CountUp value={activeCount} />}
                        icon={UserCheck}
                        tone="ok"
                        hint={`${users.length - activeCount} nonaktif`}
                    />
                    <StatCard
                        label="Belum pernah login"
                        value={<CountUp value={neverLogin} />}
                        icon={UserX}
                        tone="warn"
                    />
                    <StatCard
                        label="Peran tersedia"
                        value={<CountUp value={roles.length} />}
                        icon={ShieldCheck}
                        tone="info"
                        footer={
                            <div className="flex flex-wrap gap-1">
                                {roles.slice(0, 3).map((role) => (
                                    <span
                                        key={role}
                                        className="chip chip-neutral"
                                    >
                                        {role}
                                    </span>
                                ))}
                            </div>
                        }
                    />
                </KpiGrid>

                <FilterCard
                    title="Filter Pengguna"
                    description="Saring akun pengguna berdasarkan peran dan status."
                    summary={`${filtered.length} dari ${users.length} akun`}
                    chips={filterChips}
                    emptyText="Menampilkan seluruh akun pengguna."
                >
                    <FilterBar
                        columns={3}
                        action={
                            <FilterReset
                                onClick={resetFilters}
                                activeCount={activeFilters}
                            />
                        }
                    >
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari nama, username, email…"
                        />
                        <FilterSelect
                            label="Filter peran"
                            value={roleFilter}
                            onChange={setRoleFilter}
                            allLabel="Semua peran"
                            options={roles.map((role) => ({
                                value: role,
                                label: role,
                            }))}
                        />
                        <FilterSelect
                            label="Filter status akun"
                            value={statusFilter}
                            onChange={setStatusFilter}
                            allLabel="Semua status"
                            options={[
                                { value: '1', label: 'Aktif' },
                                { value: '0', label: 'Nonaktif' },
                            ]}
                        />
                    </FilterBar>
                </FilterCard>

                <section className="card min-w-0 p-5 sm:p-6">
                    <SectionHeader
                        title="Daftar Pengguna"
                        description={`${filtered.length} dari ${users.length} akun`}
                    />

                    <p className="table-hint">
                        Geser ke samping untuk kolom lain →
                    </p>

                    <div className="table-wrap">
                        <table className="data">
                            <thead>
                                <tr>
                                    <th scope="col">Nama</th>
                                    <th scope="col">Username</th>
                                    <th scope="col">Peran</th>
                                    <th scope="col">Status</th>
                                    <th scope="col" className="text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {pagination.paged.map((user) => (
                                    <tr key={user.id}>
                                        <td>
                                            <p className="t-strong font-semibold">
                                                {user.name}
                                            </p>
                                            <p
                                                className="t-muted break-all text-[11px]"
                                                title={user.email}
                                            >
                                                {user.email}
                                            </p>
                                        </td>
                                        <td className="t-body font-mono text-[11px]">
                                            {user.username}
                                        </td>
                                        <td>
                                            <div className="flex flex-wrap items-center gap-1">
                                                <span className="chip chip-brand">
                                                    {user.roles.join(', ')}
                                                </span>
                                                {user.is_direksi && (
                                                    <span className="chip chip-neutral">
                                                        Direksi
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td>
                                            <span
                                                className={`status ${
                                                    user.is_active
                                                        ? 'status-ok'
                                                        : 'status-muted'
                                                }`}
                                            >
                                                <span className="dot" />
                                                {user.is_active
                                                    ? 'Aktif'
                                                    : 'Nonaktif'}
                                            </span>
                                        </td>
                                        <td className="text-right">
                                            {!user.is_direksi && (
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-xs"
                                                        onClick={() =>
                                                            startEdit(user)
                                                        }
                                                    >
                                                        Ubah
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-xs"
                                                        onClick={() => {
                                                            resetForm.reset();
                                                            setResetTarget(
                                                                user,
                                                            );
                                                        }}
                                                    >
                                                        Reset sandi
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-xs"
                                                        style={{
                                                            color: 'var(--bad)',
                                                        }}
                                                        onClick={() =>
                                                            setDeactivating(
                                                                user,
                                                            )
                                                        }
                                                    >
                                                        Nonaktifkan
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}

                                {filtered.length === 0 && (
                                    <tr>
                                        <td colSpan={5}>
                                            <EmptyState
                                                icon={Users}
                                                title="Belum ada pengguna"
                                                description="Tambahkan akun pengguna beserta perannya melalui tombol Tambah Pengguna."
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <TablePagination
                        page={pagination.page}
                        pageCount={pagination.pageCount}
                        total={pagination.total}
                        perPage={pagination.perPage}
                        start={pagination.start}
                        onPageChange={pagination.setPage}
                        onPerPageChange={pagination.setPerPage}
                        label="akun"
                    />
                </section>
            </div>

            <FormDialog
                open={formOpen}
                title={editing ? 'Ubah Pengguna' : 'Tambah Pengguna'}
                description="Akun, peran, dan status akses."
                submitLabel={editing ? 'Simpan perubahan' : 'Simpan'}
                processing={form.processing}
                size="lg"
                onClose={closeForm}
                onSubmit={submit}
            >
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                        label="Nama"
                        htmlFor="user-name"
                        error={form.errors.name}
                        className="sm:col-span-2"
                    >
                        <input
                            id="user-name"
                            className="input"
                            value={form.data.name}
                            aria-invalid={!!form.errors.name}
                            aria-describedby={
                                form.errors.name ? 'user-name-error' : undefined
                            }
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                        />
                    </Field>

                    <Field
                        label="Username"
                        htmlFor="user-username"
                        error={form.errors.username}
                        className="sm:col-span-2"
                    >
                        <input
                            id="user-username"
                            className="input"
                            value={form.data.username}
                            aria-invalid={!!form.errors.username}
                            aria-describedby={
                                form.errors.username
                                    ? 'user-username-error'
                                    : undefined
                            }
                            onChange={(e) =>
                                form.setData('username', e.target.value)
                            }
                        />
                    </Field>

                    <Field
                        label="Email"
                        htmlFor="user-email"
                        error={form.errors.email}
                        className="sm:col-span-2"
                    >
                        <input
                            id="user-email"
                            type="email"
                            className="input"
                            value={form.data.email}
                            aria-invalid={!!form.errors.email}
                            aria-describedby={
                                form.errors.email
                                    ? 'user-email-error'
                                    : undefined
                            }
                            onChange={(e) =>
                                form.setData('email', e.target.value)
                            }
                        />
                    </Field>

                    <Field
                        label="Peran"
                        htmlFor="user-role"
                        error={form.errors.role}
                        className="sm:col-span-2"
                    >
                        <select
                            id="user-role"
                            className="select"
                            value={form.data.role}
                            aria-invalid={!!form.errors.role}
                            aria-describedby={
                                form.errors.role ? 'user-role-error' : undefined
                            }
                            onChange={(e) =>
                                form.setData('role', e.target.value)
                            }
                        >
                            {roles.map((role) => (
                                <option key={role} value={role}>
                                    {role}
                                </option>
                            ))}
                        </select>
                    </Field>

                    {!editing && (
                        <>
                            <Field
                                label="Sandi awal"
                                htmlFor="user-password"
                                error={form.errors.password}
                                hint="Minimal 8 karakter."
                                className="sm:col-span-2"
                            >
                                <input
                                    id="user-password"
                                    type="password"
                                    className="input"
                                    autoComplete="new-password"
                                    value={form.data.password}
                                    aria-invalid={!!form.errors.password}
                                    aria-describedby={
                                        form.errors.password
                                            ? 'user-password-error'
                                            : undefined
                                    }
                                    onChange={(e) =>
                                        form.setData('password', e.target.value)
                                    }
                                />
                            </Field>

                            <Field
                                label="Ulangi sandi"
                                htmlFor="user-password-confirmation"
                                error={form.errors.password_confirmation}
                                className="sm:col-span-2"
                            >
                                <input
                                    id="user-password-confirmation"
                                    type="password"
                                    className="input"
                                    autoComplete="new-password"
                                    value={form.data.password_confirmation}
                                    aria-invalid={
                                        !!form.errors.password_confirmation
                                    }
                                    aria-describedby={
                                        form.errors.password_confirmation
                                            ? 'user-password-confirmation-error'
                                            : undefined
                                    }
                                    onChange={(e) =>
                                        form.setData(
                                            'password_confirmation',
                                            e.target.value,
                                        )
                                    }
                                />
                            </Field>
                        </>
                    )}

                    {editing && (
                        <label
                            htmlFor="user-is-active"
                            className="t-body flex items-center gap-2 text-sm sm:col-span-2"
                        >
                            <input
                                id="user-is-active"
                                type="checkbox"
                                checked={form.data.is_active}
                                onChange={(e) =>
                                    form.setData('is_active', e.target.checked)
                                }
                            />
                            Akun aktif
                        </label>
                    )}
                </div>
            </FormDialog>

            <ConfirmDialog
                open={resetTarget !== null}
                title="Reset sandi pengguna"
                description={
                    resetTarget
                        ? `Sandi baru untuk akun ${resetTarget.username}.`
                        : undefined
                }
                confirmLabel="Reset Sandi"
                processing={resetting}
                onConfirm={submitResetPassword}
                onClose={() => {
                    if (!resetting) {
                        setResetTarget(null);
                        resetForm.reset();
                    }
                }}
            >
                <div className="space-y-3">
                    <Field
                        label="Sandi baru"
                        htmlFor="reset-password"
                        error={resetForm.errors.password}
                        hint="Minimal 8 karakter, kombinasi huruf besar/kecil dan angka."
                    >
                        <input
                            id="reset-password"
                            type="password"
                            className="input"
                            autoComplete="new-password"
                            value={resetForm.data.password}
                            onChange={(e) =>
                                resetForm.setData('password', e.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Ulangi sandi baru"
                        htmlFor="reset-password-confirmation"
                        error={resetForm.errors.password_confirmation}
                    >
                        <input
                            id="reset-password-confirmation"
                            type="password"
                            className="input"
                            autoComplete="new-password"
                            value={resetForm.data.password_confirmation}
                            onChange={(e) =>
                                resetForm.setData(
                                    'password_confirmation',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                </div>
            </ConfirmDialog>

            <ConfirmDialog
                open={deactivating !== null}
                title="Nonaktifkan pengguna?"
                description={
                    deactivating
                        ? `${deactivating.username} tidak akan bisa masuk lagi sampai diaktifkan ulang.`
                        : undefined
                }
                confirmLabel="Nonaktifkan"
                tone="danger"
                processing={deleting}
                onConfirm={confirmDeactivate}
                onClose={() => setDeactivating(null)}
            />
        </AuthenticatedLayout>
    );
}
