import ActionMenu from '@/Components/ui/ActionMenu';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import { FilterCheck, FilterSelect } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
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
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Award,
    Briefcase,
    Building2,
    CheckCircle2,
    Eye,
    Pencil,
    Plus,
    Trash2,
    Users,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
    JobRoleDetailDrawer,
    type MasterEmployee,
} from './Partials/MasterDetailDrawers';
import MasterPageTabs from './Partials/MasterPageTabs';

type Division = { id: number; code: string; name: string; is_active: boolean };

type JobRole = {
    id: number;
    name: string;
    position_level: string;
    division?: { name: string };
    description?: string;
    is_active: boolean;
};

export default function JobRoles({
    jobRoles,
    divisions,
    employees,
}: {
    jobRoles: JobRole[];
    divisions: Division[];
    employees: MasterEmployee[];
}) {
    const [query, setQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState('');
    const [roleDivisionFilter, setRoleDivisionFilter] = useState('');
    const [editingRole, setEditingRole] = useState<JobRole | null>(null);
    const [roleOpen, setRoleOpen] = useState(false);
    const [detailRole, setDetailRole] = useState<JobRole | null>(null);
    const [roleToDelete, setRoleToDelete] = useState<JobRole | null>(null);
    const [openRowId, setOpenRowId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);

    const debouncedQuery = useDebouncedValue(query);

    const roleForm = useForm({
        name: '',
        division_id: String(divisions[0]?.id ?? ''),
        position_level: 'STAFF',
        description: '',
        is_active: true,
    });

    const filteredRoles = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return jobRoles.filter((role) => {
            if (
                needle &&
                ![role.name, role.division?.name]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(needle),
                    )
            ) {
                return false;
            }
            if (activeFilter === '1' && !role.is_active) return false;
            if (activeFilter === '0' && role.is_active) return false;
            if (
                roleDivisionFilter &&
                role.division?.name !== roleDivisionFilter
            ) {
                return false;
            }

            return true;
        });
    }, [jobRoles, debouncedQuery, activeFilter, roleDivisionFilter]);

    const pagination = usePagination(filteredRoles);

    const activeRoleCounts = useMemo(() => {
        const counts = new Map<number, number>();
        employees.forEach((employee) => {
            if (employee.is_active) {
                counts.set(
                    employee.job_role_id,
                    (counts.get(employee.job_role_id) ?? 0) + 1,
                );
            }
        });

        return counts;
    }, [employees]);

    const activeRoleTotal = useMemo(
        () => jobRoles.filter((role) => role.is_active).length,
        [jobRoles],
    );
    const supervisorRoleTotal = useMemo(
        () =>
            jobRoles.filter((role) => role.position_level === 'PJ_SPV').length,
        [jobRoles],
    );
    const activeEmployeeTotal = useMemo(() => {
        const roleIds = new Set(jobRoles.map((role) => role.id));

        return employees.filter(
            (employee) =>
                employee.is_active && roleIds.has(employee.job_role_id),
        ).length;
    }, [employees, jobRoles]);

    const divisionOptions: SearchableSelectOption[] = useMemo(
        () =>
            divisions.map((division) => ({
                value: String(division.id),
                label: division.name,
                description: `Kode ${division.code}`,
                meta: division.is_active ? 'Aktif' : 'Nonaktif',
                group: division.is_active ? 'Divisi aktif' : 'Divisi nonaktif',
            })),
        [divisions],
    );

    const activeAdvancedFilters = roleDivisionFilter ? 1 : 0;

    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            tone: 'neutral',
            onClear: () => setQuery(''),
        });
    }
    if (activeFilter) {
        filterChips.push({
            key: 'status',
            label: `Status: ${activeFilter === '1' ? 'Aktif' : 'Nonaktif'}`,
            tone: 'ok',
            onClear: () => setActiveFilter(''),
        });
    }
    if (roleDivisionFilter) {
        filterChips.push({
            key: 'role-division',
            label: `Divisi: ${roleDivisionFilter}`,
            tone: 'violet',
            onClear: () => setRoleDivisionFilter(''),
        });
    }

    const resetFilters = () => {
        setQuery('');
        setActiveFilter('');
        setRoleDivisionFilter('');
    };

    const resetAdvancedFilters = () => {
        setRoleDivisionFilter('');
    };

    const closeRoleForm = () => {
        setRoleOpen(false);
        setEditingRole(null);
        roleForm.reset();
    };

    const openCreateRole = () => {
        setEditingRole(null);
        roleForm.reset();
        setRoleOpen(true);
    };

    const startEditRole = (role: JobRole) => {
        setEditingRole(role);
        roleForm.setData({
            name: role.name,
            division_id: String(
                role.division?.name
                    ? (divisions.find(
                          (division) => division.name === role.division?.name,
                      )?.id ?? '')
                    : '',
            ),
            position_level: role.position_level,
            description: role.description ?? '',
            is_active: role.is_active,
        });
        setRoleOpen(true);
    };

    const submitRole = (event: FormEvent) => {
        event.preventDefault();
        if (editingRole) {
            roleForm.put(
                route('employees.master.job-roles.update', editingRole.id),
                {
                    onSuccess: () => {
                        setEditingRole(null);
                        setRoleOpen(false);
                        roleForm.reset();
                    },
                },
            );

            return;
        }
        roleForm.post(route('employees.master.job-roles.store'), {
            onSuccess: () => {
                setRoleOpen(false);
                roleForm.reset();
            },
        });
    };

    const confirmDeleteRole = () => {
        if (!roleToDelete) return;

        router.delete(
            route('employees.master.job-roles.destroy', roleToDelete.id),
            {
                preserveScroll: true,
                onStart: () => setDeleting(true),
                onFinish: () => {
                    setDeleting(false);
                    setRoleToDelete(null);
                },
            },
        );
    };

    const isRowSelected = (id: number) =>
        detailRole?.id === id || openRowId === id;

    const menuOpenChange = (id: number) => (open: boolean) =>
        setOpenRowId((current) =>
            open ? id : current === id ? null : current,
        );

    return (
        <AuthenticatedLayout>
            <Head title="Jabatan" />

            <PageHeader
                title="Jabatan"
                subtitle="Posisi beserta divisi, tingkat, dan pegawai aktif yang memakainya."
                breadcrumb={[
                    { label: 'SDM' },
                    { label: 'Master HR', href: route('employees.master') },
                    { label: 'Jabatan' },
                ]}
                actions={
                    <>
                        <span className="chip chip-brand">
                            {jobRoles.length} jabatan
                        </span>
                        <span className="chip chip-neutral">
                            {activeRoleTotal} aktif
                        </span>
                        <button
                            type="button"
                            className="btn btn-ink btn-sm"
                            onClick={openCreateRole}
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Tambah Jabatan
                        </button>
                    </>
                }
            />

            <MasterPageTabs active="job-roles" />

            <div className="flex flex-col gap-5">
                <KpiGrid>
                    <StatCard
                        label="Total jabatan"
                        value={<CountUp value={jobRoles.length} />}
                        icon={Briefcase}
                        tone="brand"
                        hint="jabatan terdaftar"
                    />
                    <StatCard
                        label="Jabatan aktif"
                        value={<CountUp value={activeRoleTotal} />}
                        icon={CheckCircle2}
                        tone="ok"
                        hint={`${jobRoles.length - activeRoleTotal} nonaktif`}
                    />
                    <StatCard
                        label="PJ / SPV"
                        value={<CountUp value={supervisorRoleTotal} />}
                        icon={Award}
                        tone="info"
                        hint="tingkat PJ / SPV"
                    />
                    <StatCard
                        label="Pegawai aktif"
                        value={<CountUp value={activeEmployeeTotal} />}
                        icon={Users}
                        tone="violet"
                        hint="terdaftar pada jabatan"
                    />
                </KpiGrid>

                <FilterCard
                    title="Filter Jabatan"
                    description="Saring daftar jabatan berdasarkan nama, divisi, dan status aktifnya."
                    summary={`${filteredRoles.length} dari ${jobRoles.length} jabatan`}
                    chips={filterChips}
                    emptyText="Menampilkan seluruh jabatan terdaftar."
                    search={
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari nama jabatan atau divisi…"
                            label="Cari jabatan"
                        />
                    }
                    quick={
                        <FilterCheck
                            label="Hanya yang aktif"
                            checked={activeFilter === '1'}
                            onChange={(checked) =>
                                setActiveFilter(checked ? '1' : '')
                            }
                            icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        />
                    }
                    advancedActiveCount={activeAdvancedFilters}
                    onClearAdvanced={resetAdvancedFilters}
                    onReset={resetFilters}
                    advanced={
                        <FilterSelect
                            label="Divisi"
                            value={roleDivisionFilter}
                            onChange={setRoleDivisionFilter}
                            allLabel="Semua divisi"
                            icon={
                                <Building2 className="h-3.5 w-3.5 text-[var(--violet)]" />
                            }
                            options={divisions.map((division) => ({
                                value: division.name,
                                label: division.name,
                            }))}
                        />
                    }
                />

                <TableCard
                    title="Daftar Jabatan"
                    description={`${filteredRoles.length} dari ${jobRoles.length} jabatan`}
                    hint="Klik baris atau ikon ⋯ di kolom Aksi untuk membuka drawer detail."
                    footer={
                        <TablePagination
                            page={pagination.page}
                            pageCount={pagination.pageCount}
                            total={pagination.total}
                            perPage={pagination.perPage}
                            start={pagination.start}
                            onPageChange={pagination.setPage}
                            onPerPageChange={pagination.setPerPage}
                            label="jabatan"
                        />
                    }
                >
                    {filteredRoles.length === 0 ? (
                        <EmptyState
                            icon={Briefcase}
                            title="Jabatan tidak ditemukan"
                            description="Ubah kata kunci atau bersihkan filter, lalu tambahkan jabatan baru bila belum ada."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data table-refined">
                                <thead>
                                    <tr>
                                        <th scope="col">Jabatan</th>
                                        <th scope="col">Tingkat</th>
                                        <th scope="col">Status</th>
                                        <th scope="col" className="text-right">
                                            Pegawai aktif
                                        </th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pagination.paged.map((role) => (
                                        <tr
                                            key={role.id}
                                            onClick={() => setDetailRole(role)}
                                            className={`cursor-pointer ${
                                                isRowSelected(role.id)
                                                    ? 'is-selected'
                                                    : ''
                                            }`}
                                        >
                                            <td className="whitespace-nowrap">
                                                <div className="flex items-center gap-2.5">
                                                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-2)]">
                                                        <Briefcase className="h-3.5 w-3.5" />
                                                    </span>
                                                    <span>
                                                        <span className="t-strong block font-semibold">
                                                            {role.name}
                                                        </span>
                                                        <span className="t-muted block text-[11px]">
                                                            {role.division
                                                                ?.name ??
                                                                'Tanpa divisi'}
                                                        </span>
                                                    </span>
                                                </div>
                                            </td>
                                            <td>
                                                <span className="chip chip-neutral">
                                                    {role.position_level ===
                                                    'PJ_SPV'
                                                        ? 'PJ/SPV'
                                                        : 'Staf'}
                                                </span>
                                            </td>
                                            <td>
                                                <span
                                                    className={
                                                        role.is_active
                                                            ? 'status status-ok'
                                                            : 'status status-muted'
                                                    }
                                                >
                                                    <span className="dot" />
                                                    {role.is_active
                                                        ? 'Aktif'
                                                        : 'Nonaktif'}
                                                </span>
                                            </td>
                                            <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                                {activeRoleCounts.get(
                                                    role.id,
                                                ) ?? 0}
                                            </td>
                                            <td
                                                className="text-right"
                                                onClick={(event) =>
                                                    event.stopPropagation()
                                                }
                                            >
                                                <ActionMenu
                                                    ariaLabel={`Aksi jabatan ${role.name}`}
                                                    headerMeta={
                                                        role.division?.name ??
                                                        'Tanpa divisi'
                                                    }
                                                    onOpenChange={menuOpenChange(
                                                        role.id,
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
                                                                setDetailRole(
                                                                    role,
                                                                ),
                                                        },
                                                        {
                                                            key: 'edit',
                                                            label: 'Ubah',
                                                            icon: (
                                                                <Pencil className="h-3.5 w-3.5" />
                                                            ),
                                                            iconClass:
                                                                'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                            onClick: () =>
                                                                startEditRole(
                                                                    role,
                                                                ),
                                                        },
                                                        {
                                                            key: 'delete',
                                                            label: 'Hapus',
                                                            icon: (
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                            ),
                                                            iconClass:
                                                                'bg-[var(--bad-bg)] text-[var(--bad)]',
                                                            tone: 'danger' as const,
                                                            dividerBefore: true,
                                                            onClick: () =>
                                                                setRoleToDelete(
                                                                    role,
                                                                ),
                                                        },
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

            <FormDialog
                open={roleOpen}
                title={
                    editingRole
                        ? `Form Ubah Jabatan ${editingRole.name}`
                        : 'Form Tambah Jabatan'
                }
                description="Jabatan menempel pada satu divisi dan menentukan tingkat (PJ/SPV atau staf)."
                submitLabel={editingRole ? 'Simpan Jabatan' : 'Tambah Jabatan'}
                processing={roleForm.processing}
                onClose={closeRoleForm}
                onSubmit={submitRole}
            >
                <div className="space-y-4">
                    <FormErrorSummary
                        errors={roleForm.errors}
                        title="Jabatan belum dapat disimpan"
                        description="Perbaiki isian yang ditandai, lalu simpan ulang."
                    />

                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field
                            label="Nama jabatan"
                            htmlFor="role-name"
                            error={roleForm.errors.name}
                            required
                            hint="Nama unik, maks 100 karakter. Contoh: Operator Jahit."
                            className="sm:col-span-2"
                        >
                            <input
                                id="role-name"
                                className="input"
                                placeholder="cth. Operator Jahit"
                                value={roleForm.data.name}
                                onChange={(e) =>
                                    roleForm.setData('name', e.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="Divisi"
                            htmlFor="role-division"
                            error={roleForm.errors.division_id}
                            required
                            hint="Menentukan penempatan pegawai yang memakai jabatan ini."
                        >
                            <SearchableSelect
                                id="role-division"
                                value={roleForm.data.division_id}
                                onChange={(value) =>
                                    roleForm.setData('division_id', value)
                                }
                                options={divisionOptions}
                                placeholder="Pilih divisi"
                                searchPlaceholder="Cari nama atau kode divisi…"
                                emptyMessage="Divisi tidak ditemukan"
                                clearable={false}
                                invalid={!!roleForm.errors.division_id}
                                describedBy={
                                    roleForm.errors.division_id
                                        ? 'role-division-error'
                                        : undefined
                                }
                            />
                        </Field>
                        <Field
                            label="Tingkat jabatan"
                            htmlFor="role-level"
                            error={roleForm.errors.position_level}
                            required
                            hint="PJ/SPV dihitung sebagai supervisor pada KPI pegawai."
                        >
                            <select
                                id="role-level"
                                className="select"
                                value={roleForm.data.position_level}
                                onChange={(e) =>
                                    roleForm.setData(
                                        'position_level',
                                        e.target.value,
                                    )
                                }
                            >
                                <option value="PJ_SPV">PJ/SPV</option>
                                <option value="STAFF">Staf</option>
                            </select>
                        </Field>
                        <Field
                            label="Deskripsi jabatan"
                            htmlFor="role-description"
                            error={roleForm.errors.description}
                            optional
                            hint="Tugas utama jabatan ini, boleh dikosongkan."
                            className="sm:col-span-2"
                        >
                            <textarea
                                id="role-description"
                                rows={2}
                                className="input"
                                placeholder="cth. Menjahit panel sesuai target SPK"
                                value={roleForm.data.description}
                                onChange={(e) =>
                                    roleForm.setData(
                                        'description',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                    </div>

                    <label className="flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs">
                        <input
                            type="checkbox"
                            className="mt-0.5"
                            checked={roleForm.data.is_active}
                            onChange={(e) =>
                                roleForm.setData('is_active', e.target.checked)
                            }
                        />
                        <span>
                            <span className="t-strong block font-semibold">
                                Jabatan aktif
                            </span>
                            <span className="t-muted block text-[11px]">
                                Jabatan nonaktif tidak ditawarkan saat menambah
                                atau mengubah pegawai. Pegawai yang sudah
                                memakainya tidak berubah.
                            </span>
                        </span>
                    </label>
                </div>
            </FormDialog>

            {detailRole && (
                <JobRoleDetailDrawer
                    role={detailRole}
                    employees={employees}
                    onClose={() => setDetailRole(null)}
                    onEdit={(role) => {
                        setDetailRole(null);
                        startEditRole(role);
                    }}
                />
            )}

            <ConfirmDialog
                open={roleToDelete !== null}
                title="Hapus jabatan?"
                description={
                    roleToDelete
                        ? `jabatan “${roleToDelete.name}” akan dihapus permanen. Data yang masih dipakai tidak dapat dihapus.`
                        : undefined
                }
                confirmLabel="Hapus Jabatan"
                tone="danger"
                processing={deleting}
                onConfirm={confirmDeleteRole}
                onClose={() => setRoleToDelete(null)}
            />
        </AuthenticatedLayout>
    );
}
