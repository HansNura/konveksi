<?php

namespace Database\Seeders;

use App\Models\AttendanceLog;
use App\Models\AuditTrailLog;
use App\Models\CashAdvance;
use App\Models\Customer;
use App\Models\DeliveryOrder;
use App\Models\Employee;
use App\Models\EmployeeSalaryHistory;
use App\Models\GoodsReceipt;
use App\Models\InventoryItem;
use App\Models\InventoryLedger;
use App\Models\InventoryStock;
use App\Models\ItemCategory;
use App\Models\ItemLot;
use App\Models\ItemUnit;
use App\Models\ItemVendorHistory;
use App\Models\JobRole;
use App\Models\Notification;
use App\Models\Payroll;
use App\Models\PieceRateRate;
use App\Models\PurchaseOrder;
use App\Models\SalaryLevel;
use App\Models\SpkProduction;
use App\Models\StockOpname;
use App\Models\User;
use App\Models\Vendor;
use App\Models\Warehouse;
use App\Models\WarehouseTransfer;
use App\Models\WorkCalendar;
use App\Models\WorkSchedule;
use App\Services\PayrollCalculator;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;

class WildShellDemoSeeder extends Seeder
{
    private const SEED_YEAR = 2026;

    public function run(): void
    {
        if (! User::where('username', 'admin_konveksi')->exists()) {
            $this->call(InitialSetupSeeder::class);
        }

        mt_srand(20261211);

        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $direksi = User::where('username', 'direksi')->first() ?? $admin;

        DB::transaction(function () use ($admin, $direksi) {
            $this->seedMaster($admin);
            $this->seedEmployees($admin);
            $this->seedAttendance();
            $this->seedPurchaseOrders($admin);
            $this->seedSpk($admin);
            $this->seedDeliveries($admin);
            $this->seedTransfers($admin);
            $this->seedOpnames($admin, $direksi);
            $this->seedCashAdvances($admin);
            $this->seedPayroll($admin, $direksi);
            $this->seedAuditAndNotifications($admin, $direksi);
        });

        InventoryStock::where('qty', '<', 0)
            ->where('qty', '>', -0.001)
            ->update(['qty' => 0]);

        $this->command?->info('WildShell demo data siap. Login admin_konveksi / password.');
    }

    private function seedMaster(User $admin): void
    {
        $categories = [
            'KAI' => 'Bahan Baku Kain Outdoor',
            'AKS' => 'Aksesoris & Trim',
            'JDI' => 'Barang Jadi WildShell',
        ];
        foreach ($categories as $code => $name) {
            ItemCategory::firstOrCreate(['code' => $code], ['name' => $name]);
        }

        $warehouses = [
            ['KAIN', 'Gudang Kain Utama', 'KAIN'],
            ['KAIN2', 'Gudang Kain Cutting', 'KAIN'],
            ['AKSESORIS', 'Gudang Aksesoris', 'AKSESORIS'],
            ['BARANG_JADI', 'Gudang Barang Jadi', 'BARANG_JADI'],
            ['TRANSIT', 'Gudang Transit Ekspedisi', 'BARANG_JADI'],
        ];
        foreach ($warehouses as [$code, $name, $type]) {
            Warehouse::firstOrCreate(
                ['code' => $code],
                ['name' => $name, 'warehouse_type' => $type, 'is_active' => true]
            );
        }

        $vendors = [
            ['VND-WS-001', 'PT Sinar Tekstil Bandung', 'Hendra Gunawan', '022-4201101', 'Jl. Cigondewah Kaler No. 18, Bandung', 'TEMPO 30'],
            ['VND-WS-002', 'CV Kain Nusantara', 'Rina Kusuma', '022-4212202', 'Jl. Sukajadi No. 77, Bandung', 'TEMPO 14'],
            ['VND-WS-003', 'PT Zipper Prima', 'Yudi Hartono', '021-5512303', 'Kawasan Industri Pulogadung, Jakarta', 'TEMPO 30'],
            ['VND-WS-004', 'CV Aksesoris Cimahi', 'Siti Rahayu', '022-6624404', 'Jl. Baros No. 12, Cimahi', 'CASH'],
            ['VND-WS-005', 'PT Webbing Indonesia', 'Agus Setiawan', '021-8975505', 'Tangerang, Banten', 'TEMPO 14'],
            ['VND-WS-006', 'PT Foam Outdoor', 'Dewi Anggraini', '022-7806606', 'Jl. Soekarno Hatta, Bandung', 'TEMPO 30'],
            ['VND-WS-007', 'CV Benang Mas', 'Lina Marlina', '022-5407707', 'Jl. Kopo No. 201, Bandung', 'CASH'],
            ['VND-WS-008', 'PT Cordura Asia', 'Bambang Wijaya', '021-6608808', 'Jakarta Barat', 'TEMPO 45'],
            ['VND-WS-009', 'CV Label Kreatif', 'Fajar Nugraha', '022-5209909', 'Jl. Buah Batu, Bandung', 'TEMPO 14'],
            ['VND-WS-010', 'PT Tenda Nusantara', 'Rudi Kurnia', '022-7801010', 'Jl. Raya Lembang, Bandung', 'TEMPO 30'],
            ['VND-WS-011', 'CV Mesh Tekstil', 'Nadia Putri', '022-7301111', 'Jl. Moh. Toha, Bandung', 'CASH'],
            ['VND-WS-012', 'PT Garmen Komponen', 'Iwan Setiadi', '022-6101212', 'Jl. Leuwigajah, Cimahi', 'TEMPO 30'],
        ];
        foreach ($vendors as [$code, $name, $pic, $phone, $address, $term]) {
            Vendor::firstOrCreate(
                ['code' => $code],
                [
                    'name' => $name,
                    'pic_name' => $pic,
                    'phone' => $phone,
                    'address' => $address,
                    'term_of_payment' => $term,
                    'is_active' => true,
                ]
            );
        }

        $customers = [
            ['CUST-WS-001', 'Outdoor Seeker Bandung', 'Raka Pratama', '0812-2200-1001', 'Jl. Dago No. 45, Bandung'],
            ['CUST-WS-002', 'Rimba Supply Jakarta', 'Maya Sari', '0812-2200-1002', 'Jl. Kemang Raya No. 8, Jakarta'],
            ['CUST-WS-003', 'Toko Puncak Outdoor', 'Dedi Firmansyah', '0812-2200-1003', 'Jl. Raya Puncak KM 72, Bogor'],
            ['CUST-WS-004', 'Mapala Nusantara', 'Ayu Lestari', '0812-2200-1004', 'Kampus UI Depok'],
            ['CUST-WS-005', 'Distributor Sumatra Utara', 'Jonatan Siregar', '0812-2200-1005', 'Jl. Gatot Subroto, Medan'],
            ['CUST-WS-006', 'Retail Surabaya Outdoor', 'Putri Wulandari', '0812-2200-1006', 'Jl. Darmo No. 21, Surabaya'],
            ['CUST-WS-007', 'Komunitas Jelajah Yogya', 'Arif Hidayat', '0812-2200-1007', 'Jl. Kaliurang KM 8, Yogyakarta'],
            ['CUST-WS-008', 'CV Alam Raya', 'Sinta Dewi', '0812-2200-1008', 'Jl. Ahmad Yani, Bandung'],
            ['CUST-WS-009', 'Toko Ekspedisi Malino', 'Rahmat Saleh', '0812-2200-1009', 'Jl. Raya Malino, Gowa'],
            ['CUST-WS-010', 'Distributor Kalimantan', 'Yohanes Tan', '0812-2200-1010', 'Jl. Ahmad Yani, Balikpapan'],
            ['CUST-WS-011', 'Bumi Perkemahan Lembang', 'Nur Aisyah', '0812-2200-1011', 'Jl. Kolonel Masturi, Lembang'],
            ['CUST-WS-012', 'Reseller Bali Outdoor', 'Komang Wirawan', '0812-2200-1012', 'Jl. Sunset Road, Denpasar'],
            ['CUST-WS-013', 'Toko Gunung Semarang', 'Bagus Prakoso', '0812-2200-1013', 'Jl. Pandanaran, Semarang'],
            ['CUST-WS-014', 'Koperasi Karyawan PT Trip', 'Wulan Sari', '0812-2200-1014', 'Jl. Soekarno Hatta, Bandung'],
            ['CUST-WS-015', 'Marketplace Official Store', 'Admin Marketplace', '0812-2200-1015', 'Gudang Ekspedisi Cakung, Jakarta'],
        ];
        foreach ($customers as [$code, $name, $pic, $phone, $address]) {
            Customer::firstOrCreate(
                ['code' => $code],
                [
                    'name' => $name,
                    'pic_name' => $pic,
                    'phone' => $phone,
                    'shipping_address' => $address,
                    'is_active' => true,
                ]
            );
        }

        $warehouseMap = Warehouse::all()->keyBy('code');
        $categoryMap = ItemCategory::all()->keyBy('code');
        $created = 0;

        foreach ($this->itemCatalog() as $index => $row) {
            $item = InventoryItem::firstOrCreate(
                ['sku' => $row['sku']],
                [
                    'name' => $row['name'],
                    'category_id' => $categoryMap[$row['category']]->id,
                    'color' => $row['color'] ?? null,
                    'size' => $row['size'] ?? null,
                    'last_purchase_price' => $row['cost'],
                    'avg_cost' => $row['cost'],
                    'sale_price' => $row['sale'] ?? null,
                    'base_unit' => $row['unit'],
                    'valuation_method' => 'MOVING_AVERAGE',
                    'reorder_point' => $row['reorder'],
                    'is_active' => true,
                ]
            );

            if (! $item->wasRecentlyCreated) {
                continue;
            }

            $created++;
            $this->seedInitialItemStock($item, $row, $index, $warehouseMap, $admin);
        }

        $this->command?->info("WildShell master: {$created} SKU baru.");
    }

    private function itemCatalog(): array
    {
        $fabrics = [
            ['WS-KAI-001', 'Cordura 600D Hitam', 'Hitam', 87000, 180],
            ['WS-KAI-002', 'Cordura 600D Olive', 'Olive', 89000, 160],
            ['WS-KAI-003', 'Ripstop Nylon 210T Navy', 'Navy', 42000, 220],
            ['WS-KAI-004', 'Ripstop Nylon 210T Black', 'Hitam', 42000, 220],
            ['WS-KAI-005', 'Taslan Polyester Grey', 'Abu', 38000, 200],
            ['WS-KAI-006', 'Taslan Polyester Sand', 'Sand', 38000, 160],
            ['WS-KAI-007', 'Taffeta 190T Biru', 'Biru', 26000, 240],
            ['WS-KAI-008', 'Taffeta 190T Merah', 'Merah', 26000, 120],
            ['WS-KAI-009', 'Dri-Fit Jersey Hitam', 'Hitam', 35000, 260],
            ['WS-KAI-010', 'Dri-Fit Jersey Putih', 'Putih', 35000, 220],
            ['WS-KAI-011', 'Fleece Polar Abu', 'Abu', 68000, 180],
            ['WS-KAI-012', 'Fleece Polar Cream', 'Cream', 68000, 140],
            ['WS-KAI-013', 'Mesh 3D Hitam', 'Hitam', 29000, 180],
            ['WS-KAI-014', 'Mesh 3D Navy', 'Navy', 29000, 160],
            ['WS-KAI-015', 'Nylon Oxford 420D', 'Hitam', 54000, 200],
            ['WS-KAI-016', 'Nylon Oxford 420D Khaki', 'Khaki', 54000, 150],
            ['WS-KAI-017', 'Polyester Pongee', 'Hitam', 24000, 300],
            ['WS-KAI-018', 'Polyester Pongee Putih', 'Putih', 24000, 180],
            ['WS-KAI-019', 'Kanvas Drill Kahaki', 'Khaki', 48000, 160],
            ['WS-KAI-020', 'Kanvas Drill Hitam', 'Hitam', 48000, 200],
            ['WS-KAI-021', 'Parasut Crinkle Grey', 'Abu', 33000, 180],
            ['WS-KAI-022', 'Parasut Crinkle Black', 'Hitam', 33000, 200],
            ['WS-KAI-023', 'Softshell 3 Layer', 'Hitam', 125000, 100],
            ['WS-KAI-024', 'Softshell 3 Layer Navy', 'Navy', 125000, 80],
            ['WS-KAI-025', 'Lining Mesh Putih', 'Putih', 18000, 260],
            ['WS-KAI-026', 'Lining Tricot Hitam', 'Hitam', 21000, 240],
        ];
        $accessories = [
            ['WS-AKS-001', 'Zipper YKK Vislon #5 Hitam', 8500, 400],
            ['WS-AKS-002', 'Zipper YKK Vislon #5 Navy', 8500, 300],
            ['WS-AKS-003', 'Zipper Waterproof #8', 15500, 240],
            ['WS-AKS-004', 'Buckle Side Release 25mm', 3200, 500],
            ['WS-AKS-005', 'Buckle Cam Lock 20mm', 4800, 400],
            ['WS-AKS-006', 'Webbing Nylon 25mm Hitam', 6500, 600],
            ['WS-AKS-007', 'Webbing Nylon 25mm Olive', 6500, 400],
            ['WS-AKS-008', 'Cord Lock Elastic', 1800, 800],
            ['WS-AKS-009', 'Stopper Tali Plastik', 900, 1000],
            ['WS-AKS-010', 'Foam PE 10mm', 12000, 300],
            ['WS-AKS-011', 'Foam EVA 5mm', 9500, 350],
            ['WS-AKS-012', 'Label Woven WildShell', 1200, 800],
            ['WS-AKS-013', 'Patch Logo Rubber', 2500, 500],
            ['WS-AKS-014', 'Velcro Hook Loop 25mm', 3500, 600],
            ['WS-AKS-015', 'Benang Jahit Polyester Hitam', 4500, 700],
            ['WS-AKS-016', 'Benang Jahit Polyester Navy', 4500, 400],
            ['WS-AKS-017', 'Elastic Band 20mm', 2200, 500],
            ['WS-AKS-018', 'Drawcord 3mm', 1500, 900],
            ['WS-AKS-019', 'Mesh Pad Shoulder', 6000, 300],
            ['WS-AKS-020', 'Reflective Tape 20mm', 4200, 350],
            ['WS-AKS-021', 'Kancing Snap Metal', 1100, 800],
            ['WS-AKS-022', 'Ring D 25mm', 1900, 500],
            ['WS-AKS-023', 'Hook Buckle Metal', 2800, 450],
            ['WS-AKS-024', 'Tali Elastic Shock Cord 4mm', 3200, 400],
            ['WS-AKS-025', 'Furing Tas 210D', 7800, 380],
            ['WS-AKS-026', 'Busa Hardshell 8mm', 14500, 260],
            ['WS-AKS-027', 'Kain Jaring Kantong', 6800, 340],
            ['WS-AKS-028', 'Plastik Packaging Ziplock', 800, 1200],
        ];
        $finished = [
            ['WS-JD-001', 'Jaket Jelajah Series', 315000, 375000, 'Hitam', 'M'],
            ['WS-JD-002', 'Jaket Puffer Habema', 265000, 325000, 'Hitam', 'L'],
            ['WS-JD-003', 'Jaket Gorpcore Ranger Waterproof', 278000, 350000, 'Olive', 'M'],
            ['WS-JD-004', 'Rain Jacket Truelight Waterproof', 245000, 295000, 'Navy', 'L'],
            ['WS-JD-005', 'Jaket Ultralight Labuan', 230000, 275000, 'Abu', 'M'],
            ['WS-JD-006', 'Windbreaker Quetta Series', 275000, 310000, 'Biru', 'L'],
            ['WS-JD-007', 'Jaket Trail Running Taranaki', 265000, 295000, 'Hitam', 'M'],
            ['WS-JD-008', 'Jaket Gorpcore Aura Waterproof', 329000, 385000, 'Cream', 'L'],
            ['WS-JD-009', 'Jaket Gorpcore Marvik Series', 375000, 410000, 'Hitam', 'M'],
            ['WS-JD-010', 'Jaket Expedition Series', 350000, 390000, 'Navy', 'L'],
            ['WS-JD-011', 'Jaket Gorpcore Trango 3 Layer', 325000, 409000, 'Olive', 'M'],
            ['WS-JD-012', 'Jaket Gorpcore Tectona Waterproof', 350000, 390000, 'Khaki', 'L'],
            ['WS-JD-013', 'Jaket Grandis Fleece Ripstop', 215000, 260000, 'Abu', 'M'],
            ['WS-JD-014', 'Jaket Edelweis Gorpcore', 265000, 350000, 'Cream', 'L'],
            ['WS-JD-015', 'Jaket Caldera Gorpcore', 435000, 475000, 'Hitam', 'XL'],
            ['WS-JD-016', 'Celana Cargo Malabar Parasut', 145000, 185000, 'Khaki', 'M'],
            ['WS-JD-017', 'Celana Cargo Malabar Hitam', 145000, 185000, 'Hitam', 'L'],
            ['WS-JD-018', 'Kalingga Baggy Pants', 225000, 265000, 'Navy', 'M'],
            ['WS-JD-019', 'Trackpants Quetta', 175000, 210000, 'Hitam', 'L'],
            ['WS-JD-020', 'Jaket Rompi Running Fuzia', 225000, 260000, 'Biru', 'M'],
            ['WS-JD-021', 'Raincoat Sentani Series', 293250, 345000, 'Navy', 'L'],
            ['WS-JD-022', 'Celana Training WildShell', 155000, 190000, 'Hitam', 'M'],
            ['WS-JD-023', 'Jaket Training Quetta', 195000, 235000, 'Abu', 'L'],
            ['WS-JD-024', 'Backpack Kigamani 22L', 385000, 430000, 'Hitam', null],
            ['WS-JD-025', 'Backpack Kigamani 35L', 465000, 520000, 'Olive', null],
            ['WS-JD-026', 'Hydropack Fuzia 10L', 225000, 265000, 'Biru', null],
            ['WS-JD-027', 'Daypack Jelajah 18L', 295000, 340000, 'Hitam', null],
            ['WS-JD-028', 'Sling Bag Outdoor', 175000, 210000, 'Khaki', null],
            ['WS-JD-029', 'Tas Pinggang Tactical', 145000, 180000, 'Hitam', null],
            ['WS-JD-030', 'Dry Bag 20L', 185000, 220000, 'Navy', null],
            ['WS-JD-031', 'Carrier Bag WildShell', 120000, 150000, 'Hitam', null],
            ['WS-JD-032', 'Tenda Navageo 4 Person', 1012500, 1125000, 'Olive', null],
            ['WS-JD-033', 'Tenda Romant 2 Person', 1485000, 1650000, 'Khaki', null],
            ['WS-JD-034', 'Tenda Rimba 4 Person', 1950000, 2200000, 'Navy', null],
            ['WS-JD-035', 'Flysheet WildShell 3x3', 485000, 550000, 'Olive', null],
            ['WS-JD-036', 'Tenda Malino 2 Person', 1250000, 1425000, 'Hitam', null],
            ['WS-JD-037', 'Sleeping Bag Malino', 425000, 495000, 'Navy', null],
            ['WS-JD-038', 'Sleeping Bag Compact', 325000, 380000, 'Hitam', null],
            ['WS-JD-039', 'Matras Camping Orion', 185000, 220000, 'Abu', null],
            ['WS-JD-040', 'Kompor Camping Kotak Mini', 110000, 135000, 'Hitam', null],
            ['WS-JD-041', 'Lampu Camping Orion RGB', 195000, 235000, 'Hitam', null],
            ['WS-JD-042', 'Kursi Lipat Outdoor', 225000, 270000, 'Khaki', null],
            ['WS-JD-043', 'Meja Lipat Camping', 385000, 450000, 'Hitam', null],
            ['WS-JD-044', 'Hammock WildShell', 210000, 250000, 'Olive', null],
            ['WS-JD-045', 'Tikar Piknik Waterproof', 95000, 120000, 'Cream', null],
        ];

        $rows = [];
        foreach ($fabrics as $i => [$sku, $name, $color, $cost, $reorder]) {
            $rows[] = [
                'sku' => $sku, 'name' => $name, 'category' => 'KAI', 'unit' => 'METER',
                'cost' => $cost, 'reorder' => $reorder, 'color' => $color,
                'qty' => 520 + (($i * 137) % 1200),
            ];
        }
        foreach ($accessories as $i => [$sku, $name, $cost, $reorder]) {
            $rows[] = [
                'sku' => $sku, 'name' => $name, 'category' => 'AKS', 'unit' => 'PCS',
                'cost' => $cost, 'reorder' => $reorder, 'color' => null,
                'qty' => 700 + (($i * 193) % 4200),
            ];
        }
        foreach ($finished as $i => [$sku, $name, $cost, $sale, $color, $size]) {
            $rows[] = [
                'sku' => $sku, 'name' => $name, 'category' => 'JDI', 'unit' => 'PCS',
                'cost' => $cost, 'sale' => $sale, 'reorder' => 20 + (($i * 3) % 25),
                'color' => $color, 'size' => $size, 'qty' => 45 + (($i * 17) % 210),
            ];
        }

        return $rows;
    }

    private function seedInitialItemStock(
        InventoryItem $item,
        array $row,
        int $index,
        $warehouses,
        User $admin
    ): void {
        $warehouseCode = match ($row['category']) {
            'KAI' => $index % 4 === 0 ? 'KAIN2' : 'KAIN',
            'AKS' => 'AKSESORIS',
            default => $index % 5 === 0 ? 'TRANSIT' : 'BARANG_JADI',
        };
        $initialDate = Carbon::create(self::SEED_YEAR, 6, 1)->addDays($index % 20);

        foreach ($warehouses as $warehouse) {
            $qty = $warehouse->code === $warehouseCode ? $row['qty'] : 0;
            InventoryStock::create([
                'warehouse_id' => $warehouse->id,
                'item_id' => $item->id,
                'qty' => $qty,
                'avg_cost' => $row['cost'],
            ]);

            if ($qty <= 0) {
                continue;
            }

            InventoryLedger::create([
                'item_id' => $item->id,
                'warehouse_id' => $warehouse->id,
                'transaction_type' => 'INITIAL_BALANCE',
                'reference_type' => 'inventory_items',
                'reference_id' => $item->id,
                'reference_number' => $item->sku,
                'qty_in' => $qty,
                'qty_out' => 0,
                'balance_after' => $qty,
                'unit_cost' => $row['cost'],
                'value_delta' => $qty * $row['cost'],
                'notes' => 'Saldo awal data demo WildShell',
                'created_by' => $admin->id,
                'created_at' => $initialDate,
            ]);
        }

        if ($row['category'] === 'KAI') {
            ItemUnit::create([
                'item_id' => $item->id,
                'unit_name' => 'ROLL',
                'conversion_ratio' => 100,
                'unit_length_variance' => 2,
                'is_purchase_unit' => true,
            ]);
        } elseif ($row['category'] === 'AKS') {
            ItemUnit::create([
                'item_id' => $item->id,
                'unit_name' => 'PACK',
                'conversion_ratio' => $index % 2 === 0 ? 12 : 24,
                'is_purchase_unit' => true,
            ]);
        }

        if ($row['category'] === 'KAI') {
            ItemLot::create([
                'item_id' => $item->id,
                'warehouse_id' => $warehouses[$warehouseCode]->id,
                'lot_number' => 'LOT-WS-'.str_pad((string) ($index + 1), 4, '0', STR_PAD_LEFT),
                'color_lot' => $row['color'],
                'roll_serial' => 'ROLL-WS-'.str_pad((string) ($index + 1), 4, '0', STR_PAD_LEFT),
                'actual_length' => $row['qty'],
                'remaining_qty' => $row['qty'],
                'received_at' => $initialDate,
            ]);
        }

        if ($row['category'] === 'JDI') {
            foreach (['POTONG', 'JAHIT', 'FINISHING', 'QC'] as $n => $operation) {
                PieceRateRate::firstOrCreate(
                    [
                        'operation' => $operation,
                        'item_id' => $item->id,
                        'size' => null,
                        'effective_date' => '2026-01-01',
                    ],
                    [
                        'name' => $operation.' '.$item->name,
                        'rate_per_pcs' => round($row['cost'] * [0.025, 0.07, 0.02, 0.01][$n], 2),
                        'reject_deduction_rate' => round($row['cost'] * 0.01, 2),
                        'is_active' => true,
                    ]
                );
            }
        }
    }

    private function seedEmployees(User $admin): void
    {
        $jobRoles = JobRole::with('division')->get()->keyBy(
            fn (JobRole $role) => $role->division->code.'-'.$role->position_level
        );
        $levels = SalaryLevel::all()->keyBy('code');
        $schedule = WorkSchedule::firstOrFail();

        $firstNames = [
            'Ahmad', 'Budi', 'Siti', 'Dewi', 'Joko', 'Rina', 'Agus', 'Fitri', 'Eko', 'Nur',
            'Rizky', 'Maya', 'Fajar', 'Lina', 'Hendra', 'Ayu', 'Rudi', 'Sari', 'Bayu', 'Intan',
            'Dedi', 'Wulan', 'Gilang', 'Nadia', 'Arif', 'Putri', 'Bambang', 'Mega', 'Yoga', 'Citra',
            'Hidayat', 'Anisa', 'Rahmat', 'Sinta', 'Ilham', 'Ratna', 'Taufik', 'Yuni', 'Adi', 'Lestari',
            'Iqbal',
        ];
        $lastNames = [
            'Santoso', 'Aminah', 'Warsito', 'Wati', 'Salim', 'Lestari', 'Prasetyo', 'Handayani',
            'Kurniawan', 'Saputra', 'Nugraha', 'Firmansyah', 'Ramadhan', 'Hidayat', 'Prakoso',
            'Maulana', 'Siregar', 'Wijaya', 'Anggraini', 'Setiawan',
        ];
        $divisions = ['LANE', 'CUTTING', 'PERSIAPAN', 'FINISHING', 'MAKLUN'];
        $banks = [['BCA', '1234567890'], ['BRI', '3322110099'], ['Mandiri', '1300011223'], ['BNI', '8899001122']];

        for ($i = 0; $i < 82; $i++) {
            $nip = 'EMP'.str_pad((string) (9 + $i), 3, '0', STR_PAD_LEFT);
            $division = $divisions[$i % count($divisions)];
            $isSupervisor = $i % 8 === 0;
            $roleKey = $division.'-'.($isSupervisor ? 'PJ_SPV' : 'STAFF');
            $role = $jobRoles[$roleKey];

            if (! $role) {
                continue;
            }

            $levelCode = $isSupervisor ? 'GRADE_A' : ['GRADE_C', 'GRADE_B', 'GRADE_D', 'UJICOBA'][$i % 4];
            $scheme = $isSupervisor ? 'BULANAN' : ['CAMPURAN', 'CAMPURAN', 'BORONGAN', 'HARIAN'][$i % 4];
            $status = $i % 17 === 0 ? 'TRAINING' : ($i % 13 === 0 ? 'UJICOBA' : 'LANJUTAN');
            $hire = Carbon::create(2018 + ($i % 7), (($i * 3) % 12) + 1, (($i * 7) % 27) + 1);
            if ($hire->gt(Carbon::create(2026, 9, 15))) {
                $hire = Carbon::create(2026, 9, 1);
            }
            $inactive = $i >= 76;
            [$bank, $account] = $banks[$i % count($banks)];

            $employee = Employee::firstOrCreate(
                ['nip' => $nip],
                [
                    'fingerprint_pin' => (string) (109 + $i),
                    'full_name' => $firstNames[$i % count($firstNames)].' '.$lastNames[intdiv($i, count($firstNames)) % count($lastNames)],
                    'phone' => '0813'.str_pad((string) (20000000 + $i), 8, '0', STR_PAD_LEFT),
                    'job_role_id' => $role->id,
                    'work_schedule_id' => $schedule->id,
                    'salary_level_id' => $levels[$levelCode]->id,
                    'employment_status' => $inactive ? 'KELUAR' : $status,
                    'pay_scheme' => $scheme,
                    'daily_rate' => $scheme === 'HARIAN' ? 145000 + ($i % 6) * 5000 : null,
                    'hire_date' => $hire->toDateString(),
                    'termination_date' => $inactive ? Carbon::create(2026, 10, 15)->toDateString() : null,
                    'bank_name' => $bank,
                    'bank_account_number' => $account.str_pad((string) $i, 4, '0', STR_PAD_LEFT),
                    'is_active' => ! $inactive,
                ]
            );

            EmployeeSalaryHistory::firstOrCreate(
                ['employee_id' => $employee->id, 'effective_date' => $hire->toDateString()],
                [
                    'salary_level_id' => $levels[$levelCode]->id,
                    'employment_status' => $employee->employment_status,
                    'notes' => 'Data demo WildShell',
                    'created_by' => $admin->id,
                ]
            );
        }

    }

    private function seedAttendance(): void
    {
        $employees = Employee::where('is_active', true)->get();
        $holidays = WorkCalendar::whereIn('day_type', ['LIBUR', 'CUTI', 'CUTI_BERSAMA'])
            ->pluck('calendar_date')
            ->map(fn ($date) => Carbon::parse($date)->toDateString())
            ->all();
        $start = Carbon::today()->subDays(119);
        $end = Carbon::today();

        foreach ($employees as $employee) {
            for ($date = $start->copy(); $date->lte($end); $date->addDay()) {
                if ($date->isSunday() || in_array($date->toDateString(), $holidays, true)) {
                    continue;
                }

                $exists = AttendanceLog::where('employee_id', $employee->id)
                    ->where('log_date', $date->toDateString())
                    ->exists();
                if ($exists) {
                    continue;
                }

                $roll = mt_rand(1, 1000);
                $status = $roll <= 872 ? 'HADIR'
                    : ($roll <= 905 ? 'IZIN'
                        : ($roll <= 930 ? 'SAKIT_SURAT'
                            : ($roll <= 950 ? 'SAKIT_TANPA_SURAT'
                                : ($roll <= 968 ? 'DINAS_LUAR' : 'ALPA'))));
                $present = in_array($status, ['HADIR', 'DINAS_LUAR'], true);

                $lateRoll = mt_rand(1, 100);
                $punctuality = null;
                $lateMinutes = 0;
                $points = 0;

                if ($present) {
                    $punctuality = $lateRoll <= 82
                        ? 'TEPAT_WAKTU'
                        : ($lateRoll <= 94 ? 'TERLAMBAT_1' : 'TERLAMBAT_2');
                    $lateMinutes = $punctuality === 'TERLAMBAT_1' ? mt_rand(5, 30) : ($punctuality === 'TERLAMBAT_2' ? mt_rand(31, 80) : 0);
                    $points = $punctuality === 'TERLAMBAT_1' ? 1 : ($punctuality === 'TERLAMBAT_2' ? 2 : 0);
                }

                $scanIn = $present
                    ? $date->copy()->setTime(7, 45)->addMinutes(mt_rand(0, 45) + $lateMinutes)
                    : null;
                $scanOut = $present
                    ? $date->copy()->setTime(16, 45)->addMinutes(mt_rand(0, 90))
                    : null;
                if ($present && mt_rand(1, 100) <= 6) {
                    $punctuality = 'PULANG_CEPAT';
                    $scanOut = $date->copy()->setTime(15, 30)->addMinutes(mt_rand(0, 60));
                }

                $overtime = $status === 'HADIR' && mt_rand(1, 100) <= 22
                    ? [0.5, 1.0, 1.5, 2.0][mt_rand(0, 3)]
                    : 0;

                AttendanceLog::create([
                    'employee_id' => $employee->id,
                    'log_date' => $date->toDateString(),
                    'scan_in' => $scanIn,
                    'scan_out' => $scanOut,
                    'raw_scan_count' => $present ? mt_rand(2, 4) : 0,
                    'presence_status' => $status,
                    'presence_source' => 'IMPORT',
                    'punctuality_status' => $punctuality,
                    'late_minutes' => $lateMinutes,
                    'penalty_points' => $points,
                    'overtime_hours' => $overtime,
                    'absence_weight' => match ($status) {
                        'ALPA', 'IZIN' => 1,
                        'SAKIT_SURAT', 'SAKIT_TANPA_SURAT' => 1 / 3,
                        default => 0,
                    },
                    'is_locked' => false,
                ]);
            }
        }
    }

    private function seedPurchaseOrders(User $admin): void
    {
        $vendors = Vendor::where('code', 'like', 'VND-WS-%')->get();
        $items = InventoryItem::where(function ($query) {
            $query->where('sku', 'like', 'WS-KAI-%')
                ->orWhere('sku', 'like', 'WS-AKS-%');
        })->get();
        $warehouses = Warehouse::all()->keyBy('code');
        $grCounter = (int) GoodsReceipt::where('gr_number', 'like', 'GR/WS/%')->count() + 1;

        for ($i = 0; $i < 55; $i++) {
            $number = 'PO/WS/'.self::SEED_YEAR.'/'.str_pad((string) ($i + 1), 4, '0', STR_PAD_LEFT);
            if (PurchaseOrder::where('po_number', $number)->exists()) {
                continue;
            }

            $status = match ($i % 10) {
                0 => 'PENDING_APPROVAL',
                1, 2, 3, 4 => 'ORDERED',
                5, 6, 7 => 'COMPLETED',
                8 => 'PARTIALLY_RECEIVED',
                default => 'CANCELLED',
            };
            $vendor = $vendors[$i % $vendors->count()];
            $chosen = $items->shuffle()->take(1 + ($i % 3));
            $warehouseCode = str_starts_with((string) $chosen->first()?->sku, 'WS-KAI')
                ? 'KAIN'
                : 'AKSESORIS';
            $orderDate = Carbon::today()->subDays(155 - ($i * 2));

            $po = PurchaseOrder::create([
                'po_number' => $number,
                'vendor_id' => $vendor->id,
                'warehouse_id' => $warehouses[$warehouseCode]->id,
                'order_date' => $orderDate->toDateString(),
                'expected_delivery_date' => $orderDate->copy()->addDays(7 + ($i % 8))->toDateString(),
                'status' => $status,
                'requires_approval' => $status === 'PENDING_APPROVAL',
                'approved_by' => in_array($status, ['COMPLETED', 'PARTIALLY_RECEIVED', 'ORDERED'], true) ? $admin->id : null,
                'approved_at' => in_array($status, ['COMPLETED', 'PARTIALLY_RECEIVED', 'ORDERED'], true) ? $orderDate->copy()->addDay() : null,
                'notes' => 'Pengadaan demo WildShell',
                'created_by' => $admin->id,
            ]);

            $total = 0;
            foreach ($chosen as $item) {
                $purchaseUnit = ItemUnit::where('item_id', $item->id)->first();
                $ratio = (float) ($purchaseUnit?->conversion_ratio ?? 1);
                $qty = $item->base_unit === 'METER' ? mt_rand(5, 40) : mt_rand(10, 80);
                $price = (float) $item->last_purchase_price;
                $subtotal = $qty * $price;
                $total += $subtotal;

                $poItem = $po->items()->create([
                    'item_id' => $item->id,
                    'unit_name' => $purchaseUnit?->unit_name ?? $item->base_unit,
                    'conversion_ratio' => $ratio,
                    'ordered_qty' => $qty,
                    'ordered_qty_base' => $qty * $ratio,
                    'unit_price' => $price,
                    'subtotal' => $subtotal,
                ]);

                if (! in_array($status, ['COMPLETED', 'PARTIALLY_RECEIVED'], true)) {
                    continue;
                }

                $fraction = $status === 'COMPLETED' ? 1 : (0.35 + (($i % 4) * 0.1));
                $receivedQty = round($qty * $fraction, 2);
                $baseQty = round($receivedQty * $ratio, 2);
                $actualPrice = round($price * (0.96 + (mt_rand(0, 8) / 100)), 2);
                $receipt = GoodsReceipt::create([
                    'gr_number' => 'GR/WS/'.self::SEED_YEAR.'/'.str_pad((string) $grCounter++, 4, '0', STR_PAD_LEFT),
                    'purchase_order_id' => $po->id,
                    'warehouse_id' => $po->warehouse_id,
                    'receipt_date' => $orderDate->copy()->addDays(5)->toDateString(),
                    'delivery_note_ref' => 'SJ-VND/'.$i,
                    'received_by' => $admin->id,
                    'status' => 'RECEIVED',
                    'notes' => 'Penerimaan demo WildShell',
                    'idempotency_key' => 'WS-GR-'.$i.'-'.$poItem->id,
                ]);

                $receiptItem = $receipt->items()->create([
                    'po_item_id' => $poItem->id,
                    'item_id' => $item->id,
                    'unit_name' => $poItem->unit_name,
                    'received_qty' => $receivedQty,
                    'conversion_ratio' => $ratio,
                    'base_qty' => $baseQty,
                    'unit_price' => $actualPrice,
                    'actual_unit_price' => $actualPrice,
                    'defect_qty' => 0,
                ]);

                $lot = null;
                if (str_starts_with((string) $item->sku, 'WS-KAI')) {
                    $lot = ItemLot::create([
                        'item_id' => $item->id,
                        'warehouse_id' => $po->warehouse_id,
                        'goods_receipt_item_id' => $receiptItem->id,
                        'lot_number' => 'LOT-GR-WS-'.$i,
                        'color_lot' => $item->color,
                        'roll_serial' => 'ROLL-GR-WS-'.$i,
                        'actual_length' => $baseQty,
                        'remaining_qty' => $baseQty,
                        'received_at' => Carbon::parse($receipt->receipt_date),
                    ]);
                }

                $stock = InventoryStock::firstOrCreate(
                    ['warehouse_id' => $po->warehouse_id, 'item_id' => $item->id],
                    ['qty' => 0, 'avg_cost' => $actualPrice]
                );
                $oldQty = (float) $stock->qty;
                $oldCost = (float) $stock->avg_cost;
                $newQty = $oldQty + $baseQty;
                $newCost = $newQty > 0 ? (($oldQty * $oldCost) + ($baseQty * $actualPrice)) / $newQty : $actualPrice;
                $stock->update(['qty' => $newQty, 'avg_cost' => round($newCost, 2)]);
                $item->update(['last_purchase_price' => $actualPrice, 'avg_cost' => round($newCost, 2)]);

                InventoryLedger::create([
                    'item_id' => $item->id,
                    'warehouse_id' => $po->warehouse_id,
                    'lot_id' => $lot?->id,
                    'transaction_type' => 'GOODS_RECEIPT',
                    'reference_type' => 'goods_receipts',
                    'reference_id' => $receipt->id,
                    'reference_number' => $receipt->gr_number,
                    'qty_in' => $baseQty,
                    'qty_out' => 0,
                    'balance_after' => $newQty,
                    'unit_cost' => $actualPrice,
                    'value_delta' => $baseQty * $actualPrice,
                    'created_by' => $admin->id,
                    'created_at' => Carbon::parse($receipt->receipt_date),
                ]);

                ItemVendorHistory::create([
                    'item_id' => $item->id,
                    'vendor_id' => $vendor->id,
                    'purchase_order_id' => $po->id,
                    'unit_price' => $actualPrice,
                    'price_date' => $receipt->receipt_date,
                ]);

                $poItem->increment('received_qty', $receivedQty);
                $poItem->increment('received_qty_base', $baseQty);
            }

            $po->update(['total_amount' => $total]);
        }
    }

    private function seedSpk(User $admin): void
    {
        $finished = InventoryItem::where('sku', 'like', 'WS-JD-%')->get();
        $fabrics = InventoryItem::where('sku', 'like', 'WS-KAI-%')->get();
        $employees = Employee::where('is_active', true)->get();
        $customers = Customer::where('code', 'like', 'CUST-WS-%')->get();
        $warehouses = Warehouse::all()->keyBy('code');

        for ($i = 0; $i < 40; $i++) {
            $number = 'SPK/WS/'.self::SEED_YEAR.'/'.str_pad((string) ($i + 1), 4, '0', STR_PAD_LEFT);
            if (SpkProduction::where('spk_number', $number)->exists()) {
                continue;
            }

            $status = $i < 8 ? 'DRAFT'
                : ($i < 16 ? 'RELEASED'
                    : ($i < 26 ? 'IN_PROGRESS'
                        : ($i < 36 ? 'COMPLETED' : 'CLOSED')));
            $issued = Carbon::today()->subDays(115 - ($i * 2));
            $chosen = $finished->shuffle()->take(1 + ($i % 3));
            $targets = $chosen->map(fn () => mt_rand(30, 120))->all();
            $spk = SpkProduction::create([
                'spk_number' => $number,
                'model_name' => $chosen->first()->name,
                'target_pcs_total' => array_sum($targets),
                'tailor_employee_id' => $employees[$i % $employees->count()]->id,
                'customer_id' => $customers[$i % $customers->count()]->id,
                'issued_date' => $issued->toDateString(),
                'deadline_date' => $issued->copy()->addDays(14 + ($i % 5))->toDateString(),
                'status' => $status,
                'notes' => 'Produksi demo WildShell',
                'created_by' => $admin->id,
            ]);

            $sizes = ['S', 'M', 'L', 'XL'];
            foreach ($chosen as $n => $item) {
                $spk->items()->create([
                    'item_id' => $item->id,
                    'size' => $sizes[($i + $n) % count($sizes)],
                    'target_pcs' => $targets[$n],
                ]);
            }
            $spk->load('items');
            if ($status === 'DRAFT') {
                continue;
            }

            $issuedFabrics = [];
            foreach ($fabrics->shuffle()->take(1 + ($i % 2)) as $n => $fabric) {
                $qty = round($spk->target_pcs_total * (1.8 + ($n * 0.2)), 2);
                $warehouseCode = $n % 2 === 0 ? 'KAIN' : 'KAIN2';
                $stock = InventoryStock::where('warehouse_id', $warehouses[$warehouseCode]->id)
                    ->where('item_id', $fabric->id)
                    ->firstOrFail();
                $qty = min($qty, (float) $stock->qty);
                if ($qty <= 0) {
                    continue;
                }

                $stock->decrement('qty', $qty);
                $spk->materials()->create([
                    'item_id' => $fabric->id,
                    'warehouse_id' => $warehouses[$warehouseCode]->id,
                    'qty_issued_base' => $qty,
                    'issued_by' => $admin->id,
                    'issued_at' => $issued->copy()->addDays(1),
                ]);
                InventoryLedger::create([
                    'item_id' => $fabric->id,
                    'warehouse_id' => $warehouses[$warehouseCode]->id,
                    'transaction_type' => 'PRODUCTION_OUT',
                    'reference_type' => 'spk_productions',
                    'reference_id' => $spk->id,
                    'reference_number' => $spk->spk_number,
                    'qty_in' => 0,
                    'qty_out' => $qty,
                    'balance_after' => (float) $stock->fresh()->qty,
                    'unit_cost' => (float) $stock->avg_cost,
                    'created_by' => $admin->id,
                    'created_at' => $issued->copy()->addDays(1),
                ]);
                $issuedFabrics[] = [$fabric, $warehouseCode, $qty];
            }

            if ($status === 'RELEASED') {
                continue;
            }

            foreach ($spk->items as $spkItem) {
                $completion = $status === 'IN_PROGRESS' ? mt_rand(35, 85) : mt_rand(92, 100);
                $good = max(1, (int) round($spkItem->target_pcs * $completion / 100));
                $reject = mt_rand(0, max(1, (int) round($good * 0.06)));
                $finishedStock = InventoryStock::firstOrCreate(
                    ['warehouse_id' => $warehouses['BARANG_JADI']->id, 'item_id' => $spkItem->item_id],
                    ['qty' => 0, 'avg_cost' => 0]
                );
                $finishedStock->increment('qty', $good);

                $spk->outputs()->create([
                    'spk_item_id' => $spkItem->id,
                    'item_id' => $spkItem->item_id,
                    'warehouse_id' => $warehouses['BARANG_JADI']->id,
                    'size' => $spkItem->size,
                    'operation' => 'JAHIT',
                    'qty_good' => $good,
                    'qty_reject' => $reject,
                    'recorded_by' => $admin->id,
                    'recorded_at' => $issued->copy()->addDays(9),
                ]);
                InventoryLedger::create([
                    'item_id' => $spkItem->item_id,
                    'warehouse_id' => $warehouses['BARANG_JADI']->id,
                    'transaction_type' => 'PRODUCTION_IN',
                    'reference_type' => 'spk_productions',
                    'reference_id' => $spk->id,
                    'reference_number' => $spk->spk_number,
                    'qty_in' => $good,
                    'qty_out' => 0,
                    'balance_after' => (float) $finishedStock->fresh()->qty,
                    'unit_cost' => 0,
                    'created_by' => $admin->id,
                    'created_at' => $issued->copy()->addDays(9),
                ]);
                $spkItem->update(['produced_good_pcs' => $good, 'reject_pcs' => $reject]);
            }

            foreach ($issuedFabrics as [$fabric, $warehouseCode, $qty]) {
                if (mt_rand(1, 100) > 65) {
                    continue;
                }
                $returned = round($qty * (0.06 + (mt_rand(0, 7) / 100)), 2);
                if ($returned <= 0) {
                    continue;
                }
                $stock = InventoryStock::where('warehouse_id', $warehouses[$warehouseCode]->id)
                    ->where('item_id', $fabric->id)
                    ->firstOrFail();
                $stock->increment('qty', $returned);
                $spk->returns()->create([
                    'item_id' => $fabric->id,
                    'warehouse_id' => $warehouses[$warehouseCode]->id,
                    'qty_returned_base' => $returned,
                    'condition' => mt_rand(1, 100) <= 88 ? 'BAIK' : 'CACAT',
                    'received_by' => $admin->id,
                    'returned_at' => $issued->copy()->addDays(10),
                ]);
                InventoryLedger::create([
                    'item_id' => $fabric->id,
                    'warehouse_id' => $warehouses[$warehouseCode]->id,
                    'transaction_type' => 'PRODUCTION_RETURN',
                    'reference_type' => 'spk_productions',
                    'reference_id' => $spk->id,
                    'reference_number' => $spk->spk_number,
                    'qty_in' => $returned,
                    'qty_out' => 0,
                    'balance_after' => (float) $stock->fresh()->qty,
                    'unit_cost' => (float) $stock->avg_cost,
                    'created_by' => $admin->id,
                    'created_at' => $issued->copy()->addDays(10),
                ]);
            }

            if ($status === 'CLOSED') {
                $issuedQty = (float) $spk->materials()->sum('qty_issued_base');
                $returnedQty = (float) $spk->returns()->sum('qty_returned_base');
                $outputQty = (float) $spk->outputs()->sum('qty_good');
                $variance = $issuedQty - $returnedQty - ($outputQty * 1.8);
                $spk->update([
                    'status' => 'CLOSED',
                    'reconciliation_variance' => round($variance, 2),
                    'closed_at' => $issued->copy()->addDays(12),
                ]);
            }
        }
    }

    private function seedDeliveries(User $admin): void
    {
        $finished = InventoryItem::where('sku', 'like', 'WS-JD-%')->get();
        $customers = Customer::where('code', 'like', 'CUST-WS-%')->get();
        $warehouse = Warehouse::where('code', 'BARANG_JADI')->firstOrFail();
        $expeditions = ['JNE Trucking', 'SiCepat Giga', 'AnterAja Cargo', 'Lalamove', 'Armada Sendiri'];

        for ($i = 0; $i < 30; $i++) {
            $number = 'SJ/WS/'.self::SEED_YEAR.'/'.str_pad((string) ($i + 1), 4, '0', STR_PAD_LEFT);
            if (DeliveryOrder::where('do_number', $number)->exists()) {
                continue;
            }

            $customer = $customers[$i % $customers->count()];
            $status = match ($i % 5) {
                0 => 'PREPARED',
                1 => 'IN_TRANSIT',
                2 => 'RETURNED',
                default => 'DELIVERED',
            };
            $date = Carbon::today()->subDays(80 - ($i * 2));
            $order = DeliveryOrder::create([
                'do_number' => $number,
                'customer_id' => $customer->id,
                'warehouse_id' => $warehouse->id,
                'delivery_date' => $date->toDateString(),
                'destination_address' => $customer->shipping_address ?? 'Bandung',
                'expedition_name' => $expeditions[$i % count($expeditions)],
                'vehicle_plate_number' => 'D '.mt_rand(1000, 9999).' WS',
                'driver_name' => ['Asep', 'Ujang', 'Dadan', 'Iwan', 'Rahmat'][$i % 5],
                'status' => $status,
                'notes' => 'Pengiriman demo WildShell',
                'idempotency_key' => 'WS-DO-'.$i,
                'created_by' => $admin->id,
            ]);

            foreach ($finished->shuffle()->take(1 + ($i % 3)) as $item) {
                $stock = InventoryStock::where('warehouse_id', $warehouse->id)
                    ->where('item_id', $item->id)
                    ->firstOrFail();
                $qty = min(mt_rand(10, 80), (int) $stock->qty);
                if ($qty <= 0) {
                    continue;
                }
                $stock->decrement('qty', $qty);
                $order->items()->create([
                    'item_id' => $item->id,
                    'size' => $item->size,
                    'shipped_qty' => $qty,
                    'unit_name' => 'PCS',
                ]);
                InventoryLedger::create([
                    'item_id' => $item->id,
                    'warehouse_id' => $warehouse->id,
                    'transaction_type' => 'DISPATCH_OUT',
                    'reference_type' => 'delivery_orders',
                    'reference_id' => $order->id,
                    'reference_number' => $order->do_number,
                    'qty_in' => 0,
                    'qty_out' => $qty,
                    'balance_after' => (float) $stock->fresh()->qty,
                    'unit_cost' => (float) $stock->avg_cost,
                    'created_by' => $admin->id,
                    'created_at' => $date,
                ]);
            }
        }
    }

    private function seedTransfers(User $admin): void
    {
        $from = Warehouse::where('code', 'KAIN')->firstOrFail();
        $to = Warehouse::where('code', 'KAIN2')->firstOrFail();
        $fabrics = InventoryItem::where('sku', 'like', 'WS-KAI-%')->get();

        for ($i = 0; $i < 5; $i++) {
            $number = 'TRF/WS/'.self::SEED_YEAR.'/'.str_pad((string) ($i + 1), 4, '0', STR_PAD_LEFT);
            if (WarehouseTransfer::where('transfer_number', $number)->exists()) {
                continue;
            }
            $date = Carbon::today()->subDays(70 - ($i * 8));
            $transfer = WarehouseTransfer::create([
                'transfer_number' => $number,
                'from_warehouse_id' => $from->id,
                'to_warehouse_id' => $to->id,
                'transfer_date' => $date->toDateString(),
                'status' => 'COMPLETED',
                'notes' => 'Distribusi kain ke cutting demo WildShell',
                'idempotency_key' => 'WS-TRF-'.$i,
                'created_by' => $admin->id,
            ]);

            foreach ($fabrics->shuffle()->take(2) as $item) {
                $fromStock = InventoryStock::where('warehouse_id', $from->id)->where('item_id', $item->id)->firstOrFail();
                $qty = min(mt_rand(20, 100), (float) $fromStock->qty);
                if ($qty <= 0) {
                    continue;
                }
                $toStock = InventoryStock::firstOrCreate(
                    ['warehouse_id' => $to->id, 'item_id' => $item->id],
                    ['qty' => 0, 'avg_cost' => $fromStock->avg_cost]
                );
                $fromStock->decrement('qty', $qty);
                $toStock->increment('qty', $qty);
                $transfer->items()->create(['item_id' => $item->id, 'qty' => $qty]);
                foreach ([
                    ['TRANSFER_OUT', $from->id, 0, $qty, $fromStock],
                    ['TRANSFER_IN', $to->id, $qty, 0, $toStock],
                ] as [$type, $warehouseId, $in, $out, $stock]) {
                    InventoryLedger::create([
                        'item_id' => $item->id,
                        'warehouse_id' => $warehouseId,
                        'transaction_type' => $type,
                        'reference_type' => 'warehouse_transfers',
                        'reference_id' => $transfer->id,
                        'reference_number' => $transfer->transfer_number,
                        'qty_in' => $in,
                        'qty_out' => $out,
                        'balance_after' => (float) $stock->fresh()->qty,
                        'unit_cost' => (float) $stock->avg_cost,
                        'created_by' => $admin->id,
                        'created_at' => $date,
                    ]);
                }
            }
        }
    }

    private function seedOpnames(User $admin, User $direksi): void
    {
        $warehouses = Warehouse::whereIn('code', ['KAIN', 'AKSESORIS', 'BARANG_JADI'])->get();

        for ($i = 0; $i < 8; $i++) {
            $number = 'OPN/WS/'.self::SEED_YEAR.'/'.str_pad((string) ($i + 1), 4, '0', STR_PAD_LEFT);
            if (StockOpname::where('opname_number', $number)->exists()) {
                continue;
            }
            $warehouse = $warehouses[$i % $warehouses->count()];
            $status = $i < 4 ? 'APPROVED' : ($i < 7 ? 'WAITING_APPROVAL' : 'REJECTED');
            $date = Carbon::today()->subDays(65 - ($i * 7));
            $opname = StockOpname::create([
                'opname_number' => $number,
                'warehouse_id' => $warehouse->id,
                'opname_date' => $date->toDateString(),
                'status' => $status,
                'is_blind_count' => true,
                'conducted_by' => $admin->id,
                'approved_by' => $status === 'APPROVED' ? $direksi->id : null,
                'approved_at' => $status === 'APPROVED' ? $date->copy()->addDay() : null,
                'rejection_notes' => $status === 'REJECTED' ? 'Hitung ulang karena selisih di luar toleransi.' : null,
                'idempotency_key' => 'WS-OPN-'.$i,
            ]);

            $valuation = 0;
            $stocks = InventoryStock::where('warehouse_id', $warehouse->id)
                ->where('qty', '>', 0)
                ->with('item')
                ->get()
                ->shuffle()
                ->take(4);

            foreach ($stocks as $stock) {
                $system = (float) $stock->qty;
                $delta = round($system * (mt_rand(-25, 25) / 1000), 2);
                $physical = max(0, $system + $delta);
                $difference = $physical - $system;
                $value = $difference * (float) $stock->avg_cost;
                $item = $opname->items()->create([
                    'item_id' => $stock->item_id,
                    'system_stock_qty' => $system,
                    'snapshot_at' => $date,
                    'physical_stock_qty' => $physical,
                    'discrepancy_qty' => $difference,
                    'reason' => ['SUSUT', 'CACAT', 'HILANG', 'KOREKSI'][$i % 4],
                    'unit_cost' => (float) $stock->avg_cost,
                    'discrepancy_valuation' => $value,
                ]);
                $valuation += abs($value);

                if ($status !== 'APPROVED' || abs($difference) < 0.001) {
                    continue;
                }

                $newQty = (float) $stock->qty + $difference;
                if ($newQty < 0) {
                    continue;
                }
                $stock->update(['qty' => $newQty]);
                $ledger = InventoryLedger::create([
                    'item_id' => $stock->item_id,
                    'warehouse_id' => $warehouse->id,
                    'transaction_type' => 'OPNAME_ADJUSTMENT',
                    'reference_type' => 'stock_opnames',
                    'reference_id' => $opname->id,
                    'reference_number' => $opname->opname_number,
                    'qty_in' => max(0, $difference),
                    'qty_out' => max(0, -$difference),
                    'balance_after' => $newQty,
                    'unit_cost' => (float) $stock->avg_cost,
                    'created_by' => $admin->id,
                    'created_at' => $date->copy()->addDay(),
                ]);
                $item->update(['posted_ledger_id' => $ledger->id]);
            }

            $opname->update(['total_discrepancy_valuation' => round($valuation, 2)]);
        }
    }

    private function seedCashAdvances(User $admin): void
    {
        $employees = Employee::where('is_active', true)->inRandomOrder()->take(24)->get();

        foreach ($employees as $i => $employee) {
            $note = 'Kasbon operasional WildShell #'.($i + 1);
            if (CashAdvance::where('employee_id', $employee->id)->where('note', $note)->exists()) {
                continue;
            }
            $principal = 500000 + ($i % 6) * 250000;
            $method = $i % 4 === 0 ? 'LUNAS' : 'CICIL';
            $installment = $method === 'LUNAS' ? 0 : round($principal * 0.2, 2);
            CashAdvance::create([
                'employee_id' => $employee->id,
                'principal_amount' => $principal,
                'installment_amount' => $installment,
                'outstanding_balance' => $i % 5 === 0 ? 0 : $principal,
                'payment_method' => $method,
                'status' => $i % 5 === 0 ? 'PAID' : 'ACTIVE',
                'started_at' => Carbon::today()->subDays(100 - $i)->toDateString(),
                'settled_at' => $i % 5 === 0 ? Carbon::today()->subDays(20)->toDateString() : null,
                'note' => $note,
                'approved_by' => $admin->id,
            ]);
        }
    }

    private function seedPayroll(User $admin, User $direksi): void
    {
        $calculator = app(PayrollCalculator::class);
        $periods = [
            ['2026-09-01', '2026-09-30', 'PAID'],
            ['2026-10-01', '2026-10-31', 'PAID'],
            ['2026-11-01', '2026-11-30', 'SUBMITTED'],
        ];

        foreach ($periods as [$start, $end, $state]) {
            $exists = Payroll::where('period_start', $start)->where('period_end', $end)->exists();
            if ($exists) {
                continue;
            }

            $payroll = $calculator->generate(Carbon::parse($start), Carbon::parse($end), $admin);
            $payroll->update([
                'status' => 'SUBMITTED_FOR_APPROVAL',
                'submitted_by' => $admin->id,
                'submitted_at' => Carbon::parse($end)->addDay(),
            ]);

            if ($state === 'PAID') {
                $calculator->approve($payroll, $direksi);
                $payroll->update([
                    'status' => 'PAID',
                    'paid_at' => Carbon::parse($end)->addDays(3),
                    'payment_proof_path' => 'payment-proofs/demo-wildshell-'.$start.'.pdf',
                ]);
            }
        }
    }

    private function seedAuditAndNotifications(User $admin, User $direksi): void
    {
        if (! AuditTrailLog::where('user_agent', 'WildShellDemoSeeder')->exists()) {
            $actions = [
                ['CREATE', 'PURCHASING', 'PO/WS/2026/0001'],
                ['UPDATE', 'INVENTORY', 'WS-KAI-001'],
                ['APPROVE', 'PAYROLL', 'PR/2026/09/0001'],
                ['REJECT', 'PURCHASING', 'PO/WS/2026/0010'],
                ['VOID', 'INVENTORY', 'VL-WS-0001'],
                ['EXPORT', 'PAYROLL', 'PR/2026/09/0001'],
                ['STOCK_OVERRIDE', 'SPK', 'SPK/WS/2026/0007'],
                ['VIEW_SALARY', 'PAYROLL', 'PR/2026/10/0001'],
                ['UPDATE', 'DELIVERY', 'SJ/WS/2026/0003'],
                ['APPROVE', 'OPNAME', 'OPN/WS/2026/0001'],
            ];
            for ($i = 0; $i < 80; $i++) {
                [$action, $module, $record] = $actions[$i % count($actions)];
                AuditTrailLog::create([
                    'user_id' => $i % 5 === 0 ? $direksi->id : $admin->id,
                    'action' => $action,
                    'module' => $module,
                    'record_id' => $record,
                    'old_values' => $i % 3 === 0 ? ['status' => 'DRAFT'] : null,
                    'new_values' => ['status' => $i % 3 === 0 ? 'APPROVED' : 'UPDATED', 'note' => 'Data demo WildShell'],
                    'ip_address' => '10.10.'.($i % 8).'.'.(10 + $i),
                    'user_agent' => 'WildShellDemoSeeder',
                    'created_at' => Carbon::today()->subDays(120 - $i),
                ]);
            }
        }

        if (! Notification::where('title', 'like', '%WildShell%')->exists()) {
            $templates = [
                ['PO menunggu approval', 'PO/WS/2026/0001 menunggu persetujuan Direksi.', 'purchasing.index'],
                ['Payroll menunggu approval', 'Payroll November 2026 siap ditinjau.', 'payroll.index'],
                ['Stok menipis', '5 SKU bahan baku di bawah reorder point.', 'inventory.index'],
                ['Opname menunggu approval', 'Opname Gudang Barang Jadi perlu ditinjau.', 'opname.index'],
                ['Pengiriman tertunda', 'SJ/WS/2026/0004 masih IN_TRANSIT.', 'delivery.index'],
            ];
            for ($i = 0; $i < 30; $i++) {
                [$title, $message, $routeName] = $templates[$i % count($templates)];
                Notification::create([
                    'user_id' => $i % 4 === 0 ? $direksi->id : $admin->id,
                    'title' => 'WildShell · '.$title,
                    'message' => $message,
                    'link_url' => route($routeName, [], false),
                    'is_read' => $i % 3 === 0,
                    'read_at' => $i % 3 === 0 ? Carbon::today()->subDays($i % 20) : null,
                    'created_at' => Carbon::today()->subDays($i % 40),
                ]);
            }
        }

        Role::firstOrCreate(['name' => 'SUPER_ADMIN', 'guard_name' => 'web']);
    }
}
