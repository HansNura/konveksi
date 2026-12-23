export type Vendor = {
    id: number;
    name: string;
    code?: string | null;
    term_of_payment?: string | null;
};

export type Warehouse = {
    id: number;
    name: string;
    warehouse_type?: string | null;
};

export type ItemUnitOption = {
    id?: number;
    unit_name: string;
    conversion_ratio: number;
    is_purchase_unit?: boolean;
};

export type Item = {
    id: number;
    sku: string;
    name: string;
    base_unit: string;
    color?: string | null;
    size?: string | null;
    category?: string | null;
    last_purchase_price?: number;
    units?: ItemUnitOption[];
};

export type OrderItem = {
    id: number;
    item_id: number;
    name?: string | null;
    sku?: string | null;
    category?: string | null;
    color?: string | null;
    size?: string | null;
    base_unit?: string | null;
    unit_name: string;
    ordered_qty: number;
    received_qty: number;
    remaining_qty: number;
    ordered_qty_base: number;
    received_qty_base: number;
    conversion_ratio: number;
    unit_price: number;
    subtotal: number;
    progress: number;
};

export type ReceiptItem = {
    id: number;
    po_item_id: number;
    name?: string | null;
    sku?: string | null;
    unit_name: string;
    received_qty: number;
    defect_qty: number;
    base_qty: number;
    unit_price: number;
    actual_unit_price: number;
    base_unit?: string | null;
    lot_number?: string | null;
    color_lot?: string | null;
    roll_serial?: string | null;
    actual_length?: number | null;
};

export type OrderReceipt = {
    id: number;
    gr_number: string;
    receipt_date: string;
    warehouse?: string | null;
    status: string;
    delivery_note_ref?: string | null;
    notes?: string | null;
    received_by?: string | null;
    created_at?: string | null;
    items: ReceiptItem[];
};

export type Order = {
    id: number;
    number: string;
    vendor_id: number;
    vendor?: string | null;
    vendor_code?: string | null;
    vendor_term?: string | null;
    warehouse_id?: number | null;
    warehouse?: string | null;
    warehouse_type?: string | null;
    order_date: string;
    expected_delivery_date?: string | null;
    notes?: string | null;
    status: string;
    requires_approval: boolean;
    total_amount: number;
    created_by?: string | null;
    created_at?: string | null;
    approved_by?: string | null;
    approved_at?: string | null;
    pdf_url: string;
    items_count: number;
    items_fully_received: number;
    progress_percent: number;
    receipt_count: number;
    last_receipt_date?: string | null;
    items: OrderItem[];
    receipts: OrderReceipt[];
};

export const poStatus: Record<string, { label: string; className: string }> = {
    PENDING_APPROVAL: {
        label: 'Menunggu Approval',
        className: 'chip chip-warn',
    },
    APPROVED: { label: 'Disetujui', className: 'chip chip-ok' },
    ORDERED: { label: 'Dipesan', className: 'chip chip-neutral' },
    PARTIALLY_RECEIVED: {
        label: 'Diterima Sebagian',
        className: 'chip chip-warn',
    },
    COMPLETED: { label: 'Selesai', className: 'chip chip-ok' },
    REJECTED: { label: 'Ditolak', className: 'chip chip-bad' },
    CANCELLED: { label: 'Dibatalkan', className: 'chip chip-bad' },
};

export const statusMeta = (status: string) =>
    poStatus[status] ?? { label: status, className: 'chip chip-neutral' };

export const isReceivable = (order: Order): boolean =>
    !['COMPLETED', 'CANCELLED', 'PENDING_APPROVAL', 'REJECTED'].includes(
        order.status,
    );

export const isCancellable = (order: Order): boolean =>
    !['COMPLETED', 'CANCELLED'].includes(order.status) &&
    order.receipt_count === 0;

export const receiptStatusLabel = (status: string): string => {
    const labels: Record<string, string> = {
        RECEIVED: 'Diterima',
        PARTIAL: 'Diterima Sebagian',
        COMPLETED: 'Lengkap',
    };

    return labels[status] ?? status;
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
        .join(' · ');
