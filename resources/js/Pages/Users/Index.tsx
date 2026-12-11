import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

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
    const form = useForm({
        name: '',
        username: '',
        email: '',
        role: roles[0] ?? 'ADMIN',
        password: '',
        password_confirmation: '',
        is_active: true,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (editing) {
            form.put(route('users.update', editing.id), {
                onSuccess: () => {
                    setEditing(null);
                    form.reset();
                },
            });
        } else {
            form.post(route('users.store'), { onSuccess: () => form.reset() });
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
    };

    const resetPassword = (user: UserRow) => {
        const password = prompt(
            `Sandi baru untuk ${user.username} (minimal 8 karakter):`,
        );
        if (!password) return;
        router.post(route('users.reset-password', user.id), {
            password,
            password_confirmation: password,
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="text-xl font-semibold text-slate-800">
                        Pengguna
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Admin tidak dapat mengelola akun Direksi.
                    </p>
                </div>
            }
        >
            <Head title="Pengguna" />

            <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
                <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
                    <table className="min-w-full text-sm">
                        <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                            <tr>
                                <th className="px-4 py-3">Nama</th>
                                <th className="px-4 py-3">Username</th>
                                <th className="px-4 py-3">Peran</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {users.map((user) => (
                                <tr key={user.id}>
                                    <td className="px-4 py-3">
                                        <p className="font-medium text-slate-800">
                                            {user.name}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {user.email}
                                        </p>
                                    </td>
                                    <td className="px-4 py-3 font-mono text-xs">
                                        {user.username}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="rounded-full bg-indigo-50 px-2 py-1 text-xs text-indigo-700">
                                            {user.roles.join(', ')}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span
                                            className={
                                                user.is_active
                                                    ? 'text-emerald-700'
                                                    : 'text-slate-400'
                                            }
                                        >
                                            {user.is_active
                                                ? 'Aktif'
                                                : 'Nonaktif'}
                                        </span>
                                    </td>
                                    <td className="space-x-2 px-4 py-3 text-right">
                                        {!user.is_direksi && (
                                            <>
                                                <button
                                                    onClick={() =>
                                                        startEdit(user)
                                                    }
                                                    className="text-sm font-medium text-indigo-600"
                                                >
                                                    Ubah
                                                </button>
                                                <button
                                                    onClick={() =>
                                                        resetPassword(user)
                                                    }
                                                    className="text-sm font-medium text-amber-600"
                                                >
                                                    Reset sandi
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        if (
                                                            confirm(
                                                                `Nonaktifkan ${user.username}?`,
                                                            )
                                                        ) {
                                                            router.delete(
                                                                route(
                                                                    'users.destroy',
                                                                    user.id,
                                                                ),
                                                            );
                                                        }
                                                    }}
                                                    className="text-sm font-medium text-red-600"
                                                >
                                                    Nonaktifkan
                                                </button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <form
                    onSubmit={submit}
                    className="space-y-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
                >
                    <h3 className="font-semibold text-slate-800">
                        {editing ? 'Ubah Pengguna' : 'Tambah Pengguna'}
                    </h3>
                    <input
                        className="input"
                        placeholder="Nama"
                        value={form.data.name}
                        onChange={(e) => form.setData('name', e.target.value)}
                    />
                    <input
                        className="input"
                        placeholder="Username"
                        value={form.data.username}
                        onChange={(e) =>
                            form.setData('username', e.target.value)
                        }
                    />
                    <input
                        className="input"
                        type="email"
                        placeholder="Email"
                        value={form.data.email}
                        onChange={(e) => form.setData('email', e.target.value)}
                    />
                    <select
                        className="input"
                        value={form.data.role}
                        onChange={(e) => form.setData('role', e.target.value)}
                    >
                        {roles.map((role) => (
                            <option key={role} value={role}>
                                {role}
                            </option>
                        ))}
                    </select>
                    {!editing && (
                        <>
                            <input
                                className="input"
                                type="password"
                                placeholder="Sandi awal"
                                value={form.data.password}
                                onChange={(e) =>
                                    form.setData('password', e.target.value)
                                }
                            />
                            <input
                                className="input"
                                type="password"
                                placeholder="Ulangi sandi"
                                value={form.data.password_confirmation}
                                onChange={(e) =>
                                    form.setData(
                                        'password_confirmation',
                                        e.target.value,
                                    )
                                }
                            />
                        </>
                    )}
                    {editing && (
                        <label className="flex items-center gap-2 text-sm text-slate-600">
                            <input
                                type="checkbox"
                                checked={form.data.is_active}
                                onChange={(e) =>
                                    form.setData('is_active', e.target.checked)
                                }
                            />
                            Aktif
                        </label>
                    )}
                    <button
                        className="btn-primary w-full"
                        disabled={form.processing}
                    >
                        {editing ? 'Simpan Perubahan' : 'Tambah Pengguna'}
                    </button>
                    {editing && (
                        <button
                            type="button"
                            className="btn-secondary w-full"
                            onClick={() => {
                                setEditing(null);
                                form.reset();
                            }}
                        >
                            Batal
                        </button>
                    )}
                    {Object.values(form.errors).map((error) => (
                        <p key={error} className="text-xs text-red-600">
                            {error}
                        </p>
                    ))}
                </form>
            </div>
        </AuthenticatedLayout>
    );
}
