export type Config = {
    id: number;
    config_key: string;
    config_value: number;
    value_type: string;
    effective_date: string;
    description?: string;
};

export type Penalty = {
    id: number;
    violation_code: string;
    violation_name: string;
    applies_to: string;
    point_value: number;
    affects_attendance_allowance: boolean;
    effective_date: string;
    description?: string;
};

export type ConfigMeta = {
    label: string;
    description: string;
    formula: string;
    suffix?: string;
};

export const CONFIG_META: Record<string, ConfigMeta> = {
    attendance_allowance_daily: {
        label: 'Tunjangan Kehadiran Harian',
        description:
            'Dibayarkan untuk setiap hari hadir pada skema BULANAN dan CAMPURAN. Tunjangan hangus bila pegawai terkena aturan poin yang memengaruhi tunjangan kehadiran.',
        formula: 'hari hadir × tunjangan per hari',
        suffix: '/ hari',
    },
    overtime_rate_per_hour: {
        label: 'Tarif Lembur per Jam',
        description:
            'Tarif flat untuk setiap jam lembur yang tercatat di presensi. Skema BORONGAN tidak mendapat komponen lembur.',
        formula: 'total jam lembur × tarif per jam',
        suffix: '/ jam',
    },
    absence_divisor_days: {
        label: 'Pembagi Gaji Pokok untuk Absen',
        description:
            'Pembagi gaji pokok bulanan untuk menghitung potongan satu hari absen (ALPA/IZIN) dan tarif harian pegawai yang belum punya tarif harian sendiri.',
        formula: 'gaji pokok ÷ pembagi (ditambah tunjangan hadir)',
        suffix: 'hari',
    },
    sick_days_per_penalty: {
        label: 'Hari Sakit per Satu Potongan',
        description:
            'Sederet hari sakit berturut-turut dihitung sebagai potongan hari dengan pembulatan ke atas. Contoh: 3 hari sakit = 1 hari potongan.',
        formula: 'ceil(hari sakit berturut-turut ÷ nilai)',
        suffix: 'hari',
    },
    penalty_rupiah_per_point: {
        label: 'Tarif Denda per Poin',
        description:
            'Setiap poin pelanggaran presensi dikalikan tarif ini, lalu dibatasi plafon potongan upah.',
        formula: 'total poin × tarif per poin',
        suffix: '/ poin',
    },
    deduction_ceiling_percent: {
        label: 'Plafon Potongan Upah',
        description:
            'Batas maksimal total potongan (absen, denda poin, dan kasbon) terhadap gaji bruto pada periode payroll.',
        formula: 'persen × gaji bruto',
    },
    rounding_step: {
        label: 'Langkah Pembulatan Rupiah',
        description:
            'Disiapkan untuk pembulatan nominal rupiah. Perhitungan payroll saat ini dibulatkan ke 2 desimal.',
        formula: 'pembulatan nominal rupiah',
    },
};

export const VALUE_UNIT: Record<string, string> = {
    MONEY: 'Rp',
    PERCENT: '%',
    INTEGER: 'angka',
    INT: 'angka',
    DAYS: 'hari',
};

export const VALUE_TYPE_OPTIONS = [
    { value: 'MONEY', label: 'Rupiah (MONEY)' },
    { value: 'PERCENT', label: 'Persen (PERCENT)' },
    { value: 'INTEGER', label: 'Angka bulat (INTEGER)' },
    { value: 'DAYS', label: 'Hari (DAYS)' },
];

export const APPLIES_TO_OPTIONS = [
    { value: 'KETERLAMBATAN', label: 'Keterlambatan' },
    { value: 'KETIDAKHADIRAN', label: 'Ketidakhadiran' },
    { value: 'PULANG_CEPAT', label: 'Pulang cepat' },
    { value: 'LAINNYA', label: 'Lainnya' },
];

export const VALUE_HINT: Record<string, string> = {
    MONEY: 'Nominal rupiah tanpa titik, contoh 15000.',
    PERCENT: 'Persen dari nilai acuan, contoh 50 untuk 50%.',
    INTEGER: 'Bilangan bulat, contoh 26.',
    DAYS: 'Jumlah hari, contoh 3.',
};

export const humanizeKey = (key: string) =>
    key
        .split('_')
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');

export const configMeta = (config: Config): ConfigMeta =>
    CONFIG_META[config.config_key] ?? {
        label: humanizeKey(config.config_key),
        description:
            config.description ??
            'Parameter payroll kustom di luar daftar standar.',
        formula: 'nilai dipakai sesuai kunci parameter',
    };

export const displayValueType = (type: string) =>
    type === 'INT' ? 'INTEGER' : type;

export const displayConfigValue = (config: Config): string => {
    const suffix = configMeta(config).suffix;
    const suffixText = suffix ? ` ${suffix}` : '';
    const formatted = new Intl.NumberFormat('id-ID').format(
        Number(config.config_value) || 0,
    );

    if (config.value_type === 'MONEY') {
        return `Rp ${formatted}${suffixText}`;
    }

    if (config.value_type === 'PERCENT') {
        return `${formatted}%`;
    }

    return `${formatted}${suffixText}`;
};

export const appliesToLabel = (value: string) =>
    value.charAt(0).toUpperCase() +
    value.slice(1).toLowerCase().replaceAll('_', ' ');
