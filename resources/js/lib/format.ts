const idr = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
});

const plain = new Intl.NumberFormat('id-ID');

export const rupiah = (value: number): string => idr.format(Number(value) || 0);

export const number = (value: number): string =>
    plain.format(Number(value) || 0);

export const percent = (value: number, digits = 1): string =>
    `${(Number(value) || 0).toLocaleString('id-ID', {
        maximumFractionDigits: digits,
    })}%`;

/** Rp 487,3 jt / Rp 1,2 M / Rp 950 rb */
export const compactRupiah = (value: number): string => {
    const n = Number(value) || 0;
    const abs = Math.abs(n);
    if (abs >= 1_000_000_000) {
        return `Rp ${(n / 1_000_000_000).toLocaleString('id-ID', {
            maximumFractionDigits: 1,
        })} M`;
    }
    if (abs >= 1_000_000) {
        return `Rp ${(n / 1_000_000).toLocaleString('id-ID', {
            maximumFractionDigits: 1,
        })} jt`;
    }
    if (abs >= 1_000) {
        return `Rp ${(n / 1_000).toLocaleString('id-ID', {
            maximumFractionDigits: 0,
        })} rb`;
    }
    return rupiah(n);
};

export const shortDate = (value: string | Date): string => {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
    }).format(date);
};

export const shortMonth = (value: string | Date): string => {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return String(value).slice(0, 3);
    return new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(date);
};

export const dateTime = (value: string | Date): string => {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
};
