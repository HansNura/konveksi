import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FilterBar, { FilterReset } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import SearchableSelect from '@/Components/ui/SearchableSelect';
import SectionHeader from '@/Components/ui/SectionHeader';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePagination } from '@/lib/usePagination';
import { Head, useForm } from '@inertiajs/react';
import { Boxes, Info, PackageSearch, Plus, TriangleAlert } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Warehouse = {
    id: number;
    code: string;
    name: string;
    warehouse_type: string;
};
type Category = { id: number; code: string; name: string };
type Stock = { warehouse_id: number; warehouse: string; qty: number };
type Item = {
    id: number;
    sku: string;
    name: string;
    category: string;
    base_unit: string;
    reorder_point: number;
    stocks: Stock[];
};

const number = (value: number) =>
    new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(
        value || 0,
    );

export default function InventoryIndex({
    warehouses,
    categories,
    items,
    canManage,
}: {
    warehouses: Warehouse[];
    categories: Category[];
    items: Item[];
    canManage: boolean;
}) {
    const [stockQuery, setStockQuery] = useState('');
    const [stockCategory, setStockCategory] = useState('');
    const [lowOnly, setLowOnly] = useState(false);
    const [itemOpen, setItemOpen] = useState(false);
    const [itemClientError, setItemClientError] = useState<string | null>(null);

    const debouncedStockQuery = useDebouncedValue(stockQuery);
    const filteredItems = useMemo(() => {
        const needle = debouncedStockQuery.trim().toLowerCase();

        return items.filter((item) => {
            if (
                needle &&
                ![item.sku, item.name].some((value) =>
                    value.toLowerCase().includes(needle),
                )
            ) {
                return false;
            }
            if (stockCategory && item.category !== stockCategory) return false;
            if (
                lowOnly &&
                !item.stocks.some((stock) => stock.qty <= item.reorder_point)
            ) {
                return false;
            }

            return true;
        });
    }, [items, debouncedStockQuery, stockCategory, lowOnly]);
    const stockPagination = usePagination(filteredItems);
    const lowStockCount = items.filter((item) =>
        item.stocks.some((stock) => stock.qty <= item.reorder_point),
    ).length;
    const zeroStockCount = items.filter((item) =>
        item.stocks.every((stock) => stock.qty <= 0),
    ).length;
    const activeStockFilters = [
        stockQuery.trim(),
        stockCategory,
        lowOnly ? 'low' : '',
    ].filter(Boolean).length;

    const resetStockFilters = () => {
        setStockQuery('');
        setStockCategory('');
        setLowOnly(false);
    };

    const stockChips: FilterChip[] = [];

    if (stockQuery.trim()) {
        stockChips.push({
            key: 'stock-query',
            label: `Cari: “${stockQuery.trim()}”`,
            onClear: () => setStockQuery(''),
        });
    }
    if (stockCategory) {
        stockChips.push({
            key: 'stock-category',
            label: `Kategori: ${stockCategory}`,
            onClear: () => setStockCategory(''),
        });
    }
    if (lowOnly) {
        stockChips.push({
            key: 'stock-low-only',
            label: 'Hanya di bawah reorder',
            onClear: () => setLowOnly(false),
        });
    }

    const itemForm = useForm({
        sku: '',
        name: '',
        category_id: String(categories[0]?.id ?? ''),
        base_unit: 'METER',
        purchase_unit: 'ROLL',
        conversion_ratio: '100',
        last_purchase_price: '',
        sale_price: '',
        reorder_point: '50',
        initial_qty: '0',
        warehouse_id: String(warehouses[0]?.id ?? ''),
        parent_item_id: '',
        color: '',
        size: '',
        valuation_method: 'MOVING_AVERAGE',
    });

    const closeItemForm = () => {
        if (itemForm.processing) return;

        setItemOpen(false);
        setItemClientError(null);
        itemForm.clearErrors();
        itemForm.reset();
    };

    const openItemForm = () => {
        setItemClientError(null);
        itemForm.clearErrors();
        setItemOpen(true);
    };

    const submitItem = (event: FormEvent) => {
        event.preventDefault();

        const fail = (message: string) => setItemClientError(message);
        const data = itemForm.data;
        const initialQty =
            data.initial_qty.trim() === '' ? 0 : Number(data.initial_qty);

        if (!data.sku.trim()) {
            return fail('SKU wajib diisi, misalnya KTN-001.');
        }

        if (!data.name.trim()) {
            return fail(
                'Nama barang wajib diisi agar mudah dicari di tabel stok.',
            );
        }

        if (!data.category_id) {
            return fail('Pilih kategori barang terlebih dahulu.');
        }

        if (!data.base_unit) {
            return fail('Pilih satuan dasar yang dipakai saldo stok.');
        }

        if (data.last_purchase_price.trim() === '') {
            return fail(
                'Harga beli terakhir wajib diisi. Isi 0 bila barang belum pernah dibeli.',
            );
        }

        if (Number(data.last_purchase_price) < 0) {
            return fail('Harga beli terakhir tidak boleh negatif.');
        }

        if (data.sale_price.trim() !== '' && Number(data.sale_price) < 0) {
            return fail('Harga jual tidak boleh negatif.');
        }

        if (
            data.reorder_point.trim() !== '' &&
            Number(data.reorder_point) < 0
        ) {
            return fail('Reorder point tidak boleh negatif.');
        }

        if (
            data.purchase_unit.trim() !== '' &&
            !(Number(data.conversion_ratio) > 0)
        ) {
            return fail(
                'Rasio konversi harus lebih dari 0 bila satuan beli diisi.',
            );
        }

        if (!data.warehouse_id) {
            return fail('Pilih gudang tempat saldo awal dicatat.');
        }

        if (!Number.isFinite(initialQty) || initialQty < 0) {
            return fail('Qty awal harus angka 0 atau lebih.');
        }

        if (data.size.length > 10) {
            return fail('Ukuran maksimal 10 karakter, misalnya M atau 2m.');
        }

        setItemClientError(null);
        itemForm.post(route('inventory.items.store'), {
            onSuccess: () => {
                setItemOpen(false);
                setItemClientError(null);
                itemForm.reset('sku', 'name', 'last_purchase_price');
            },
        });
    };

    const initialQtyValue = Number(itemForm.data.initial_qty || 0);
    const conversionPreview = (() => {
        const ratio = Number(itemForm.data.conversion_ratio);

        if (!itemForm.data.purchase_unit.trim() || !(ratio > 0)) {
            return null;
        }

        return `1 ${itemForm.data.purchase_unit.trim()} = ${number(ratio)} ${itemForm.data.base_unit}`;
    })();
    const selectedWarehouseName =
        warehouses.find(
            (warehouse) => String(warehouse.id) === itemForm.data.warehouse_id,
        )?.name ?? '-';

    const categoryOptions = useMemo(
        () =>
            categories.map((category) => ({
                value: String(category.id),
                label: category.name,
                meta: category.code,
            })),
        [categories],
    );
    const categoryFilterOptions = useMemo(
        () => [
            { value: '', label: 'Semua kategori' },
            ...categories.map((category) => ({
                value: category.name,
                label: category.name,
                description: category.code,
            })),
        ],
        [categories],
    );
    const parentItemOptions = useMemo(
        () => [
            { value: '', label: '— bukan varian —' },
            ...items.map((item) => ({
                value: String(item.id),
                label: item.name,
                description: item.category ?? 'Tanpa kategori',
                meta: item.sku,
            })),
        ],
        [items],
    );
    const warehouseOptions = useMemo(
        () =>
            warehouses.map((warehouse) => ({
                value: String(warehouse.id),
                label: warehouse.name,
                description: `Tipe ${warehouse.warehouse_type}`,
                meta: warehouse.code,
            })),
        [warehouses],
    );

    return (
        <AuthenticatedLayout>
            <Head title="Stok Inventori" />

            <PageHeader
                title="Stok Inventori"
                subtitle="Saldo stok tiap gudang dengan penanda reorder."
                breadcrumb={[{ label: 'Inventori' }, { label: 'Stok' }]}
                actions={
                    canManage && (
                        <button
                            type="button"
                            className="btn btn-ink btn-sm"
                            onClick={openItemForm}
                        >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Tambah Barang
                        </button>
                    )
                }
            />

            <div className="mb-5">
                <PageTabs
                    ariaLabel="Tampilan inventori"
                    tabs={[
                        {
                            label: 'Stok',
                            href: route('inventory.index'),
                            active: !!route().current('inventory.index'),
                        },
                        {
                            label: 'Mutasi',
                            href: route('inventory.movements'),
                            active: !!route().current('inventory.movements'),
                        },
                        {
                            label: 'Transfer',
                            href: route('inventory.transfers'),
                            active: !!route().current('inventory.transfers'),
                        },
                    ]}
                />
            </div>

            <div className="flex flex-col gap-5">
                <KpiGrid>
                    <StatCard
                        label="Total SKU"
                        value={<CountUp value={items.length} />}
                        icon={Boxes}
                        tone="brand"
                        hint={`${warehouses.length} gudang`}
                    />
                    <StatCard
                        label="Di bawah reorder"
                        value={<CountUp value={lowStockCount} />}
                        icon={TriangleAlert}
                        tone="warn"
                    />
                    <StatCard
                        label="Stok nol"
                        value={<CountUp value={zeroStockCount} />}
                        icon={PackageSearch}
                        tone="bad"
                    />
                </KpiGrid>

                <FilterCard
                    title="Filter Stok"
                    description="Saring saldo stok barang pada tabel di bawah."
                    summary={`${filteredItems.length} dari ${items.length} barang`}
                    chips={stockChips}
                    emptyText="Menampilkan semua barang pada semua gudang."
                >
                    <FilterBar
                        columns={4}
                        action={
                            <FilterReset
                                onClick={resetStockFilters}
                                activeCount={activeStockFilters}
                            />
                        }
                    >
                        <TableSearch
                            value={stockQuery}
                            onChange={setStockQuery}
                            placeholder="Cari SKU atau nama barang…"
                        />
                        <label
                            className="sr-only"
                            htmlFor="stock-category-filter"
                        >
                            Filter kategori barang
                        </label>
                        <SearchableSelect
                            id="stock-category-filter"
                            value={stockCategory}
                            onChange={setStockCategory}
                            placeholder="Semua kategori"
                            searchPlaceholder="Cari kategori…"
                            emptyMessage="Kategori tidak ditemukan"
                            options={categoryFilterOptions}
                        />
                        <label className="flex items-center gap-2 px-2 text-xs">
                            <input
                                type="checkbox"
                                checked={lowOnly}
                                onChange={(event) =>
                                    setLowOnly(event.target.checked)
                                }
                            />
                            Hanya di bawah reorder
                        </label>
                    </FilterBar>
                </FilterCard>

                <section className="card p-5 sm:p-6">
                    <SectionHeader
                        title="Stok per Gudang"
                        description={`${filteredItems.length} dari ${items.length} barang pada ${warehouses.length} gudang · penanda kuning berarti di bawah reorder point.`}
                    />

                    <p className="table-hint">
                        Geser ke samping untuk kolom gudang lain →
                    </p>
                    <div className="table-wrap">
                        <table className="data" style={{ minWidth: 720 }}>
                            <thead>
                                <tr>
                                    <th scope="col">SKU / Barang</th>
                                    <th scope="col">Kategori</th>
                                    {warehouses.map((warehouse) => (
                                        <th
                                            scope="col"
                                            key={warehouse.id}
                                            className="text-right"
                                        >
                                            {warehouse.name}
                                        </th>
                                    ))}
                                    <th scope="col" className="text-right">
                                        Reorder
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {stockPagination.paged.map((item) => (
                                    <tr key={item.id}>
                                        <td>
                                            <p className="t-strong font-semibold">
                                                {item.name}
                                            </p>
                                            <p className="t-muted num font-mono text-[11px]">
                                                {item.sku}
                                            </p>
                                        </td>
                                        <td className="whitespace-nowrap">
                                            {item.category ?? '—'}
                                        </td>
                                        {warehouses.map((warehouse) => {
                                            const stock = item.stocks.find(
                                                (row) =>
                                                    row.warehouse_id ===
                                                    warehouse.id,
                                            );
                                            const qty = stock?.qty ?? 0;
                                            const low =
                                                !!stock &&
                                                qty <= item.reorder_point;

                                            return (
                                                <td
                                                    key={warehouse.id}
                                                    className="num whitespace-nowrap text-right"
                                                >
                                                    {low ? (
                                                        <span className="chip chip-warn">
                                                            {number(qty)}{' '}
                                                            {item.base_unit}
                                                        </span>
                                                    ) : (
                                                        <>
                                                            {number(qty)}{' '}
                                                            {item.base_unit}
                                                        </>
                                                    )}
                                                </td>
                                            );
                                        })}
                                        <td className="num t-body whitespace-nowrap text-right">
                                            {number(item.reorder_point)}
                                        </td>
                                    </tr>
                                ))}
                                {filteredItems.length === 0 && (
                                    <tr>
                                        <td colSpan={3 + warehouses.length}>
                                            <EmptyState
                                                icon={PackageSearch}
                                                title="Belum ada barang"
                                                description={
                                                    canManage
                                                        ? 'Tambahkan barang lewat tombol Tambah Barang di kanan atas.'
                                                        : 'Belum ada barang yang terdaftar di gudang.'
                                                }
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <TablePagination
                        page={stockPagination.page}
                        pageCount={stockPagination.pageCount}
                        total={stockPagination.total}
                        perPage={stockPagination.perPage}
                        start={stockPagination.start}
                        onPageChange={stockPagination.setPage}
                        onPerPageChange={stockPagination.setPerPage}
                        label="barang"
                    />
                </section>
            </div>

            {canManage && (
                <FormDialog
                    open={itemOpen}
                    size="form"
                    title="Form Tambah Barang"
                    description="Daftarkan barang baru lengkap dengan satuan, harga acuan, dan saldo awal di gudang terpilih."
                    submitLabel="Simpan Barang"
                    processing={itemForm.processing}
                    onClose={closeItemForm}
                    onSubmit={submitItem}
                    headerExtra={
                        <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                                <Boxes className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <span>
                                <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                    Saldo Awal
                                </span>
                                <span className="t-strong num block text-xs font-bold">
                                    {number(
                                        Number.isFinite(initialQtyValue)
                                            ? initialQtyValue
                                            : 0,
                                    )}{' '}
                                    {itemForm.data.base_unit || 'satuan'}
                                </span>
                            </span>
                        </div>
                    }
                    footerNote={
                        <span className="flex items-center gap-1.5">
                            <Boxes className="h-3.5 w-3.5 shrink-0" />
                            Gudang saldo awal:{' '}
                            <strong className="t-strong">
                                {selectedWarehouseName}
                            </strong>
                            {initialQtyValue > 0
                                ? ` · ${number(initialQtyValue)} ${itemForm.data.base_unit}`
                                : ' · tanpa qty awal'}
                        </span>
                    }
                >
                    <div className="space-y-4 sm:space-y-5">
                        <FormErrorSummary
                            errors={itemClientError ?? itemForm.errors}
                            title="Barang belum dapat disimpan"
                            description="Perbaiki isian yang ditandai, lalu simpan ulang."
                        />

                        <FormGuide
                            title="Panduan singkat"
                            description="Ikuti empat langkah berikut. Bagian bertanda * wajib diisi, sisanya boleh dilewati."
                            steps={[
                                {
                                    title: 'Isi identitas barang',
                                    description:
                                        'SKU harus unik dan mudah dicari; nama dipakai di semua dokumen stok.',
                                },
                                {
                                    title: 'Tentukan satuan & konversi',
                                    description:
                                        'Satuan dasar dipakai saldo stok; satuan beli hanya untuk pembelian.',
                                },
                                {
                                    title: 'Lengkapi harga & reorder',
                                    description:
                                        'Harga acuan menghitung nilai stok; reorder memicu penanda stok menipis.',
                                },
                                {
                                    title: 'Tetapkan saldo awal',
                                    description:
                                        'Qty awal langsung menambah stok pada gudang yang dipilih.',
                                },
                            ]}
                            note="Qty awal dicatat sebagai mutasi INITIAL_BALANCE. Setelah tersimpan, saldo hanya bisa dikoreksi lewat transfer, opname, atau void di halaman Mutasi."
                        />

                        <FormSection
                            step={1}
                            title="Identitas Barang"
                            description="Tentukan kode dan nama barang agar mudah ditemukan saat transaksi."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="SKU"
                                    htmlFor="item-sku"
                                    required
                                    className="md:col-span-5"
                                    hint="Kode unik barang, dipakai di semua dokumen stok."
                                    error={itemForm.errors.sku}
                                >
                                    <input
                                        id="item-sku"
                                        className="input"
                                        maxLength={50}
                                        autoComplete="off"
                                        placeholder="cth. KTN-001"
                                        value={itemForm.data.sku}
                                        onChange={(e) =>
                                            itemForm.setData(
                                                'sku',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Nama barang"
                                    htmlFor="item-name"
                                    required
                                    className="md:col-span-7"
                                    hint="Tulis nama yang dikenali gudang, mis. Kain Cotton Combed 30s."
                                    error={itemForm.errors.name}
                                >
                                    <input
                                        id="item-name"
                                        className="input"
                                        maxLength={150}
                                        placeholder="cth. Kain Cotton Combed"
                                        value={itemForm.data.name}
                                        onChange={(e) =>
                                            itemForm.setData(
                                                'name',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Kategori"
                                    htmlFor="item-category"
                                    required
                                    className="md:col-span-5"
                                    hint="Kategori menentukan filter laporan dan pemisahan gudang."
                                    error={itemForm.errors.category_id}
                                >
                                    <SearchableSelect
                                        id="item-category"
                                        value={itemForm.data.category_id}
                                        onChange={(value) =>
                                            itemForm.setData(
                                                'category_id',
                                                value,
                                            )
                                        }
                                        options={categoryOptions}
                                        placeholder="Pilih kategori"
                                        searchPlaceholder="Cari kategori…"
                                        emptyMessage="Kategori tidak ditemukan"
                                        clearable={false}
                                        invalid={!!itemForm.errors.category_id}
                                        describedBy={
                                            itemForm.errors.category_id
                                                ? 'item-category-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Varian induk"
                                    htmlFor="item-parent"
                                    optional
                                    className="md:col-span-7"
                                    hint="Pilih induk bila barang ini hanya berbeda warna atau ukuran."
                                    error={itemForm.errors.parent_item_id}
                                >
                                    <SearchableSelect
                                        id="item-parent"
                                        value={itemForm.data.parent_item_id}
                                        onChange={(value) =>
                                            itemForm.setData(
                                                'parent_item_id',
                                                value,
                                            )
                                        }
                                        options={parentItemOptions}
                                        placeholder="Ketik atau pilih induk varian…"
                                        searchPlaceholder="Cari SKU atau nama barang…"
                                        emptyMessage="Barang tidak ditemukan"
                                        invalid={
                                            !!itemForm.errors.parent_item_id
                                        }
                                        describedBy={
                                            itemForm.errors.parent_item_id
                                                ? 'item-parent-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Warna"
                                    htmlFor="item-color"
                                    optional
                                    className="md:col-span-6"
                                    hint="Dipakai saat pencarian dan pemisahan lot."
                                    error={itemForm.errors.color}
                                >
                                    <input
                                        id="item-color"
                                        className="input"
                                        maxLength={50}
                                        placeholder="cth. Putih"
                                        value={itemForm.data.color}
                                        onChange={(e) =>
                                            itemForm.setData(
                                                'color',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Ukuran"
                                    htmlFor="item-size"
                                    optional
                                    className="md:col-span-6"
                                    hint="Maksimal 10 karakter, mis. M atau 2m."
                                    error={itemForm.errors.size}
                                >
                                    <input
                                        id="item-size"
                                        className="input"
                                        maxLength={10}
                                        placeholder="cth. M / 2m"
                                        value={itemForm.data.size}
                                        onChange={(e) =>
                                            itemForm.setData(
                                                'size',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                            </div>
                        </FormSection>

                        <FormSection
                            step={2}
                            title="Satuan & Konversi"
                            description="Tentukan satuan saldo dan cara pembelian agar qty tidak salah hitung."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Satuan dasar"
                                    htmlFor="item-base-unit"
                                    required
                                    className="md:col-span-4"
                                    hint="Satuan terkecil yang dipakai saldo stok, mis. METER."
                                    error={itemForm.errors.base_unit}
                                >
                                    <select
                                        id="item-base-unit"
                                        className="select"
                                        value={itemForm.data.base_unit}
                                        onChange={(e) =>
                                            itemForm.setData(
                                                'base_unit',
                                                e.target.value,
                                            )
                                        }
                                    >
                                        {[
                                            'METER',
                                            'PCS',
                                            'BUAH',
                                            'KG',
                                            'PACK',
                                        ].map((unit) => (
                                            <option key={unit} value={unit}>
                                                {unit}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                                <Field
                                    label="Satuan beli"
                                    htmlFor="item-purchase-unit"
                                    optional
                                    className="md:col-span-4"
                                    hint="Satuan dari vendor, mis. ROLL. Kosongkan bila tidak ada."
                                    error={itemForm.errors.purchase_unit}
                                >
                                    <input
                                        id="item-purchase-unit"
                                        className="input"
                                        maxLength={30}
                                        placeholder="cth. ROLL"
                                        value={itemForm.data.purchase_unit}
                                        onChange={(e) =>
                                            itemForm.setData(
                                                'purchase_unit',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Rasio konversi"
                                    htmlFor="item-conversion-ratio"
                                    optional
                                    className="md:col-span-4"
                                    hint="Jumlah satuan dasar dalam 1 satuan beli."
                                    error={itemForm.errors.conversion_ratio}
                                >
                                    <input
                                        id="item-conversion-ratio"
                                        type="number"
                                        min="0.0001"
                                        step="0.0001"
                                        className="input num"
                                        placeholder="cth. 100"
                                        value={itemForm.data.conversion_ratio}
                                        onChange={(e) =>
                                            itemForm.setData(
                                                'conversion_ratio',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                            </div>

                            <p className="t-muted mt-3 flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[11px]">
                                <Info
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--brand)]"
                                    aria-hidden="true"
                                />
                                <span>
                                    {conversionPreview ? (
                                        <>
                                            Konversi terbaca:{' '}
                                            <strong className="num t-strong">
                                                {conversionPreview}
                                            </strong>{' '}
                                            — pembelian 1 satuan beli otomatis
                                            menjadi{' '}
                                            {number(
                                                Number(
                                                    itemForm.data
                                                        .conversion_ratio,
                                                ),
                                            )}{' '}
                                            {itemForm.data.base_unit} di stok.
                                        </>
                                    ) : (
                                        'Isi satuan beli dan rasio konversi agar pembelian bisa langsung dikonversi ke satuan dasar. Kosongkan bila barang selalu dibeli dalam satuan dasar.'
                                    )}
                                </span>
                            </p>
                        </FormSection>

                        <FormSection
                            step={3}
                            title="Harga & Reorder"
                            description="Harga acuan dipakai menghitung nilai stok dan memicu peringatan stok menipis."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Harga beli terakhir"
                                    htmlFor="item-last-price"
                                    required
                                    className="md:col-span-4"
                                    hint="Harga per satuan dasar. Isi 0 bila belum pernah membeli."
                                    error={itemForm.errors.last_purchase_price}
                                >
                                    <input
                                        id="item-last-price"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        className="input num"
                                        placeholder="cth. 45000"
                                        value={
                                            itemForm.data.last_purchase_price
                                        }
                                        onChange={(e) =>
                                            itemForm.setData(
                                                'last_purchase_price',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Harga jual"
                                    htmlFor="item-sale-price"
                                    optional
                                    className="md:col-span-4"
                                    hint="Dipakai sebagai acuan harga jual barang jadi."
                                    error={itemForm.errors.sale_price}
                                >
                                    <input
                                        id="item-sale-price"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        className="input num"
                                        placeholder="Kosongkan bila tidak dijual"
                                        value={itemForm.data.sale_price}
                                        onChange={(e) =>
                                            itemForm.setData(
                                                'sale_price',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Reorder point"
                                    htmlFor="item-reorder-point"
                                    optional
                                    className="md:col-span-4"
                                    hint="Batas qty yang memunculkan penanda stok menipis."
                                    error={itemForm.errors.reorder_point}
                                >
                                    <input
                                        id="item-reorder-point"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        className="input num"
                                        placeholder="cth. 50"
                                        value={itemForm.data.reorder_point}
                                        onChange={(e) =>
                                            itemForm.setData(
                                                'reorder_point',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Metode valuasi"
                                    htmlFor="item-valuation"
                                    className="md:col-span-4"
                                    locked
                                    hint="Sistem hanya memakai rata-rata bergerak agar nilai stok konsisten."
                                >
                                    <select
                                        id="item-valuation"
                                        className="select"
                                        disabled
                                        value={itemForm.data.valuation_method}
                                        onChange={(e) =>
                                            itemForm.setData(
                                                'valuation_method',
                                                e.target.value,
                                            )
                                        }
                                    >
                                        <option value="MOVING_AVERAGE">
                                            Rata-rata bergerak
                                        </option>
                                    </select>
                                </Field>
                            </div>
                        </FormSection>

                        <FormSection
                            step={4}
                            title="Saldo Awal"
                            description="Tentukan gudang dan qty yang sudah ada saat barang didaftarkan."
                            accent
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Gudang awal"
                                    htmlFor="item-warehouse"
                                    required
                                    className="md:col-span-7"
                                    hint="Saldo awal hanya dicatat di gudang ini; gudang lain dimulai dari 0."
                                    error={itemForm.errors.warehouse_id}
                                >
                                    <SearchableSelect
                                        id="item-warehouse"
                                        value={itemForm.data.warehouse_id}
                                        onChange={(value) =>
                                            itemForm.setData(
                                                'warehouse_id',
                                                value,
                                            )
                                        }
                                        options={warehouseOptions}
                                        placeholder="Pilih gudang"
                                        searchPlaceholder="Cari gudang…"
                                        emptyMessage="Gudang tidak ditemukan"
                                        clearable={false}
                                        invalid={!!itemForm.errors.warehouse_id}
                                        describedBy={
                                            itemForm.errors.warehouse_id
                                                ? 'item-warehouse-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Qty awal"
                                    htmlFor="item-initial-qty"
                                    required
                                    className="md:col-span-5"
                                    hint={`Dalam ${itemForm.data.base_unit}. Isi 0 bila stok fisik belum ada.`}
                                    error={itemForm.errors.initial_qty}
                                >
                                    <input
                                        id="item-initial-qty"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        className="input num"
                                        placeholder="0"
                                        value={itemForm.data.initial_qty}
                                        onChange={(e) =>
                                            itemForm.setData(
                                                'initial_qty',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                            </div>

                            <p className="t-muted mt-3 flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[11px]">
                                <Info
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warn)]"
                                    aria-hidden="true"
                                />
                                <span>
                                    Qty awal{' '}
                                    <strong className="num t-strong">
                                        {number(
                                            Number.isFinite(initialQtyValue)
                                                ? initialQtyValue
                                                : 0,
                                        )}{' '}
                                        {itemForm.data.base_unit}
                                    </strong>{' '}
                                    akan masuk ke {selectedWarehouseName} dan
                                    tercatat sebagai mutasi{' '}
                                    <strong className="t-strong">
                                        INITIAL_BALANCE
                                    </strong>{' '}
                                    di ledger stok. Qty 0 tetap membuat saldo
                                    awal bernilai nol tanpa jurnal.
                                </span>
                            </p>
                        </FormSection>
                    </div>
                </FormDialog>
            )}
        </AuthenticatedLayout>
    );
}
