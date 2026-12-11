import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { Head, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

type Level = {
    id: number;
    code: string;
    name: string;
    level_type: string;
    monthly_amount: number;
    effective_date?: string;
    is_active: boolean;
};

type Division = {
    id: number;
    code: string;
    name: string;
    rates: Record<string, { amount: number; effective_date?: string }>;
};

const rupiah = (value: number) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value || 0);

export default function SalaryLevelsIndex({
    levels,
    divisions,
}: {
    levels: Level[];
    divisions: Division[];
}) {
    const [editing, setEditing] = useState<Level | null>(null);
    const levelForm = useForm({
        code: '',
        name: '',
        level_type: 'GRADE',
        monthly_amount: '',
        effective_date: today(),
        sort_order: '',
    });
    const rateForm = useForm({
        division_id: String(divisions[0]?.id ?? ''),
        position_level: 'STAFF',
        monthly_amount: '',
        effective_date: today(),
    });
    const editForm = useForm({
        monthly_amount: '',
        effective_date: today(),
        notes: '',
    });

    const submitLevel = (event: FormEvent) => {
        event.preventDefault();
        levelForm.post(route('salary-levels.store'), {
            onSuccess: () => levelForm.reset('code', 'name', 'monthly_amount'),
        });
    };

    const submitRate = (event: FormEvent) => {
        event.preventDefault();
        rateForm.post(route('salary-levels.rates'), {
            onSuccess: () => rateForm.reset('monthly_amount'),
        });
    };

    const submitEdit = (event: FormEvent) => {
        event.preventDefault();
        if (!editing) return;
        editForm.put(route('salary-levels.update', editing.id), {
            onSuccess: () => {
                setEditing(null);
                editForm.reset();
            },
        });
    };

    const startEdit = (level: Level) => {
        setEditing(level);
        editForm.setData({
            monthly_amount: String(level.monthly_amount),
            effective_date: today(),
            notes: '',
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="text-xl font-semibold text-slate-800">
                        Jenjang, Grade & Tunjangan
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Nominal dinamis dengan riwayat efektif.
                    </p>
                </div>
            }
        >
            <Head title="Jenjang & Gaji" />

            <div className="grid gap-6 xl:grid-cols-2">
                <section className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
                    <div className="border-b border-slate-100 px-5 py-4">
                        <h3 className="font-semibold text-slate-800">
                            Master Jenjang / Grade
                        </h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-sm">
                            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="px-4 py-3">Kode</th>
                                    <th className="px-4 py-3">Nama</th>
                                    <th className="px-4 py-3">Tipe</th>
                                    <th className="px-4 py-3">Nominal</th>
                                    <th className="px-4 py-3 text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {levels.map((level) => (
                                    <tr key={level.id}>
                                        <td className="px-4 py-3 font-mono text-xs">
                                            {level.code}
                                        </td>
                                        <td className="px-4 py-3">
                                            {level.name}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="rounded-full bg-slate-100 px-2 py-1 text-xs">
                                                {level.level_type}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 font-medium">
                                            {rupiah(level.monthly_amount)}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <button
                                                onClick={() => startEdit(level)}
                                                className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
                                            >
                                                Ubah nominal
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <form
                        onSubmit={submitLevel}
                        className="grid gap-2 border-t border-slate-100 p-4 sm:grid-cols-2"
                    >
                        <input
                            className="input"
                            placeholder="Kode (GRADE_E)"
                            value={levelForm.data.code}
                            onChange={(e) =>
                                levelForm.setData('code', e.target.value)
                            }
                        />
                        <input
                            className="input"
                            placeholder="Nama tampilan"
                            value={levelForm.data.name}
                            onChange={(e) =>
                                levelForm.setData('name', e.target.value)
                            }
                        />
                        <select
                            className="input"
                            value={levelForm.data.level_type}
                            onChange={(e) =>
                                levelForm.setData('level_type', e.target.value)
                            }
                        >
                            <option value="STAGE">STAGE</option>
                            <option value="GRADE">GRADE</option>
                        </select>
                        <input
                            className="input"
                            type="number"
                            placeholder="Nominal"
                            value={levelForm.data.monthly_amount}
                            onChange={(e) =>
                                levelForm.setData(
                                    'monthly_amount',
                                    e.target.value,
                                )
                            }
                        />
                        <input
                            className="input"
                            type="date"
                            value={levelForm.data.effective_date}
                            onChange={(e) =>
                                levelForm.setData(
                                    'effective_date',
                                    e.target.value,
                                )
                            }
                        />
                        <input
                            className="input"
                            type="number"
                            placeholder="Urutan"
                            value={levelForm.data.sort_order}
                            onChange={(e) =>
                                levelForm.setData('sort_order', e.target.value)
                            }
                        />
                        <button
                            className="btn-primary sm:col-span-2"
                            disabled={levelForm.processing}
                        >
                            Tambah Jenjang/Grade
                        </button>
                        {Object.values(levelForm.errors).map((error) => (
                            <p
                                key={error}
                                className="text-xs text-red-600 sm:col-span-2"
                            >
                                {error}
                            </p>
                        ))}
                    </form>
                </section>

                <section className="space-y-6">
                    <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                        <h3 className="mb-3 font-semibold text-slate-800">
                            Tunjangan Jabatan per Divisi
                        </h3>
                        <div className="overflow-x-auto">
                            <table className="min-w-full text-sm">
                                <thead className="text-left text-xs uppercase text-slate-500">
                                    <tr>
                                        <th className="py-2 pe-3">Divisi</th>
                                        <th className="py-2 pe-3">PJ/SPV</th>
                                        <th className="py-2">Staf</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {divisions.map((division) => (
                                        <tr key={division.id}>
                                            <td className="py-2 pe-3 font-medium">
                                                {division.name}
                                            </td>
                                            <td className="py-2 pe-3">
                                                {rupiah(
                                                    division.rates.PJ_SPV
                                                        ?.amount ?? 0,
                                                )}
                                            </td>
                                            <td className="py-2">
                                                {rupiah(
                                                    division.rates.STAFF
                                                        ?.amount ?? 0,
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <form
                        onSubmit={submitRate}
                        className="grid gap-2 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:grid-cols-2"
                    >
                        <h3 className="font-semibold text-slate-800 sm:col-span-2">
                            Atur Tarif Tunjangan
                        </h3>
                        <select
                            className="input"
                            value={rateForm.data.division_id}
                            onChange={(e) =>
                                rateForm.setData('division_id', e.target.value)
                            }
                        >
                            {divisions.map((division) => (
                                <option key={division.id} value={division.id}>
                                    {division.name}
                                </option>
                            ))}
                        </select>
                        <select
                            className="input"
                            value={rateForm.data.position_level}
                            onChange={(e) =>
                                rateForm.setData(
                                    'position_level',
                                    e.target.value,
                                )
                            }
                        >
                            <option value="PJ_SPV">PJ/SPV</option>
                            <option value="STAFF">Staf</option>
                        </select>
                        <input
                            className="input"
                            type="number"
                            placeholder="Nominal"
                            value={rateForm.data.monthly_amount}
                            onChange={(e) =>
                                rateForm.setData(
                                    'monthly_amount',
                                    e.target.value,
                                )
                            }
                        />
                        <input
                            className="input"
                            type="date"
                            value={rateForm.data.effective_date}
                            onChange={(e) =>
                                rateForm.setData(
                                    'effective_date',
                                    e.target.value,
                                )
                            }
                        />
                        <button
                            className="btn-secondary sm:col-span-2"
                            disabled={rateForm.processing}
                        >
                            Simpan Tarif
                        </button>
                    </form>

                    {editing && (
                        <form
                            onSubmit={submitEdit}
                            className="grid gap-2 rounded-xl bg-white p-5 shadow-sm ring-1 ring-indigo-200 sm:grid-cols-2"
                        >
                            <h3 className="font-semibold text-slate-800 sm:col-span-2">
                                Ubah Nominal {editing.name}
                            </h3>
                            <input
                                className="input"
                                type="number"
                                value={editForm.data.monthly_amount}
                                onChange={(e) =>
                                    editForm.setData(
                                        'monthly_amount',
                                        e.target.value,
                                    )
                                }
                            />
                            <input
                                className="input"
                                type="date"
                                value={editForm.data.effective_date}
                                onChange={(e) =>
                                    editForm.setData(
                                        'effective_date',
                                        e.target.value,
                                    )
                                }
                            />
                            <input
                                className="input sm:col-span-2"
                                placeholder="Catatan perubahan"
                                value={editForm.data.notes}
                                onChange={(e) =>
                                    editForm.setData('notes', e.target.value)
                                }
                            />
                            <div className="flex gap-2 sm:col-span-2">
                                <button
                                    className="btn-primary"
                                    disabled={editForm.processing}
                                >
                                    Simpan
                                </button>
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={() => setEditing(null)}
                                >
                                    Batal
                                </button>
                            </div>
                        </form>
                    )}
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
