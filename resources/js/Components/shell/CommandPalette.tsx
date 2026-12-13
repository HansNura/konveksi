import { flatNavigation, type Navigation } from '@/lib/navigation';
import { router } from '@inertiajs/react';
import {
    ArrowLeftRight,
    ArrowUpRight,
    Clock,
    FileSpreadsheet,
    History,
    PackageCheck,
    RotateCcw,
    Search,
    SearchX,
    Upload,
    UserRound,
    X,
    type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

type QuickCategory = 'modul' | 'aksi' | 'laporan' | 'pengaturan';

type QuickCommand = {
    key: string;
    title: string;
    description: string;
    category: QuickCategory;
    categoryLabel: string;
    icon: LucideIcon;
    routeName: string;
    routeParams?: Record<string, string | number>;
    tags: string[];
};

const categoryLabels: Record<QuickCategory, string> = {
    modul: 'Modul Utama',
    aksi: 'Aksi Cepat',
    laporan: 'Analitik',
    pengaturan: 'Akun & Sistem',
};

const categoryOrder: QuickCategory[] = [
    'modul',
    'aksi',
    'laporan',
    'pengaturan',
];

const descriptions: Record<string, string> = {
    dashboard: 'Ringkasan operasional, stok, payroll, dan aktivitas terbaru.',
    attendance: 'Presensi harian, ketepatan, dan rekap kehadiran.',
    'attendance-import': 'Impor berkas mesin fingerprint dan pemetaan kolom.',
    overtime: 'Pengajuan dan persetujuan lembur karyawan.',
    employees: 'Data pegawai, kontrak, dan status kerja.',
    'employee-master': 'Divisi, jabatan, jadwal kerja, dan kalender libur.',
    'salary-levels': 'Jenjang, grade, dan tunjangan per divisi.',
    'piece-rates': 'Tarif borongan per operasi produksi.',
    payroll: 'Draf, approval, dan pembayaran payroll.',
    'payroll-config': 'Parameter payroll dan aturan poin.',
    'cash-advances': 'Kasbon pegawai dan sisa potongan.',
    users: 'Akun pengguna dan peran akses.',
    inventory: 'Saldo stok per gudang dan barang.',
    'inventory-master': 'Master barang, kategori, gudang, dan satuan.',
    opname: 'Sesi stock opname dan koreksi selisih.',
    partners: 'Vendor pengadaan dan pelanggan.',
    purchasing: 'Purchase order, approval, dan penerimaan.',
    production: 'SPK produksi dan progres jahit.',
    delivery: 'Surat jalan dan status pengiriman.',
    audit: 'Jejak audit aktivitas pengguna.',
    notifications: 'Pusat notifikasi dan pemberitahuan.',
    settings: 'Brand, logo, dan identitas situs.',
};

const systemCategories: Record<string, QuickCategory> = {
    users: 'pengaturan',
    notifications: 'pengaturan',
    settings: 'pengaturan',
    audit: 'laporan',
};

const recentStorageKey = 'konveksi.quicksearch.recent';

function escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function Highlight({ text, query }: { text: string; query: string }) {
    const needle = query.trim();

    if (!needle) return <>{text}</>;

    const parts = text.split(new RegExp(`(${escapeRegex(needle)})`, 'gi'));

    return (
        <>
            {parts.map((part, index) =>
                part.toLowerCase() === needle.toLowerCase() ? (
                    <mark
                        key={`${part}-${index}`}
                        className="bg-transparent font-semibold text-[var(--brand)] underline decoration-[var(--brand)] decoration-2 underline-offset-2"
                    >
                        {part}
                    </mark>
                ) : (
                    <span key={`${part}-${index}`}>{part}</span>
                ),
            )}
        </>
    );
}

export default function CommandPalette({
    open,
    onClose,
    nav,
}: {
    open: boolean;
    onClose: () => void;
    nav: Navigation;
}) {
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState<'all' | QuickCategory>('all');
    const [activeIndex, setActiveIndex] = useState(0);
    const [recent, setRecent] = useState<string[]>([]);
    const inputRef = useRef<HTMLInputElement>(null);

    const commands = useMemo<QuickCommand[]>(() => {
        const navItems = flatNavigation(nav);
        const availableKeys = new Set(navItems.map((item) => item.key));
        const items: QuickCommand[] = navItems.map((item) => {
            const categoryForItem =
                systemCategories[item.key] ?? ('modul' as QuickCategory);

            return {
                key: `nav:${item.key}`,
                title: item.label,
                description:
                    descriptions[item.key] ?? `Buka halaman ${item.label}.`,
                category: categoryForItem,
                categoryLabel: categoryLabels[categoryForItem],
                icon: item.icon,
                routeName: item.routeName,
                tags: [item.label, item.key, categoryLabels[categoryForItem]],
            };
        });

        const add = (
            requiredKey: string,
            command: Omit<QuickCommand, 'categoryLabel' | 'category'> & {
                category: QuickCategory;
            },
        ) => {
            if (!availableKeys.has(requiredKey)) return;
            items.push({
                ...command,
                categoryLabel: categoryLabels[command.category],
            });
        };

        add('inventory', {
            key: 'action:inventory-transfer',
            title: 'Transfer Stok',
            description: 'Pindahkan saldo stok antar gudang.',
            category: 'aksi',
            icon: ArrowLeftRight,
            routeName: 'inventory.transfers',
            tags: ['transfer', 'gudang', 'stok', 'pindah'],
        });

        add('inventory', {
            key: 'report:inventory-movements',
            title: 'Mutasi Stok',
            description: 'Lihat ledger masuk-keluar stok terbaru.',
            category: 'laporan',
            icon: History,
            routeName: 'inventory.movements',
            tags: ['mutasi', 'ledger', 'stok', 'analitik'],
        });

        add('purchasing', {
            key: 'action:purchasing-receipts',
            title: 'Penerimaan Barang',
            description: 'Terima PO dan catat lot, defect, serta harga aktual.',
            category: 'aksi',
            icon: PackageCheck,
            routeName: 'purchasing.receipts',
            tags: ['penerimaan', 'gr', 'po', 'gudang'],
        });

        add('attendance-import', {
            key: 'action:attendance-import',
            title: 'Impor Presensi',
            description: 'Unggah CSV atau XLSX hasil mesin fingerprint.',
            category: 'aksi',
            icon: Upload,
            routeName: 'attendance.import',
            tags: ['impor', 'presensi', 'fingerprint', 'csv', 'xlsx'],
        });

        add('attendance-import', {
            key: 'action:pin-mapping',
            title: 'Pemetaan PIN',
            description: 'Petakan PIN mesin fingerprint ke pegawai.',
            category: 'aksi',
            icon: FileSpreadsheet,
            routeName: 'attendance.import',
            routeParams: { tab: 'mapping' },
            tags: ['pin', 'mapping', 'fingerprint', 'pegawai'],
        });

        add('payroll', {
            key: 'report:payroll-trend',
            title: 'Tren Payroll',
            description: 'Lihat pergerakan net payroll pada periode terakhir.',
            category: 'laporan',
            icon: History,
            routeName: 'payroll.index',
            tags: ['payroll', 'tren', 'net', 'analitik'],
        });

        items.push({
            key: 'account:profile',
            title: 'Profil Saya',
            description: 'Ubah nama, email, dan kata sandi akun.',
            category: 'pengaturan',
            categoryLabel: categoryLabels.pengaturan,
            icon: UserRound,
            routeName: 'profile.edit',
            tags: ['profil', 'akun', 'password', 'email'],
        });

        return items;
    }, [nav]);

    const filtered = useMemo(() => {
        const needle = query.trim().toLowerCase();

        return commands.filter((command) => {
            if (category !== 'all' && command.category !== category) {
                return false;
            }
            if (!needle) return true;

            return [
                command.title,
                command.description,
                command.categoryLabel,
                ...command.tags,
            ].some((value) => value.toLowerCase().includes(needle));
        });
    }, [commands, category, query]);

    const groups = useMemo(() => {
        return categoryOrder
            .map((key) => ({
                key,
                label: categoryLabels[key],
                items: filtered
                    .map((command, index) => ({ command, index }))
                    .filter(({ command }) => command.category === key),
            }))
            .filter((group) => group.items.length > 0);
    }, [filtered]);

    useEffect(() => {
        if (!open) return;
        setQuery('');
        setCategory('all');
        setActiveIndex(0);
        setRecent(
            (() => {
                try {
                    const stored = JSON.parse(
                        window.localStorage.getItem(recentStorageKey) ?? '[]',
                    );
                    return Array.isArray(stored)
                        ? stored.filter((value) => typeof value === 'string')
                        : [];
                } catch {
                    return [];
                }
            })(),
        );
        const timer = window.setTimeout(() => inputRef.current?.focus(), 50);
        document.body.classList.add('modal-open');
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('keydown', onKey);
            document.body.classList.remove('modal-open');
        };
    }, [open, onClose]);

    useEffect(() => {
        if (!open || !filtered.length) return;
        setActiveIndex((current) => Math.min(current, filtered.length - 1));
    }, [filtered.length, open]);

    useEffect(() => {
        if (!open) return;
        document
            .querySelector(`[data-command-index="${activeIndex}"]`)
            ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, [activeIndex, open]);

    if (!open) return null;

    const visit = (index: number) => {
        const command = filtered[index];
        if (!command) return;
        const nextRecent = [
            command.key,
            ...recent.filter((key) => key !== command.key),
        ].slice(0, 4);
        window.localStorage.setItem(
            recentStorageKey,
            JSON.stringify(nextRecent),
        );
        setRecent(nextRecent);
        onClose();
        router.visit(
            route(command.routeName, command.routeParams ?? undefined),
        );
    };

    const applyRecent = (key: string) => {
        const command = commands.find((item) => item.key === key);
        if (command) setQuery(command.title);
    };

    const reset = () => {
        setQuery('');
        setActiveIndex(0);
        inputRef.current?.focus();
    };

    const clearRecent = () => {
        setRecent([]);
        window.localStorage.removeItem(recentStorageKey);
    };

    const recentCommands = recent
        .map((key) => commands.find((command) => command.key === key))
        .filter((command): command is QuickCommand => Boolean(command));

    return (
        <div
            className="command-overlay fixed inset-0 z-50 flex items-start justify-center bg-[rgba(24,24,27,0.32)] px-3 pt-5 backdrop-blur-[6px] sm:px-5 sm:pt-[9vh]"
            role="dialog"
            aria-modal="true"
            aria-label="Pencarian cepat"
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div className="command-panel flex max-h-[84vh] w-full max-w-[660px] flex-col overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)] shadow-2xl sm:rounded-[32px]">
                <div className="bg-[var(--surface)] p-4 pb-3 sm:p-5 sm:pb-4">
                    <div className="flex items-center gap-3 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 transition-all focus-within:border-[var(--border-strong)] focus-within:bg-[var(--surface)] focus-within:ring-2 focus-within:ring-[var(--brand-soft)] sm:py-3">
                        <Search className="h-4 w-4 shrink-0 text-[var(--brand)] sm:h-[18px] sm:w-[18px]" />
                        <input
                            ref={inputRef}
                            value={query}
                            onChange={(event) => {
                                setQuery(event.target.value);
                                setActiveIndex(0);
                            }}
                            onKeyDown={(event) => {
                                if (event.key === 'ArrowDown') {
                                    event.preventDefault();
                                    setActiveIndex((index) =>
                                        filtered.length
                                            ? (index + 1) % filtered.length
                                            : 0,
                                    );
                                } else if (event.key === 'ArrowUp') {
                                    event.preventDefault();
                                    setActiveIndex((index) =>
                                        filtered.length
                                            ? (index - 1 + filtered.length) %
                                              filtered.length
                                            : 0,
                                    );
                                } else if (event.key === 'Enter') {
                                    event.preventDefault();
                                    visit(activeIndex);
                                }
                            }}
                            className="t-strong min-w-0 flex-1 border-0 bg-transparent text-sm font-medium outline-none placeholder:text-[var(--text-3)]"
                            style={{
                                boxShadow: 'none',
                                outline: 'none',
                            }}
                            placeholder="Cari modul, laporan, atau aksi cepat..."
                            autoComplete="off"
                            aria-label="Cari modul, laporan, atau aksi cepat"
                        />
                        {query.length > 0 && (
                            <button
                                type="button"
                                className="hidden shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-2)] transition-colors hover:text-[var(--text)] sm:inline-flex"
                                onClick={reset}
                            >
                                Clear
                            </button>
                        )}
                        <button
                            type="button"
                            className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-2)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                            onClick={onClose}
                            aria-label="Tutup pencarian"
                            title="Tutup (Esc)"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    </div>

                    <div
                        className="no-scrollbar mt-3.5 flex items-center gap-1.5 overflow-x-auto pb-0.5"
                        role="tablist"
                        aria-label="Kategori pencarian"
                    >
                        {[
                            ['all', 'Semua'],
                            ['modul', 'Modul Utama'],
                            ['aksi', 'Aksi Cepat'],
                            ['laporan', 'Analitik'],
                            ['pengaturan', 'Akun & Sistem'],
                        ].map(([key, label]) => (
                            <button
                                key={key}
                                type="button"
                                role="tab"
                                aria-selected={category === key}
                                className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs transition-colors ${
                                    category === key
                                        ? 'bg-[var(--ink)] font-semibold text-[var(--ink-text)] shadow-sm'
                                        : 'font-medium text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                                }`}
                                onClick={() => {
                                    setCategory(key as 'all' | QuickCategory);
                                    setActiveIndex(0);
                                }}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="command-scroll flex-1 space-y-4 overflow-y-auto border-t border-[var(--border)] bg-[var(--surface-2)] p-3 sm:p-4">
                    {recentCommands.length > 0 &&
                        !query.trim() &&
                        category === 'all' && (
                            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                                <div className="mb-2.5 flex items-center justify-between px-1">
                                    <span className="text-[11px] font-semibold text-[var(--text-3)]">
                                        Terakhir Dicari
                                    </span>
                                    <button
                                        type="button"
                                        className="text-[11px] font-medium text-[var(--text-3)] transition-colors hover:text-[var(--brand)]"
                                        onClick={clearRecent}
                                    >
                                        Hapus riwayat
                                    </button>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {recentCommands.map((command) => (
                                        <button
                                            key={command.key}
                                            type="button"
                                            className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-3 py-1.5 text-xs font-medium text-[var(--text-2)] transition-colors hover:bg-[var(--ink)] hover:text-[var(--ink-text)]"
                                            onClick={() =>
                                                applyRecent(command.key)
                                            }
                                        >
                                            <Clock className="h-3 w-3 shrink-0 opacity-60" />
                                            <span className="truncate">
                                                {command.title}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                    {filtered.length === 0 ? (
                        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center">
                            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-3)]">
                                <SearchX className="h-5 w-5" />
                            </div>
                            <p className="display t-strong text-sm font-bold">
                                Tidak ada modul yang cocok
                            </p>
                            <p className="t-muted mx-auto mt-1 max-w-xs text-xs leading-relaxed">
                                Pencarian untuk{' '}
                                <span className="t-strong font-semibold">
                                    “{query}”
                                </span>{' '}
                                tidak ditemukan pada kategori ini.
                            </p>
                            <button
                                type="button"
                                className="btn btn-ink btn-sm mt-4"
                                onClick={reset}
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Reset Pencarian
                            </button>
                        </div>
                    ) : (
                        groups.map((group) => (
                            <div key={group.key} className="space-y-1.5">
                                <div className="flex items-center justify-between px-2">
                                    <span className="text-[11px] font-semibold text-[var(--text-3)]">
                                        {group.label}
                                    </span>
                                    <span className="text-[10px] font-medium text-[var(--text-3)]">
                                        {group.items.length}
                                    </span>
                                </div>
                                <div className="space-y-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5">
                                    {group.items.map(({ command, index }) => {
                                        const Icon = command.icon;
                                        const isActive = index === activeIndex;

                                        return (
                                            <div
                                                key={command.key}
                                                data-command-index={index}
                                                role="button"
                                                tabIndex={0}
                                                className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl p-2.5 transition-colors sm:px-3.5 sm:py-3 ${
                                                    isActive
                                                        ? 'bg-[var(--surface-2)]'
                                                        : 'hover:bg-[var(--surface-2)]'
                                                }`}
                                                onMouseEnter={() =>
                                                    setActiveIndex(index)
                                                }
                                                onClick={() => visit(index)}
                                                onKeyDown={(event) => {
                                                    if (
                                                        event.key === 'Enter' ||
                                                        event.key === ' '
                                                    ) {
                                                        event.preventDefault();
                                                        visit(index);
                                                    }
                                                }}
                                            >
                                                <div className="flex min-w-0 items-center gap-3.5">
                                                    <div
                                                        className={`grid h-10 w-10 shrink-0 place-items-center rounded-full transition-all ${
                                                            isActive
                                                                ? 'bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white shadow-sm'
                                                                : 'bg-[var(--surface-2)] text-[var(--text-2)]'
                                                        }`}
                                                    >
                                                        <Icon className="h-4 w-4" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <p className="display t-strong truncate text-xs font-bold sm:text-sm">
                                                                <Highlight
                                                                    text={
                                                                        command.title
                                                                    }
                                                                    query={
                                                                        query
                                                                    }
                                                                />
                                                            </p>
                                                            {command.category ===
                                                                'aksi' && (
                                                                <span className="shrink-0 rounded-full border border-[var(--brand)] bg-[var(--brand-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--brand-dark)]">
                                                                    Quick Action
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="t-muted mt-0.5 truncate text-[11px] sm:text-xs">
                                                            <Highlight
                                                                text={
                                                                    command.description
                                                                }
                                                                query={query}
                                                            />
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex shrink-0 items-center gap-2">
                                                    <div
                                                        className={`grid h-7 w-7 place-items-center rounded-full transition-all ${
                                                            isActive
                                                                ? 'bg-[var(--ink)] text-[var(--ink-text)]'
                                                                : 'text-[var(--text-3)]'
                                                        }`}
                                                    >
                                                        <ArrowUpRight className="h-3.5 w-3.5" />
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-[11px] text-[var(--text-3)]">
                    <div className="flex items-center gap-4">
                        <span className="hidden items-center gap-1.5 sm:inline-flex">
                            <kbd className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-2)]">
                                ↑↓
                            </kbd>
                            Pilih
                        </span>
                        <span className="hidden items-center gap-1.5 sm:inline-flex">
                            <kbd className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-2)]">
                                Enter
                            </kbd>
                            Buka
                        </span>
                        <span className="hidden items-center gap-1.5 sm:inline-flex">
                            <kbd className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-2)]">
                                Esc
                            </kbd>
                            Tutup
                        </span>
                        <span className="sm:hidden">
                            Ketuk item untuk membuka modul
                        </span>
                    </div>
                    <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-0.5 font-semibold text-[var(--text-2)]">
                        {filtered.length} hasil
                    </span>
                </div>
            </div>
        </div>
    );
}
