import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FormDialog from '@/Components/ui/FormDialog';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import SectionHeader from '@/Components/ui/SectionHeader';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { number, rupiah } from '@/lib/format';
import { Head, useForm } from '@inertiajs/react';
import { AlertTriangle, Plus, Sliders } from 'lucide-react';
import { FormEvent, useState } from 'react';

type Config = {
    id: number;
    config_key: string;
    config_value: number;
    value_type: string;
    effective_date: string;
    description?: string;
};

type Penalty = {
    id: number;
    violation_code: string;
    violation_name: string;
    applies_to: string;
    point_value: number;
    effective_date: string;
};

const configValue = (config: Config) =>
    config.value_type === 'MONEY'
        ? rupiah(config.config_value)
        : number(config.config_value);

const appliesToLabel = (value: string) =>
    value.charAt(0).toUpperCase() +
    value.slice(1).toLowerCase().replaceAll('_', ' ');

export default function PayrollConfigIndex({
    configs,
    penalties,
}: {
    configs: Config[];
    penalties: Penalty[];
}) {
    const [configOpen, setConfigOpen] = useState(false);
    const [penaltyOpen, setPenaltyOpen] = useState(false);
    const configForm = useForm({
        config_key: 'attendance_allowance_daily',
        config_value: '',
        value_type: 'MONEY',
        effective_date: today(),
        description: '',
    });
    const penaltyForm = useForm({
        violation_code: 'TL1',
        violation_name: '',
        applies_to: 'KETERLAMBATAN',
        point_value: '1',
        affects_attendance_allowance: false,
        effective_date: today(),
        description: '',
    });

    const closeConfigForm = () => {
        setConfigOpen(false);
        configForm.reset();
    };

    const closePenaltyForm = () => {
        setPenaltyOpen(false);
        penaltyForm.reset();
    };

    const openConfigForm = () => {
        configForm.reset();
        setConfigOpen(true);
    };

    const openPenaltyForm = () => {
        penaltyForm.reset();
        setPenaltyOpen(true);
    };

    const submitConfig = (event: FormEvent) => {
        event.preventDefault();
        configForm.post(route('payroll.config.store'), {
            onSuccess: () => {
                setConfigOpen(false);
                configForm.reset();
            },
        });
    };

    const submitPenalty = (event: FormEvent) => {
        event.preventDefault();
        penaltyForm.post(route('payroll.config.penalty'), {
            onSuccess: () => {
                setPenaltyOpen(false);
                penaltyForm.reset();
            },
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Konfigurasi Payroll" />

            <PageHeader
                title="Konfigurasi Payroll"
                subtitle="Nominal dan poin berlaku berdasarkan tanggal efektif."
                breadcrumb={[
                    { label: 'SDM' },
                    { label: 'Payroll' },
                    { label: 'Konfigurasi' },
                ]}
                actions={
                    <>
                        <span className="chip chip-brand">
                            {configs.length} parameter
                        </span>
                        <span className="chip chip-neutral">
                            {penalties.length} aturan poin
                        </span>
                    </>
                }
            />

            <PageTabs
                ariaLabel="Tampilan payroll"
                tabs={[
                    {
                        label: 'Daftar Payroll',
                        href: route('payroll.index'),
                        active: false,
                    },
                    {
                        label: 'Konfigurasi',
                        href: route('payroll.config'),
                        active: true,
                    },
                ]}
            />

            <div className="grid items-start gap-5 xl:grid-cols-2">
                <section className="card min-w-0 p-5 sm:p-6">
                    <SectionHeader
                        title="Parameter Payroll"
                        description="Nilai acuan tunjangan dan potongan."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {configs.length} data
                                </span>
                                <button
                                    type="button"
                                    className="btn btn-ink btn-sm"
                                    onClick={openConfigForm}
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Tambah Parameter
                                </button>
                            </>
                        }
                    />

                    {configs.length === 0 ? (
                        <EmptyState
                            icon={Sliders}
                            title="Belum ada parameter"
                            description="Tambahkan parameter pertama lewat tombol Tambah Parameter."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Kunci</th>
                                        <th scope="col" className="text-right">
                                            Nilai
                                        </th>
                                        <th scope="col">Tipe</th>
                                        <th scope="col">Efektif</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {configs.map((config) => (
                                        <tr key={config.id}>
                                            <td className="num t-strong whitespace-nowrap font-semibold">
                                                {config.config_key}
                                            </td>
                                            <td className="num whitespace-nowrap text-right">
                                                {configValue(config)}
                                            </td>
                                            <td>
                                                <span className="chip chip-neutral">
                                                    {config.value_type}
                                                </span>
                                            </td>
                                            <td className="num whitespace-nowrap">
                                                {config.effective_date}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <section className="card min-w-0 p-5 sm:p-6">
                    <SectionHeader
                        title="Aturan Poin"
                        description="Poin pelanggaran yang memengaruhi tunjangan."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {penalties.length} data
                                </span>
                                <button
                                    type="button"
                                    className="btn btn-ink btn-sm"
                                    onClick={openPenaltyForm}
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Tambah Aturan
                                </button>
                            </>
                        }
                    />

                    {penalties.length === 0 ? (
                        <EmptyState
                            icon={AlertTriangle}
                            title="Belum ada aturan poin"
                            description="Tambahkan aturan pertama lewat tombol Tambah Aturan."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Kode</th>
                                        <th scope="col">Nama</th>
                                        <th scope="col">Berlaku</th>
                                        <th scope="col">Poin</th>
                                        <th scope="col">Efektif</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {penalties.map((penalty) => (
                                        <tr key={penalty.id}>
                                            <td className="num t-strong whitespace-nowrap font-semibold">
                                                {penalty.violation_code}
                                            </td>
                                            <td>{penalty.violation_name}</td>
                                            <td>
                                                <span className="chip chip-neutral">
                                                    {appliesToLabel(
                                                        penalty.applies_to,
                                                    )}
                                                </span>
                                            </td>
                                            <td className="num whitespace-nowrap">
                                                {number(penalty.point_value)}
                                            </td>
                                            <td className="num whitespace-nowrap">
                                                {penalty.effective_date}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>

            <FormDialog
                open={configOpen}
                title="Tambah Parameter"
                description="Nilai baru berlaku sejak tanggal efektif."
                submitLabel="Simpan Parameter"
                processing={configForm.processing}
                onClose={closeConfigForm}
                onSubmit={submitConfig}
            >
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                        label="Kunci parameter"
                        htmlFor="config-key"
                        error={configForm.errors.config_key}
                    >
                        <input
                            id="config-key"
                            className="input"
                            placeholder="cth. attendance_allowance_daily"
                            value={configForm.data.config_key}
                            onChange={(e) =>
                                configForm.setData('config_key', e.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Nilai"
                        htmlFor="config-value"
                        error={configForm.errors.config_value}
                    >
                        <input
                            id="config-value"
                            className="input"
                            type="number"
                            placeholder="cth. 15000"
                            value={configForm.data.config_value}
                            onChange={(e) =>
                                configForm.setData(
                                    'config_value',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Tipe nilai"
                        htmlFor="config-type"
                        error={configForm.errors.value_type}
                    >
                        <select
                            id="config-type"
                            className="select"
                            value={configForm.data.value_type}
                            onChange={(e) =>
                                configForm.setData('value_type', e.target.value)
                            }
                        >
                            <option value="MONEY">MONEY</option>
                            <option value="PERCENT">PERCENT</option>
                            <option value="INTEGER">INTEGER</option>
                            <option value="DAYS">DAYS</option>
                        </select>
                    </Field>
                    <Field
                        label="Tanggal efektif"
                        htmlFor="config-effective"
                        error={configForm.errors.effective_date}
                    >
                        <input
                            id="config-effective"
                            className="input"
                            type="date"
                            value={configForm.data.effective_date}
                            onChange={(e) =>
                                configForm.setData(
                                    'effective_date',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Deskripsi"
                        htmlFor="config-description"
                        className="sm:col-span-2"
                        error={configForm.errors.description}
                    >
                        <input
                            id="config-description"
                            className="input"
                            placeholder="cth. Tunjangan kehadiran harian"
                            value={configForm.data.description}
                            onChange={(e) =>
                                configForm.setData(
                                    'description',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                </div>
            </FormDialog>

            <FormDialog
                open={penaltyOpen}
                title="Tambah Aturan Poin"
                description="Berlaku sejak tanggal efektif terpilih."
                submitLabel="Simpan Aturan"
                processing={penaltyForm.processing}
                onClose={closePenaltyForm}
                onSubmit={submitPenalty}
            >
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                        label="Kode pelanggaran"
                        htmlFor="penalty-code"
                        error={penaltyForm.errors.violation_code}
                    >
                        <input
                            id="penalty-code"
                            className="input"
                            placeholder="cth. TL1"
                            value={penaltyForm.data.violation_code}
                            onChange={(e) =>
                                penaltyForm.setData(
                                    'violation_code',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Nama aturan"
                        htmlFor="penalty-name"
                        error={penaltyForm.errors.violation_name}
                    >
                        <input
                            id="penalty-name"
                            className="input"
                            placeholder="cth. Terlambat tingkat 1"
                            value={penaltyForm.data.violation_name}
                            onChange={(e) =>
                                penaltyForm.setData(
                                    'violation_name',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Berlaku untuk"
                        htmlFor="penalty-applies"
                        error={penaltyForm.errors.applies_to}
                    >
                        <input
                            id="penalty-applies"
                            className="input"
                            placeholder="cth. KETERLAMBATAN"
                            value={penaltyForm.data.applies_to}
                            onChange={(e) =>
                                penaltyForm.setData(
                                    'applies_to',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Poin"
                        htmlFor="penalty-point"
                        error={penaltyForm.errors.point_value}
                    >
                        <input
                            id="penalty-point"
                            className="input"
                            type="number"
                            step="0.01"
                            placeholder="cth. 1"
                            value={penaltyForm.data.point_value}
                            onChange={(e) =>
                                penaltyForm.setData(
                                    'point_value',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Tanggal efektif"
                        htmlFor="penalty-effective"
                        error={penaltyForm.errors.effective_date}
                    >
                        <input
                            id="penalty-effective"
                            className="input"
                            type="date"
                            value={penaltyForm.data.effective_date}
                            onChange={(e) =>
                                penaltyForm.setData(
                                    'effective_date',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Deskripsi"
                        htmlFor="penalty-description"
                        error={penaltyForm.errors.description}
                    >
                        <input
                            id="penalty-description"
                            className="input"
                            placeholder="cth. Terlambat 1–30 menit"
                            value={penaltyForm.data.description}
                            onChange={(e) =>
                                penaltyForm.setData(
                                    'description',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                </div>
            </FormDialog>
        </AuthenticatedLayout>
    );
}
