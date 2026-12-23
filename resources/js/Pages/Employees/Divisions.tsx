import ActionMenu from '@/Components/ui/ActionMenu';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import { FilterCheck } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import StatCard from '@/Components/ui/StatCard';
import TableCard from '@/Components/ui/TableCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePagination } from '@/lib/usePagination';
import {
    DivisionDetailDrawer,
    type MasterEmployee,
} from './Partials/MasterDetailDrawers';
import MasterPageTabs from './Partials/MasterPageTabs';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Ban,
    Building2,
    CheckCircle2,
    Eye,
    Pencil,
    Plus,
    Trash2,
    Users,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Division = { id: number; code: string; name: string; is_active: boolean };

export default function EmployeeDivisionMaster({
    divisions,
    employees,
}: {
    divisions: Division[];
    employees: MasterEmployee[];
}) {
    const [editingDivision, setEditingDivision] = useState<Division | null>(
        null,
    );
    const [divisionOpen, setDivisionOpen] = useState(false);
    const [divisionToDelete, setDivisionToDelete] = useState<Division | null>(
        null,
    );
    const [detail, setDetail] = useState<Division | null>(null);
    const [openRowId, setOpenRowId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [query, setQuery] = useState('');
    const [activeOnly, setActiveOnly] = useState(false);

    const divisionForm = useForm({ code: '', name: '', is_active: true });

    const debouncedQuery = useDebouncedValue(query);
    const filteredDivisions = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return divisions.filter((division) => {
            if (
                needle &&
                ![division.code, division.name].some((value) =>
                    value.toLowerCase().includes(needle),
                )
            ) {
                return false;
            }
            if (activeOnly && !division.is_active) return false;

            return true;
        });
    }, [divisions, debouncedQuery, activeOnly]);
    const divisionPagination = usePagination(filteredDivisions);

    const activeDivisionCount = useMemo(
        () => divisions.filter((division) => division.is_active).length,
        [divisions],
    );
    const inactiveDivisionCount = divisions.length - activeDivisionCount;
    const activeDivisionCounts = useMemo(() => {
        const counts = new Map<number, number>();

        employees.forEach((employee) => {
            if (employee.is_active && employee.division_id) {
                counts.set(
                    employee.division_id,
                    (counts.get(employee.division_id) ?? 0) + 1,
                );
            }
        });

        return counts;
    }, [employees]);
    const activeEmployeeCount = useMemo(
        () =>
            employees.filter(
                (employee) => employee.is_active && employee.division_id,
            ).length,
        [employees],
    );

    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            tone: 'neutral',
            onClear: () => setQuery(''),
        });
    }
    if (activeOnly) {
        filterChips.push({
            key: 'status',
            label: 'Status: Hanya yang aktif',
            tone: 'ok',
            onClear: () => setActiveOnly(false),
        });
    }

    const resetFilters = () => {
        setQuery('');
        setActiveOnly(false);
    };

    const isRowSelected = (id: number) =>
        detail?.id === id || openRowId === id;

    const menuOpenChange = (id: number) => (open: boolean) =>
        setOpenRowId((current) => {
            if (open) return id;

            return current === id ? null : current;
        });

    const closeDivisionForm = () => {
        setDivisionOpen(false);
        setEditingDivision(null);
        divisionForm.reset();
    };

    const openCreateDivision = () => {
        setEditingDivision(null);
        divisionForm.reset();
        setDivisionOpen(true);
    };

    const startEditDivision = (division: Division) => {
        setEditingDivision(division);
        divisionForm.setData({
            code: division.code,
            name: division.name,
            is_active: division.is_active,
        });
        setDivisionOpen(true);
    };

    const submitDivision = (event: FormEvent) => {
        event.preventDefault();
        if (editingDivision) {
            divisionForm.put(
                route('employees.master.divisions.update', editingDivision.id),
                {
                    onSuccess: () => {
                        setEditingDivision(null);
                        setDivisionOpen(false);
                        divisionForm.reset();
                    },
                },
            );

            return;
        }
        divisionForm.post(route('employees.master.divisions.store'), {
            onSuccess: () => {
                setDivisionOpen(false);
                divisionForm.reset();
            },
        });
    };

    const confirmDeleteDivision = () => {
        if (!divisionToDelete) return;
        router.delete(
            route('employees.master.divisions.destroy', divisionToDelete.id),
            {
                preserveScroll: true,
                onStart: () => setDeleting(true),
                onFinish: () => {
                    setDeleting(false);
                    setDivisionToDelete(null);
                },
            },
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Divisi" />

            <PageHeader
                title="Divisi"
                subtitle="Kelola unit kerja beserta jumlah pegawai aktif yang ditempatkan di dalamnya."
                breadcrumb={[
                    { label: 'SDM' },
                    { label: 'Master HR' },
                    { label: 'Divisi' },
                ]}
                actions={
                    <>
                        <span className="chip chip-brand">
                            {divisions.length} divisi
                        </span>
                        <span className="chip chip-ok">
                            {activeDivisionCount} aktif
                        </span>
                        <button
                            type="button"
                            className="btn btn-ink btn-sm"
                            onClick={openCreateDivision}
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Tambah Divisi
                        </button>
                    </>
                }
            />

            <MasterPageTabs active="divisions" />

            <KpiGrid>
                <StatCard
                    label="Total divisi"
                    value={<CountUp value={divisions.length} />}
                    icon={Building2}
                    tone="brand"
                    hint="unit kerja tercatat"
                />
                <StatCard
                    label="Divisi aktif"
                    value={<CountUp value={activeDivisionCount} />}
                    icon={CheckCircle2}
                    tone="ok"
                    hint="siap ditempati pegawai"
                />
                <StatCard
                    label="Divisi nonaktif"
                    value={<CountUp value={inactiveDivisionCount} />}
                    icon={Ban}
                    tone="warn"
                    hint="tetap tersimpan sebagai riwayat"
                />
                <StatCard
                    label="Pegawai aktif"
                    value={<CountUp value={activeEmployeeCount} />}
                    icon={Users}
                    tone="info"
                    hint="terhubung ke divisi"
                />
            </KpiGrid>

            <div className="mt-5 flex flex-col gap-5">
                <FilterCard
                    title="Filter Divisi"
                    description="Saring daftar divisi berdasarkan kode, nama, atau status aktifnya."
                    summary={`${filteredDivisions.length} dari ${divisions.length} divisi`}
                    chips={filterChips}
                    emptyText="Menampilkan semua divisi."
                    search={
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari kode atau nama divisi…"
                            label="Cari divisi"
                        />
                    }
                    quick={
                        <FilterCheck
                            label="Hanya yang aktif"
                            checked={activeOnly}
                            onChange={setActiveOnly}
                        />
                    }
                    onReset={resetFilters}
                />

                <TableCard
                    title="Daftar Divisi"
                    description={`${filteredDivisions.length} dari ${divisions.length} divisi`}
                    hint="Klik baris atau ikon ⋯ di kolom Aksi untuk membuka drawer detail."
                    footer={
                        <TablePagination
                            page={divisionPagination.page}
                            pageCount={divisionPagination.pageCount}
                            total={divisionPagination.total}
                            perPage={divisionPagination.perPage}
                            start={divisionPagination.start}
                            onPageChange={divisionPagination.setPage}
                            onPerPageChange={divisionPagination.setPerPage}
                            label="divisi"
                        />
                    }
                >
                    {filteredDivisions.length === 0 ? (
                        <EmptyState
                            icon={Building2}
                            title="Belum ada divisi"
                            description="Tambahkan divisi pertama lewat tombol Tambah Divisi."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data table-refined">
                                <thead>
                                    <tr>
                                        <th scope="col">Divisi</th>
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
                                    {divisionPagination.paged.map(
                                        (division) => (
                                            <tr
                                                key={division.id}
                                                onClick={() =>
                                                    setDetail(division)
                                                }
                                                className={`cursor-pointer ${
                                                    isRowSelected(division.id)
                                                        ? 'is-selected'
                                                        : ''
                                                }`}
                                            >
                                                <td className="whitespace-nowrap">
                                                    <div className="flex items-center gap-2.5">
                                                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-2)]">
                                                            <Building2 className="h-3.5 w-3.5" />
                                                        </span>
                                                        <span>
                                                            <span className="t-strong block font-semibold">
                                                                {division.name}
                                                            </span>
                                                            <span className="t-muted num block text-[11px]">
                                                                Kode{' '}
                                                                {division.code}
                                                            </span>
                                                        </span>
                                                    </div>
                                                </td>
                                                <td>
                                                    <span
                                                        className={
                                                            division.is_active
                                                                ? 'status status-ok'
                                                                : 'status status-muted'
                                                        }
                                                    >
                                                        <span className="dot" />
                                                        {division.is_active
                                                            ? 'Aktif'
                                                            : 'Nonaktif'}
                                                    </span>
                                                </td>
                                                <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                                    {activeDivisionCounts.get(
                                                        division.id,
                                                    ) ?? 0}
                                                </td>
                                                <td
                                                    className="text-right"
                                                    onClick={(event) =>
                                                        event.stopPropagation()
                                                    }
                                                >
                                                    <ActionMenu
                                                        ariaLabel={`Aksi divisi ${division.name}`}
                                                        headerMeta={
                                                            division.code
                                                        }
                                                        onOpenChange={menuOpenChange(
                                                            division.id,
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
                                                                        division,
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
                                                                    startEditDivision(
                                                                        division,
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
                                                                    setDivisionToDelete(
                                                                        division,
                                                                    ),
                                                            },
                                                        ]}
                                                    />
                                                </td>
                                            </tr>
                                        ),
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </TableCard>
            </div>

            <FormDialog
                open={divisionOpen}
                title={
                    editingDivision
                        ? `Form Ubah Divisi ${editingDivision.code}`
                        : 'Form Tambah Divisi'
                }
                description="Divisi mengelompokkan jabatan dan pegawai. Kode singkat dipakai pada laporan dan rekap."
                submitLabel={
                    editingDivision ? 'Simpan Divisi' : 'Tambah Divisi'
                }
                processing={divisionForm.processing}
                onClose={closeDivisionForm}
                onSubmit={submitDivision}
            >
                <div className="space-y-4">
                    <FormErrorSummary
                        errors={divisionForm.errors}
                        title="Divisi belum dapat disimpan"
                        description="Perbaiki isian yang ditandai, lalu simpan ulang."
                    />

                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field
                            label="Kode divisi"
                            htmlFor="division-code"
                            error={divisionForm.errors.code}
                            required
                            hint="Kode unik, maks 20 karakter. Contoh: PRD."
                        >
                            <input
                                id="division-code"
                                className="input"
                                placeholder="cth. PRD"
                                value={divisionForm.data.code}
                                onChange={(e) =>
                                    divisionForm.setData('code', e.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="Nama divisi"
                            htmlFor="division-name"
                            error={divisionForm.errors.name}
                            required
                            hint="Nama lengkap unit kerja. Contoh: Produksi."
                        >
                            <input
                                id="division-name"
                                className="input"
                                placeholder="cth. Produksi"
                                value={divisionForm.data.name}
                                onChange={(e) =>
                                    divisionForm.setData('name', e.target.value)
                                }
                            />
                        </Field>
                    </div>

                    <label className="flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs">
                        <input
                            type="checkbox"
                            className="mt-0.5"
                            checked={divisionForm.data.is_active}
                            onChange={(e) =>
                                divisionForm.setData(
                                    'is_active',
                                    e.target.checked,
                                )
                            }
                        />
                        <span>
                            <span className="t-strong block font-semibold">
                                Divisi aktif
                            </span>
                            <span className="t-muted block text-[11px]">
                                Divisi nonaktif tidak muncul saat menambah
                                jabatan atau pegawai, tetapi data lama tetap
                                tersimpan.
                            </span>
                        </span>
                    </label>
                </div>
            </FormDialog>

            {detail && (
                <DivisionDetailDrawer
                    division={detail}
                    employees={employees}
                    onClose={() => setDetail(null)}
                    onEdit={(division) => {
                        setDetail(null);
                        startEditDivision(division);
                    }}
                />
            )}

            <ConfirmDialog
                open={divisionToDelete !== null}
                title="Hapus divisi?"
                description={
                    divisionToDelete
                        ? `divisi “${divisionToDelete.name}” akan dihapus permanen. Data yang masih dipakai tidak dapat dihapus.`
                        : undefined
                }
                confirmLabel="Hapus Data"
                tone="danger"
                processing={deleting}
                onConfirm={confirmDeleteDivision}
                onClose={() => setDivisionToDelete(null)}
            />
        </AuthenticatedLayout>
    );
}
