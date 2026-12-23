export type CashAdvanceMutationDetail = {
    id: number;
    type: string;
    amount: number;
    principal_after: number;
    outstanding_after: number;
    installment_before: number | null;
    installment_after: number | null;
    payment_channel: string | null;
    occurred_at: string;
    note: string | null;
    created_by: string | null;
    created_at: string | null;
};

export type CashAdvanceDetail = {
    id: number;
    employee_id: number;
    employee: string;
    nip: string;
    principal: number;
    installment: number;
    outstanding: number;
    method: string;
    status: string;
    started_at: string;
    settled_at?: string | null;
    note?: string;
    mutations: CashAdvanceMutationDetail[];
};

export type CashAdvancePolicy = {
    max_principal_percent: number;
    max_installment_percent: number;
};

const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
];

export function readableDate(value?: string): string {
    if (!value) return 'Belum dipilih';

    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);

    if (!match) return value;

    return `${Number(match[3])} ${monthNames[Number(match[2]) - 1]} ${match[1]}`;
}

export function initials(name: string): string {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join('');
}

export function cashAdvanceStatusChip(status: string): string {
    switch (status) {
        case 'ACTIVE':
            return 'chip-ok';
        case 'CANCELLED':
        case 'CANCELED':
            return 'chip-bad';
        case 'PAID':
        case 'LUNAS':
            return 'chip-brand';
        default:
            return 'chip-neutral';
    }
}

export function cashAdvanceStatusLabel(status: string): string {
    switch (status) {
        case 'ACTIVE':
            return 'Aktif';
        case 'CANCELLED':
        case 'CANCELED':
            return 'Dibatalkan';
        case 'PAID':
            return 'Lunas';
        default:
            return status;
    }
}

export function cashAdvanceMethodLabel(method: string): string {
    switch (method) {
        case 'CICIL':
            return 'Cicil · Payroll';
        case 'LUNAS':
            return 'Lunas · Payroll';
        case 'MANUAL':
            return 'Manual · Luar payroll';
        default:
            return method;
    }
}

export function cashAdvanceMutationTypeLabel(type: string): string {
    switch (type) {
        case 'INITIAL':
            return 'Kasbon dibuat';
        case 'PRINCIPAL_ADD':
            return 'Koreksi tambah pokok';
        case 'PRINCIPAL_SUB':
            return 'Koreksi kurang pokok';
        case 'PAYMENT':
            return 'Pembayaran manual';
        case 'PAYROLL_DEDUCTION':
            return 'Potongan payroll';
        case 'INSTALLMENT_CHANGE':
            return 'Ubah cicilan';
        case 'CANCEL':
            return 'Dibatalkan';
        case 'BACKFILL':
            return 'Saldo awal migrasi';
        default:
            return type;
    }
}

export function cashAdvanceChannelLabel(channel?: string | null): string {
    return channel === 'CASH'
        ? 'Tunai'
        : channel === 'TRANSFER'
          ? 'Transfer'
          : '-';
}
