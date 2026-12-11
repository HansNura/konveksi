import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

export default function AttendanceImport() {
    const form = useForm({
        file: null as File | null,
        pin_column: 'pin',
        datetime_column: 'datetime',
        status_column: 'status',
        date_format: 'auto',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(route('attendance.import.store'), { forceFormData: true });
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="text-xl font-semibold text-slate-800">
                        Impor Presensi
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        CSV/XLSX dengan header kolom PIN, datetime, status.
                    </p>
                </div>
            }
        >
            <Head title="Impor Presensi" />
            <form
                onSubmit={submit}
                className="max-w-2xl space-y-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
            >
                <input
                    className="input"
                    type="file"
                    accept=".csv,.txt,.xlsx"
                    onChange={(e) =>
                        form.setData('file', e.target.files?.[0] ?? null)
                    }
                />
                <div className="grid grid-cols-2 gap-3">
                    <input
                        className="input"
                        placeholder="Kolom PIN"
                        value={form.data.pin_column}
                        onChange={(e) =>
                            form.setData('pin_column', e.target.value)
                        }
                    />
                    <input
                        className="input"
                        placeholder="Kolom datetime"
                        value={form.data.datetime_column}
                        onChange={(e) =>
                            form.setData('datetime_column', e.target.value)
                        }
                    />
                    <input
                        className="input"
                        placeholder="Kolom status"
                        value={form.data.status_column}
                        onChange={(e) =>
                            form.setData('status_column', e.target.value)
                        }
                    />
                    <select
                        className="input"
                        value={form.data.date_format}
                        onChange={(e) =>
                            form.setData('date_format', e.target.value)
                        }
                    >
                        <option value="auto">Auto</option>
                        <option value="d/m/Y">dd/mm/yyyy</option>
                        <option value="m/d/Y">mm/dd/yyyy</option>
                    </select>
                </div>
                <button className="btn-primary" disabled={form.processing}>
                    Impor
                </button>
                {Object.values(form.errors).map((error) => (
                    <p key={error} className="text-xs text-red-600">
                        {error}
                    </p>
                ))}
            </form>
        </AuthenticatedLayout>
    );
}
