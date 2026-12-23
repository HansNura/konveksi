import ActionMenu from '@/Components/ui/ActionMenu';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import { FilterCheck, FilterSelect } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import SearchableSelect, {
    type SearchableSelectOption,
} from '@/Components/ui/SearchableSelect';
import StatCard from '@/Components/ui/StatCard';
import TableCard from '@/Components/ui/TableCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { dateTime } from '@/lib/format';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Ban,
    Check,
    Eye,
    KeyRound,
    Pencil,
    Plus,
    ShieldCheck,
    UserCheck,
    UserX,
    Users,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import UserDetailDrawer from './Partials/UserDetailDrawer';
import {
    passwordIssue,
    roleHints,
    roleLabel,
    type UserRow,
} from './Partials/userMeta';

export default function UsersIndex({
    users,
    roles,
}: {
    users: UserRow[];
    roles: string[];
}) {
    const [editing, setEditing] = useState<UserRow | null>(null);
    const [detail, setDetail] = useState<UserRow | null>(null);
    const [openRowId, setOpenRowId] = useState<number | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [deactivating, setDeactivating] = useState<UserRow | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [resetTarget, setResetTarget] = useState<UserRow | null>(null);
    const [resetError, setResetError] = useState<string | null>(null);
    const resetForm = useForm({
        password: '',
        password_confirmation: '',
    });
    const [resetting, setResetting] = useState(false);
    const [query, setQuery] = useState('');
    const [roleFilter, setRoleFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [neverLoginOnly, setNeverLoginOnly] = useState(false);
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
            if (neverLoginOnly && user.last_login_at) return false;

            return true;
        });
    }, [
        users,
        debouncedQuery,
        roleFilter,
        statusFilter,
        neverLoginOnly,
    ]);
    const pagination = usePagination(filtered);
    const activeCount = users.filter((user) => user.is_active).length;
    const neverLogin = users.filter((user) => !user.last_login_at).length;
    const activeAdvancedFilters = [roleFilter, statusFilter].filter(
        Boolean,
    ).length;

    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            tone: 'neutral',
            onClear: () => setQuery(''),
        });
    }
    if (roleFilter) {
        filterChips.push({
            key: 'role',
            label: `Peran: ${roleLabel(roleFilter)}`,
            tone: 'violet',
            onClear: () => setRoleFilter(''),
        });
    }
    if (statusFilter) {
        filterChips.push({
            key: 'status',
            label: `Status: ${statusFilter === '1' ? 'Aktif' : 'Nonaktif'}`,
            tone: statusFilter === '1' ? 'ok' : 'neutral',
            onClear: () => setStatusFilter(''),
        });
    }
    if (neverLoginOnly) {
        filterChips.push({
            key: 'never-login',
            label: 'Belum pernah login',
            tone: 'brand',
            onClear: () => setNeverLoginOnly(false),
        });
    }

    const resetAdvancedFilters = () => {
        setRoleFilter('');
        setStatusFilter('');
    };

    const resetFilters = () => {
        setQuery('');
        setRoleFilter('');
        setStatusFilter('');
        setNeverLoginOnly(false);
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

    const roleOptions: SearchableSelectOption[] = useMemo(
        () =>
            roles.map((role) => {
                const hint = roleHints[role];

                return {
                    value: role,
                    label: roleLabel(role),
                    description: hint?.description,
                    group: hint?.group,
                };
            }),
        [roles],
    );

    const closeForm = () => {
        setFormOpen(false);
        setEditing(null);
        setFormError(null);
        form.reset();
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (!form.data.name.trim()) {
            setFormError('Nama pengguna wajib diisi.');
            return;
        }

        if (!form.data.username.trim()) {
            setFormError('Username wajib diisi dan tidak boleh memuat spasi.');
            return;
        }

        if (!form.data.email.trim()) {
            setFormError('Email wajib diisi, misalnya nama@perusahaan.co.id.');
            return;
        }

        if (!form.data.role) {
            setFormError('Pilih peran akses terlebih dahulu.');
            return;
        }

        if (!editing) {
            const issue = passwordIssue(form.data.password);

            if (issue) {
                setFormError(`Sandi awal belum memenuhi aturan. ${issue}`);
                return;
            }

            if (form.data.password !== form.data.password_confirmation) {
                setFormError(
                    'Ulangi sandi belum sama dengan sandi awal. Ketik ulang dengan nilai yang sama.',
                );
                return;
            }
        }

        setFormError(null);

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
        setFormError(null);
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
        setFormError(null);
        form.reset();
        setFormOpen(true);
    };

    const closeResetForm = () => {
        if (resetting) return;

        setResetTarget(null);
        setResetError(null);
        resetForm.reset();
    };

    const openResetForm = (user: UserRow) => {
        resetForm.reset();
        setResetError(null);
        setResetTarget(user);
    };

    const submitResetPassword = (event: FormEvent) => {
        event.preventDefault();

        if (!resetTarget) return;

        const issue = passwordIssue(resetForm.data.password);

        if (issue) {
            setResetError(`Sandi baru belum memenuhi aturan. ${issue}`);
            return;
        }

        if (resetForm.data.password !== resetForm.data.password_confirmation) {
            setResetError(
                'Ulangi sandi baru belum sama. Ketik ulang dengan nilai yang sama.',
            );
            return;
        }

        setResetError(null);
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

    const isRowSelected = (id: number) =>
        detail?.id === id || openRowId === id;

    const menuOpenChange = (id: number) => (open: boolean) =>
        setOpenRowId((current) => {
            if (open) return id;

            return current === id ? null : current;
        });

    const activateUser = (user: UserRow) => {
        router.post(
            route('users.activate', user.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () =>
                    setDetail((current) =>
                        current?.id === user.id ? null : current,
                    ),
            },
        );
    };

    const confirmDeactivate = () => {
        if (!deactivating) return;
        router.delete(route('users.destroy', deactivating.id), {
            preserveScroll: true,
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
                    <>
                        <span className="chip chip-brand">
                            {users.length} akun
                        </span>
                        <button
                            type="button"
                            className="btn btn-ink btn-sm"
                            onClick={openCreate}
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Tambah Pengguna
                        </button>
                    </>
                }
            />

            <div className="mt-5 flex flex-col gap-5">
                <KpiGrid>
                    <StatCard
                        label="Total akun"
                        value={<CountUp value={users.length} />}
                        icon={Users}
                        tone="brand"
                        hint="akun terdaftar"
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
                        hint="perlu diingatkan"
                    />
                    <StatCard
                        label="Peran tersedia"
                        value={<CountUp value={roles.length} />}
                        icon={ShieldCheck}
                        tone="info"
                        hint="peran akses yang dapat diberikan"
                    />
                </KpiGrid>

                <FilterCard
                    title="Filter Pengguna"
                    description="Saring akun pengguna berdasarkan peran, status, dan riwayat login."
                    summary={`${filtered.length} dari ${users.length} akun`}
                    chips={filterChips}
                    emptyText="Menampilkan seluruh akun pengguna."
                    search={
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari nama, username, email…"
                            label="Cari pengguna"
                        />
                    }
                    quick={
                        <FilterCheck
                            label="Belum pernah login"
                            checked={neverLoginOnly}
                            onChange={setNeverLoginOnly}
                            icon={<UserX className="h-3.5 w-3.5" />}
                        />
                    }
                    advancedActiveCount={activeAdvancedFilters}
                    onClearAdvanced={resetAdvancedFilters}
                    onReset={resetFilters}
                    advanced={
                        <>
                            <FilterSelect
                                label="Peran"
                                value={roleFilter}
                                onChange={setRoleFilter}
                                allLabel="Semua peran"
                                options={roles.map((role) => ({
                                    value: role,
                                    label: roleLabel(role),
                                }))}
                            />
                            <FilterSelect
                                label="Status akun"
                                value={statusFilter}
                                onChange={setStatusFilter}
                                allLabel="Semua status"
                                options={[
                                    { value: '1', label: 'Aktif' },
                                    { value: '0', label: 'Nonaktif' },
                                ]}
                            />
                        </>
                    }
                />

                <TableCard
                    title="Daftar Pengguna"
                    description={`${filtered.length} dari ${users.length} akun`}
                    hint="Klik baris atau ikon ⋯ di kolom Aksi untuk membuka drawer detail pengguna."
                    footer={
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
                    }
                >
                    {filtered.length === 0 ? (
                        <EmptyState
                            icon={Users}
                            title="Belum ada pengguna"
                            description="Tambahkan akun pengguna beserta perannya melalui tombol Tambah Pengguna."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data table-refined">
                                <thead>
                                    <tr>
                                        <th scope="col">Pengguna</th>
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
                                        <tr
                                            key={user.id}
                                            onClick={() => setDetail(user)}
                                            className={`cursor-pointer ${
                                                isRowSelected(user.id)
                                                    ? 'is-selected'
                                                    : ''
                                            }`}
                                        >
                                            <td>
                                                <div className="flex items-center gap-2.5">
                                                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-2)]">
                                                        <Users className="h-3.5 w-3.5" />
                                                    </span>
                                                    <span className="min-w-0">
                                                        <span className="t-strong block font-semibold">
                                                            {user.name}
                                                        </span>
                                                        <span
                                                            className="t-muted block break-all text-[11px]"
                                                            title={user.email}
                                                        >
                                                            {user.email}
                                                        </span>
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="whitespace-nowrap">
                                                <span className="t-body num block font-mono text-[11px]">
                                                    {user.username}
                                                </span>
                                                <span className="t-muted block text-[11px]">
                                                    {user.last_login_at
                                                        ? `Masuk ${dateTime(
                                                              user.last_login_at,
                                                          )}`
                                                        : 'Belum pernah login'}
                                                </span>
                                            </td>
                                            <td>
                                                <div className="flex flex-wrap items-center gap-1">
                                                    {user.roles.map((role) => (
                                                        <span
                                                            key={role}
                                                            className="chip chip-brand"
                                                        >
                                                            {roleLabel(role)}
                                                        </span>
                                                    ))}
                                                    {user.roles.length === 0 && (
                                                        <span className="t-muted text-[11px]">
                                                            Tanpa peran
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
                                            <td
                                                className="text-right"
                                                onClick={(event) =>
                                                    event.stopPropagation()
                                                }
                                            >
                                                <ActionMenu
                                                    ariaLabel={`Aksi pengguna ${user.name}`}
                                                    headerMeta={user.username}
                                                    onOpenChange={menuOpenChange(
                                                        user.id,
                                                    )}
                                                    items={[
                                                        {
                                                            key: 'detail',
                                                            label: 'Detail',
                                                            icon: (
                                                                <Eye className="h-3.5 w-3.5" />
                                                            ),
                                                            iconClass:
                                                                'bg-[var(--info-bg)] text-[var(--info)]',
                                                            onClick: () =>
                                                                setDetail(
                                                                    user,
                                                                ),
                                                        },
                                                        ...(user.can_manage
                                                            ? [
                                                                  {
                                                                      key: 'edit',
                                                                      label: 'Ubah akun',
                                                                      icon: (
                                                                          <Pencil className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                                      onClick:
                                                                          () =>
                                                                              startEdit(
                                                                                  user,
                                                                              ),
                                                                  },
                                                                  {
                                                                      key: 'reset',
                                                                      label: 'Reset sandi',
                                                                      icon: (
                                                                          <KeyRound className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--violet-bg)] text-[var(--violet)]',
                                                                      onClick:
                                                                          () =>
                                                                              openResetForm(
                                                                                  user,
                                                                              ),
                                                                  },
                                                              ]
                                                            : []),
                                                        ...(user.can_manage &&
                                                        !user.is_active
                                                            ? [
                                                                  {
                                                                      key: 'activate',
                                                                      label: 'Aktifkan akun',
                                                                      icon: (
                                                                          <Check className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--ok-bg)] text-[var(--ok)]',
                                                                      onClick:
                                                                          () =>
                                                                              activateUser(
                                                                                  user,
                                                                              ),
                                                                  },
                                                              ]
                                                            : []),
                                                        ...(user.can_delete &&
                                                        user.is_active
                                                            ? [
                                                                  {
                                                                      key: 'deactivate',
                                                                      label: 'Nonaktifkan',
                                                                      icon: (
                                                                          <Ban className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--bad-bg)] text-[var(--bad)]',
                                                                      tone: 'danger' as const,
                                                                      dividerBefore:
                                                                          true,
                                                                      onClick:
                                                                          () =>
                                                                              setDeactivating(
                                                                                  user,
                                                                              ),
                                                                  },
                                                              ]
                                                            : []),
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </TableCard>
            </div>

            {detail && (
                <UserDetailDrawer
                    user={detail}
                    onClose={() => setDetail(null)}
                    onEdit={(user) => {
                        setDetail(null);
                        startEdit(user);
                    }}
                    onResetPassword={(user) => {
                        setDetail(null);
                        openResetForm(user);
                    }}
                    onDeactivate={(user) => {
                        setDetail(null);
                        setDeactivating(user);
                    }}
                    onActivate={(user) => activateUser(user)}
                />
            )}

            <FormDialog
                open={formOpen}
                size="form"
                title={
                    editing ? 'Form Ubah Akun Pengguna' : 'Form Pengguna Baru'
                }
                description="Lengkapi identitas akun, tentukan peran akses, lalu atur sandi dan statusnya."
                submitLabel={
                    editing ? 'Simpan Perubahan Akun' : 'Buat Akun Pengguna'
                }
                processing={form.processing}
                onClose={closeForm}
                onSubmit={submit}
                headerExtra={
                    <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                            <ShieldCheck className="h-4 w-4" />
                        </span>
                        <span>
                            <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                Peran
                            </span>
                            <span className="t-strong block text-xs font-bold">
                                {form.data.role
                                    ? roleLabel(form.data.role)
                                    : 'Belum dipilih'}
                            </span>
                        </span>
                    </div>
                }
                footerNote={
                    <span className="flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 shrink-0" />
                        Akun aktif:{' '}
                        <strong className="t-strong">
                            {editing
                                ? `${editing.name} (${editing.username})`
                                : form.data.username || 'Akun baru'}
                        </strong>
                    </span>
                }
            >
                <div className="space-y-4 sm:space-y-5">
                    {formError && (
                        <FormErrorSummary
                            errors={[formError]}
                            title="Akun belum dapat disimpan"
                        />
                    )}

                    <FormErrorSummary
                        errors={form.errors}
                        title="Periksa isian akun pengguna"
                    />

                    <FormGuide
                        title="Panduan singkat"
                        description="Tiga langkah: identitas akun, peran akses, lalu sandi dan status."
                        steps={[
                            {
                                title: 'Isi identitas akun',
                                description:
                                    'Username dipakai untuk login, email untuk notifikasi.',
                            },
                            {
                                title: 'Tentukan peran akses',
                                description:
                                    'Peran menentukan menu dan aksi yang boleh dibuka.',
                            },
                            {
                                title: editing
                                    ? 'Periksa status akun'
                                    : 'Atur sandi awal & status',
                                description: editing
                                    ? 'Akun nonaktif tidak bisa login; sandi diubah lewat tombol Reset sandi.'
                                    : 'Sandi baru wajib diganti pengguna saat login pertama.',
                            },
                        ]}
                        note="Perubahan peran dan status langsung berlaku pada akses berikutnya. Tindakan ini tercatat pada audit trail."
                    />

                    <FormSection
                        step={1}
                        title="Identitas Akun"
                        description="Isi nama tampilan serta kredensial login pengguna."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-6">
                                <Field
                                    label="Nama lengkap"
                                    htmlFor="user-name"
                                    required
                                    error={form.errors.name}
                                    hint="Nama ini tampil di daftar pengguna dan audit trail."
                                >
                                    <input
                                        id="user-name"
                                        className="input"
                                        placeholder="cth. Budi Santoso"
                                        value={form.data.name}
                                        aria-invalid={!!form.errors.name}
                                        aria-describedby={
                                            form.errors.name
                                                ? 'user-name-error'
                                                : undefined
                                        }
                                        onChange={(e) =>
                                            form.setData('name', e.target.value)
                                        }
                                    />
                                </Field>
                            </div>

                            <div className="md:col-span-6">
                                <Field
                                    label="Username"
                                    htmlFor="user-username"
                                    required
                                    error={form.errors.username}
                                    hint="Dipakai untuk login. Maksimal 50 karakter, tanpa spasi."
                                >
                                    <input
                                        id="user-username"
                                        className="input font-mono"
                                        placeholder="cth. budi.santoso"
                                        value={form.data.username}
                                        aria-invalid={!!form.errors.username}
                                        aria-describedby={
                                            form.errors.username
                                                ? 'user-username-error'
                                                : undefined
                                        }
                                        onChange={(e) =>
                                            form.setData(
                                                'username',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                            </div>

                            <div className="md:col-span-6">
                                <Field
                                    label="Email"
                                    htmlFor="user-email"
                                    required
                                    error={form.errors.email}
                                    hint="Dipakai untuk notifikasi dan pemulihan akun."
                                >
                                    <input
                                        id="user-email"
                                        type="email"
                                        className="input"
                                        placeholder="cth. budi@perusahaan.co.id"
                                        value={form.data.email}
                                        aria-invalid={!!form.errors.email}
                                        aria-describedby={
                                            form.errors.email
                                                ? 'user-email-error'
                                                : undefined
                                        }
                                        onChange={(e) =>
                                            form.setData(
                                                'email',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                            </div>
                        </div>
                    </FormSection>

                    <FormSection
                        step={2}
                        title="Peran & Akses"
                        description="Satu akun memakai satu peran utama yang menentukan menunya."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-6">
                                <Field
                                    label="Peran"
                                    htmlFor="user-role"
                                    required
                                    error={form.errors.role}
                                    hint="Peran langsung berlaku setelah akun disimpan."
                                >
                                    <SearchableSelect
                                        id="user-role"
                                        value={form.data.role}
                                        onChange={(value) =>
                                            form.setData('role', value)
                                        }
                                        options={roleOptions}
                                        placeholder="Pilih peran"
                                        searchPlaceholder="Cari peran atau cakupannya…"
                                        emptyMessage="Peran tidak ditemukan"
                                        clearable={false}
                                        invalid={!!form.errors.role}
                                        describedBy={
                                            form.errors.role
                                                ? 'user-role-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                            </div>
                            <div className="md:col-span-6">
                                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                                    <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                        Akibat perubahan peran
                                    </p>
                                    <p className="t-muted mt-1 text-[11px] leading-relaxed">
                                        Peran menentukan menu dan aksi yang
                                        dapat dibuka. Akun Direksi hanya dapat
                                        dikelola Super Admin, dan pengguna tidak
                                        dapat menurunkan perannya sendiri.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </FormSection>

                    <FormSection
                        step={3}
                        title={
                            editing
                                ? 'Sandi & Status Akun'
                                : 'Sandi Awal & Status'
                        }
                        description={
                            editing
                                ? 'Ubah status akses akun. Sandi diubah lewat tombol Reset sandi di daftar pengguna.'
                                : 'Tentukan sandi awal yang wajib diganti saat login pertama.'
                        }
                    >
                        {editing ? (
                            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                                <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                    Status akun
                                </p>
                                <label
                                    htmlFor="user-is-active"
                                    className="mt-1 flex cursor-pointer items-start gap-2.5"
                                >
                                    <input
                                        id="user-is-active"
                                        type="checkbox"
                                        className="mt-0.5"
                                        checked={form.data.is_active}
                                        onChange={(e) =>
                                            form.setData(
                                                'is_active',
                                                e.target.checked,
                                            )
                                        }
                                    />
                                    <span>
                                        <span className="t-strong block text-xs font-semibold">
                                            Akun aktif
                                        </span>
                                        <span className="t-muted mt-0.5 block text-[11px] leading-relaxed">
                                            Akun nonaktif tidak bisa login,
                                            tetapi riwayat pekerjaan dan
                                            absensinya tetap tersimpan.
                                        </span>
                                    </span>
                                </label>
                            </div>
                        ) : (
                            <div className="grid gap-4 md:grid-cols-12">
                                <div className="md:col-span-6">
                                    <Field
                                        label="Sandi awal"
                                        htmlFor="user-password"
                                        required
                                        error={form.errors.password}
                                        hint="Minimal 8 karakter, kombinasi huruf besar, huruf kecil, dan angka."
                                    >
                                        <input
                                            id="user-password"
                                            type="password"
                                            className="input"
                                            autoComplete="new-password"
                                            placeholder="Minimal 8 karakter, ada huruf besar, kecil & angka"
                                            value={form.data.password}
                                            aria-invalid={
                                                !!form.errors.password
                                            }
                                            aria-describedby={
                                                form.errors.password
                                                    ? 'user-password-error'
                                                    : undefined
                                            }
                                            onChange={(e) =>
                                                form.setData(
                                                    'password',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                </div>

                                <div className="md:col-span-6">
                                    <Field
                                        label="Ulangi sandi awal"
                                        htmlFor="user-password-confirmation"
                                        required
                                        error={
                                            form.errors.password_confirmation
                                        }
                                        hint="Ketik ulang sandi yang sama untuk menghindari salah ketik."
                                    >
                                        <input
                                            id="user-password-confirmation"
                                            type="password"
                                            className="input"
                                            autoComplete="new-password"
                                            placeholder="Ketik ulang sandi awal yang sama"
                                            value={
                                                form.data.password_confirmation
                                            }
                                            aria-invalid={
                                                !!form.errors
                                                    .password_confirmation
                                            }
                                            aria-describedby={
                                                form.errors
                                                    .password_confirmation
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
                                </div>

                                <div className="md:col-span-12">
                                    <p className="flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[11px] leading-relaxed text-[var(--text-2)]">
                                        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                        Pengguna wajib mengganti sandi ini saat
                                        login pertama. Sampaikan sandi awal
                                        lewat jalur pribadi, bukan grup.
                                    </p>
                                </div>
                            </div>
                        )}
                    </FormSection>
                </div>
            </FormDialog>

            <FormDialog
                open={resetTarget !== null}
                size="sm"
                title="Form Reset Sandi Pengguna"
                description={
                    resetTarget
                        ? `Tetapkan sandi baru untuk ${resetTarget.name} (${resetTarget.username}). Sandi lama langsung tidak berlaku.`
                        : undefined
                }
                submitLabel="Reset Sandi"
                processing={resetting || resetForm.processing}
                onClose={closeResetForm}
                onSubmit={submitResetPassword}
                footerNote={
                    resetTarget ? (
                        <span className="flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5 shrink-0" />
                            Akun:{' '}
                            <strong className="t-strong">
                                {resetTarget.name} ({resetTarget.username})
                            </strong>
                        </span>
                    ) : undefined
                }
            >
                <div className="space-y-4">
                    {resetError && (
                        <FormErrorSummary
                            errors={[resetError]}
                            title="Sandi belum dapat direset"
                        />
                    )}

                    <FormErrorSummary
                        errors={resetForm.errors}
                        title="Periksa isian sandi"
                    />

                    <FormGuide
                        title="Panduan reset sandi"
                        description="Dua langkah singkat: isi sandi baru, lalu ketik ulang untuk memastikan tidak ada salah ketik."
                        steps={[
                            {
                                title: 'Isi sandi baru',
                                description:
                                    'Minimal 8 karakter, kombinasi huruf besar, huruf kecil, dan angka.',
                            },
                            {
                                title: 'Ulangi sandi baru',
                                description:
                                    'Harus sama persis dengan sandi baru di kolom sebelumnya.',
                            },
                        ]}
                        note="Setelah direset, pengguna wajib mengganti sandi saat login berikutnya dan penghitung gagal login dibersihkan."
                    />

                    <Field
                        label="Sandi baru"
                        htmlFor="reset-password"
                        required
                        error={resetForm.errors.password}
                        hint="Minimal 8 karakter, kombinasi huruf besar, huruf kecil, dan angka."
                    >
                        <input
                            id="reset-password"
                            type="password"
                            className="input"
                            autoComplete="new-password"
                            placeholder="Minimal 8 karakter, ada huruf besar, kecil & angka"
                            value={resetForm.data.password}
                            aria-invalid={!!resetForm.errors.password}
                            aria-describedby={
                                resetForm.errors.password
                                    ? 'reset-password-error'
                                    : undefined
                            }
                            onChange={(e) =>
                                resetForm.setData('password', e.target.value)
                            }
                        />
                    </Field>

                    <Field
                        label="Ulangi sandi baru"
                        htmlFor="reset-password-confirmation"
                        required
                        error={resetForm.errors.password_confirmation}
                        hint="Ketik ulang sandi yang sama untuk menghindari salah ketik."
                    >
                        <input
                            id="reset-password-confirmation"
                            type="password"
                            className="input"
                            autoComplete="new-password"
                            placeholder="Ketik ulang sandi baru yang sama"
                            value={resetForm.data.password_confirmation}
                            aria-invalid={
                                !!resetForm.errors.password_confirmation
                            }
                            aria-describedby={
                                resetForm.errors.password_confirmation
                                    ? 'reset-password-confirmation-error'
                                    : undefined
                            }
                            onChange={(e) =>
                                resetForm.setData(
                                    'password_confirmation',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>

                    <p className="flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[11px] leading-relaxed text-[var(--text-2)]">
                        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        Setelah direset, pengguna wajib mengganti sandi saat
                        login berikutnya dan penghitung gagal login dibersihkan.
                    </p>
                </div>
            </FormDialog>

            <ConfirmDialog
                open={deactivating !== null}
                title="Nonaktifkan pengguna?"
                description={
                    deactivating
                        ? `${deactivating.name} (${deactivating.username} · ${roleLabel(
                              deactivating.roles[0] ?? 'TANPA PERAN',
                          )}) tidak akan bisa login sampai diaktifkan ulang. Riwayat tetap tersimpan.`
                        : undefined
                }
                confirmLabel="Nonaktifkan Akun"
                tone="danger"
                processing={deleting}
                onConfirm={confirmDeactivate}
                onClose={() => {
                    if (!deleting) setDeactivating(null);
                }}
            />
        </AuthenticatedLayout>
    );
}
