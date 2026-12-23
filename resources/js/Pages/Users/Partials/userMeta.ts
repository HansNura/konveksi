export type UserRow = {
    id: number;
    name: string;
    username: string;
    email: string;
    roles: string[];
    is_active: boolean;
    is_direksi: boolean;
    can_manage: boolean;
    can_delete: boolean;
    must_change_password?: boolean;
    failed_login_attempts?: number;
    locked_until?: string | null;
    last_login_at?: string | null;
};

export const roleHints: Record<string, { description: string; group: string }> = {
    SUPER_ADMIN: {
        description: 'Akses penuh seluruh modul dan pengaturan sistem',
        group: 'Akses sistem',
    },
    ADMIN: {
        description: 'Operasional harian, SDM, dan persetujuan',
        group: 'Administrator',
    },
    ADMIN_GUDANG: {
        description: 'Inventori, penerimaan, dan pengeluaran barang',
        group: 'Administrator',
    },
    ADMIN_ABSENSI: {
        description: 'Presensi, jadwal kerja, dan impor mesin',
        group: 'Administrator',
    },
    GUDANG: {
        description: 'Stok gudang tanpa akses pengaturan',
        group: 'Operasional',
    },
    MANDOR: {
        description: 'Produksi, SPK, dan pengajuan lembur',
        group: 'Operasional',
    },
    DIREKSI: {
        description: 'Laporan, payroll, dan persetujuan akhir',
        group: 'Pimpinan',
    },
};

export function roleLabel(role: string): string {
    return role.replaceAll('_', ' ');
}

export function passwordIssue(value: string): string | null {
    if (value.length < 8) {
        return 'Sandi minimal 8 karakter.';
    }

    if (!/[a-z]/.test(value) || !/[A-Z]/.test(value)) {
        return 'Sandi harus memuat huruf besar dan huruf kecil.';
    }

    if (!/[0-9]/.test(value)) {
        return 'Sandi harus memuat minimal satu angka.';
    }

    return null;
}
