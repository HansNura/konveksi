export type Customer = {
    id: number;
    code?: string | null;
    name: string;
    pic_name?: string | null;
    phone?: string | null;
    shipping_address?: string | null;
    email?: string | null;
};

export type Warehouse = {
    id: number;
    code?: string | null;
    name: string;
    warehouse_type?: string | null;
};

export type StockRow = {
    warehouse_id: number;
    qty: number;
};

export type Item = {
    id: number;
    sku: string;
    name: string;
    base_unit: string;
    color?: string | null;
    size?: string | null;
    category?: string | null;
    category_code?: string | null;
    stocks?: StockRow[];
};

export type DeliveryItem = {
    id: number;
    item_id: number;
    name?: string | null;
    sku?: string | null;
    color?: string | null;
    size?: string | null;
    category?: string | null;
    unit_name: string;
    qty: number;
};

export type Delivery = {
    id: number;
    number: string;
    customer_id: number;
    customer?: string | null;
    customer_code?: string | null;
    customer_pic?: string | null;
    customer_phone?: string | null;
    warehouse_id: number;
    warehouse?: string | null;
    warehouse_code?: string | null;
    date: string;
    destination_address?: string | null;
    expedition_name?: string | null;
    vehicle_plate_number?: string | null;
    driver_name?: string | null;
    notes?: string | null;
    return_reason?: string | null;
    status: string;
    pdf_url: string;
    created_by?: string | null;
    created_at?: string | null;
    updated_at?: string | null;
    total_qty: number;
    items_count: number;
    items: DeliveryItem[];
};

export const deliveryStatus: Record<
    string,
    { label: string; className: string }
> = {
    PREPARED: { label: 'Disiapkan', className: 'chip chip-neutral' },
    IN_TRANSIT: { label: 'Dalam perjalanan', className: 'chip chip-warn' },
    DELIVERED: { label: 'Terkirim', className: 'chip chip-ok' },
    RETURNED: { label: 'Diretur', className: 'chip chip-bad' },
    CANCELLED: { label: 'Dibatalkan', className: 'chip chip-bad' },
};

export const statusMeta = (status: string) =>
    deliveryStatus[status] ?? {
        label: status,
        className: 'chip chip-neutral',
    };

export const statusTransitions: Record<string, string[]> = {
    PREPARED: ['IN_TRANSIT'],
    IN_TRANSIT: ['DELIVERED', 'RETURNED'],
    DELIVERED: ['RETURNED'],
};

export const transitionLabel: Record<string, string> = {
    IN_TRANSIT: 'Kirim Barang',
    DELIVERED: 'Tandai Terkirim',
    RETURNED: 'Retur Pelanggan',
};

export const transitionHint: Record<string, string> = {
    IN_TRANSIT: 'Mulai perjalanan; stok tetap',
    DELIVERED: 'Barang sampai di pelanggan',
    RETURNED: 'Barang kembali; stok dikembalikan',
};

export const dateLabel = (value?: string | null): string => {
    if (!value) return '—';

    const [year, month, day] = value.slice(0, 10).split('-');

    return year && month && day ? `${day}/${month}/${year}` : value;
};

export const dateTimeLabel = (value?: string | null): string => {
    if (!value) return '—';

    const date = new Date(value.replace(' ', 'T'));

    if (Number.isNaN(date.getTime())) return value;

    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
};

const qtyFormat = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2,
});

export const qtyNumber = (value: number): string =>
    qtyFormat.format(Number(value) || 0);

export const variantLabel = (item: {
    color?: string | null;
    size?: string | null;
}): string =>
    [
        item.color ? `Warna ${item.color}` : null,
        item.size ? `Ukuran ${item.size}` : null,
    ]
        .filter(Boolean)
        .join(' · ') || 'Tanpa varian';
