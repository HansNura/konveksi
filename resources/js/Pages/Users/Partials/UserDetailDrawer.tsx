import DetailDrawer, {
    DrawerHeaderIcon,
    DrawerHero,
    DrawerSection,
    InfoRow,
} from '@/Components/ui/DetailDrawer';
import { dateTime } from '@/lib/format';
import {
    ArrowUpRight,
    Ban,
    Check,
    KeyRound,
    Pencil,
    ShieldCheck,
    Users,
} from 'lucide-react';
import {
    roleHints,
    roleLabel,
    type UserRow,
} from './userMeta';

export default function UserDetailDrawer({
    user,
    onClose,
    onEdit,
    onResetPassword,
    onDeactivate,
    onActivate,
}: {
    user: UserRow;
    onClose: () => void;
    onEdit?: (user: UserRow) => void;
    onResetPassword?: (user: UserRow) => void;
    onDeactivate?: (user: UserRow) => void;
    onActivate?: (user: UserRow) => void;
}) {
    const primaryRole = user.roles[0] ?? 'TANPA PERAN';

    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Pengguna"
            header={
                <>
                    <DrawerHeaderIcon>
                        <Users className="h-4 w-4" />
                    </DrawerHeaderIcon>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="display t-strong truncate text-base font-bold">
                                Detail Pengguna
                            </h2>
                            <span
                                className={`chip ${
                                    user.is_active ? 'chip-ok' : 'chip-neutral'
                                } text-[10px]`}
                            >
                                {user.is_active ? 'Aktif' : 'Nonaktif'}
                            </span>
                        </div>
                        <p className="t-muted mt-0.5 truncate text-xs">
                            {user.username} · {user.email}
                        </p>
                    </div>
                </>
            }
            footer={
                <>
                    <button
                        type="button"
                        onClick={onClose}
                        className="t-body inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--surface-2)] px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-[var(--surface-3)]"
                    >
                        Tutup
                    </button>
                    {user.can_manage && onEdit && (
                        <button
                            type="button"
                            onClick={() => onEdit(user)}
                            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-text)] transition-colors hover:bg-[var(--ink-hover)]"
                        >
                            <Pencil className="h-3.5 w-3.5 text-[var(--brand-2)]" />
                            <span>Ubah akun</span>
                            <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                        </button>
                    )}
                </>
            }
        >
            <DrawerHero
                label="Peran utama"
                badge={
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold">
                        {user.is_active ? 'AKTIF' : 'NONAKTIF'}
                    </span>
                }
                value={roleLabel(primaryRole)}
                metaLeft={`@${user.username}`}
                metaRight={
                    user.last_login_at
                        ? `Masuk ${dateTime(user.last_login_at)}`
                        : 'Belum pernah login'
                }
            />

            <DrawerSection title="Identitas Akun">
                <div className="space-y-2.5">
                    <InfoRow label="Nama lengkap" value={user.name} />
                    <InfoRow label="Username" value={user.username} mono />
                    <InfoRow label="Email" value={user.email} />
                    <InfoRow
                        label="Terakhir masuk"
                        value={
                            user.last_login_at
                                ? dateTime(user.last_login_at)
                                : 'Belum pernah login'
                        }
                        mono={!!user.last_login_at}
                        divider
                    />
                </div>
            </DrawerSection>

            <DrawerSection
                title="Peran & Akses"
                icon={<ShieldCheck className="h-3.5 w-3.5" />}
            >
                <div className="space-y-2.5">
                    {user.roles.length === 0 ? (
                        <p className="t-muted text-xs">
                            Belum ada peran yang diberikan.
                        </p>
                    ) : (
                        user.roles.map((role) => {
                            const hint = roleHints[role];

                            return (
                                <div
                                    key={role}
                                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                                >
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="chip chip-brand text-[10px]">
                                            {roleLabel(role)}
                                        </span>
                                        {role === 'DIREKSI' &&
                                            user.is_direksi && (
                                                <span className="chip chip-neutral text-[10px]">
                                                    Akun Direksi
                                                </span>
                                            )}
                                    </div>
                                    {hint && (
                                        <p className="t-muted mt-1.5 text-[11px] leading-relaxed">
                                            {hint.description}
                                        </p>
                                    )}
                                </div>
                            );
                        })
                    )}
                    <p className="t-muted text-[11px] leading-relaxed">
                        Peran menentukan menu dan aksi yang dapat dibuka. Akun
                        Direksi hanya dapat dikelola Super Admin.
                    </p>
                </div>
            </DrawerSection>

            <DrawerSection
                title="Status & Keamanan"
                icon={<KeyRound className="h-3.5 w-3.5" />}
                action={
                    user.can_manage && onResetPassword ? (
                        <button
                            type="button"
                            onClick={() => onResetPassword(user)}
                            className="t-brand inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-[10px] font-semibold transition-colors hover:bg-[var(--surface-3)]"
                        >
                            <KeyRound className="h-3 w-3" />
                            Reset sandi
                        </button>
                    ) : undefined
                }
            >
                <div className="space-y-2.5">
                    <InfoRow
                        label="Status akun"
                        value={user.is_active ? 'Aktif' : 'Nonaktif'}
                    />
                    <InfoRow
                        label="Wajib ganti sandi"
                        value={
                            user.must_change_password ? 'Ya' : 'Tidak'
                        }
                    />
                    {(user.failed_login_attempts ?? 0) > 0 && (
                        <InfoRow
                            label="Gagal login"
                            value={`${user.failed_login_attempts} kali`}
                            mono
                        />
                    )}
                    {user.locked_until && (
                        <InfoRow
                            label="Terkunci sampai"
                            value={dateTime(user.locked_until)}
                            mono
                        />
                    )}
                    {(user.can_manage && !user.is_active && onActivate) ||
                    (user.can_delete && user.is_active && onDeactivate) ? (
                        <div className="flex flex-wrap gap-2 border-t border-[var(--border)] pt-3">
                            {user.can_manage &&
                                !user.is_active &&
                                onActivate && (
                                    <button
                                        type="button"
                                        onClick={() => onActivate(user)}
                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--ok-bg)] px-3 py-1.5 text-[10px] font-semibold text-[var(--ok)] transition-colors hover:bg-[var(--surface-3)]"
                                    >
                                        <Check className="h-3 w-3" />
                                        Aktifkan akun
                                    </button>
                                )}
                            {user.can_delete &&
                                user.is_active &&
                                onDeactivate && (
                                    <button
                                        type="button"
                                        onClick={() => onDeactivate(user)}
                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--bad-bg)] px-3 py-1.5 text-[10px] font-semibold text-[var(--bad)] transition-colors hover:bg-[var(--surface-3)]"
                                    >
                                        <Ban className="h-3 w-3" />
                                        Nonaktifkan akun
                                    </button>
                                )}
                        </div>
                    ) : null}
                </div>
            </DrawerSection>
        </DetailDrawer>
    );
}
