export type StatusMeta = {
    label: string;
    className: string;
};

export const presenceStatusMeta: Record<string, StatusMeta> = {
    UNRECORDED: { label: 'Belum absen', className: 'chip chip-warn' },
    HADIR: { label: 'Hadir', className: 'chip chip-ok' },
    IZIN: { label: 'Izin', className: 'chip chip-info' },
    SAKIT: { label: 'Sakit', className: 'chip chip-violet' },
    SAKIT_SURAT: { label: 'Sakit (surat)', className: 'chip chip-violet' },
    SAKIT_TANPA_SURAT: {
        label: 'Sakit (tanpa surat)',
        className: 'chip chip-violet',
    },
    DINAS_LUAR: { label: 'Dinas Luar', className: 'chip chip-brand' },
    ALPA: { label: 'Alpa', className: 'chip chip-bad' },
};

export const punctualityStatusMeta: Record<string, StatusMeta> = {
    TEPAT_WAKTU: { label: 'Tepat', className: 'status status-ok' },
    TERLAMBAT_1: { label: 'Telat 1', className: 'status status-warn' },
    TERLAMBAT_2: { label: 'Telat 2', className: 'status status-warn' },
    PULANG_CEPAT: { label: 'Pulang cepat', className: 'status status-bad' },
};
