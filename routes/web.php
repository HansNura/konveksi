<?php

use App\Http\Controllers\AttendanceController;
use App\Http\Controllers\AttendanceImportController;
use App\Http\Controllers\AuditController;
use App\Http\Controllers\CashAdvanceController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DeliveryController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\InventoryController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PartnerController;
use App\Http\Controllers\PayrollController;
use App\Http\Controllers\PdfController;
use App\Http\Controllers\PieceRateController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\PurchaseOrderController;
use App\Http\Controllers\ReportExportController;
use App\Http\Controllers\SalaryLevelController;
use App\Http\Controllers\SpkController;
use App\Http\Controllers\StockOpnameController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\VoidController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return auth()->check() ? redirect()->route('dashboard') : redirect()->route('login');
});

Route::middleware(['auth', 'force.password', 'session.timeout'])->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    Route::get('/employees', [EmployeeController::class, 'index'])
        ->middleware('role:ADMIN|ADMIN_GUDANG|ADMIN_ABSENSI|MANDOR|DIREKSI')
        ->name('employees.index');

    Route::get('/piece-rates', [PieceRateController::class, 'index'])
        ->middleware('role:ADMIN|MANDOR|DIREKSI')
        ->name('piece-rates.index');

    Route::middleware('role:ADMIN')->group(function () {
        Route::resource('users', UserController::class)->only(['index', 'update', 'destroy']);
        Route::post('/users', [UserController::class, 'store'])
            ->middleware('idempotent')->name('users.store');
        Route::post('/users/{user}/reset-password', [UserController::class, 'resetPassword'])
            ->middleware('idempotent')->name('users.reset-password');
        Route::resource('employees', EmployeeController::class)->only(['store', 'update', 'destroy']);
        Route::get('/salary-levels', [SalaryLevelController::class, 'index'])->name('salary-levels.index');
        Route::post('/salary-levels', [SalaryLevelController::class, 'store'])->name('salary-levels.store');
        Route::put('/salary-levels/{salaryLevel}', [SalaryLevelController::class, 'update'])->name('salary-levels.update');
        Route::post('/salary-levels/rates', [SalaryLevelController::class, 'storeRate'])->name('salary-levels.rates');

        Route::post('/payroll/generate', [PayrollController::class, 'generate'])->name('payroll.generate');
        Route::post('/payroll/{payroll}/submit', [PayrollController::class, 'submit'])->name('payroll.submit');

        Route::get('/cash-advances', [CashAdvanceController::class, 'index'])->name('cash-advances.index');
        Route::post('/cash-advances', [CashAdvanceController::class, 'store'])->middleware('idempotent')->name('cash-advances.store');
        Route::put('/cash-advances/{cashAdvance}', [CashAdvanceController::class, 'update'])->name('cash-advances.update');
        Route::post('/cash-advances/{cashAdvance}/cancel', [CashAdvanceController::class, 'cancel'])->name('cash-advances.cancel');

        Route::post('/piece-rates', [PieceRateController::class, 'store'])->middleware('idempotent')->name('piece-rates.store');
        Route::put('/piece-rates/{pieceRate}', [PieceRateController::class, 'update'])->name('piece-rates.update');
    });

    Route::middleware('role:ADMIN|DIREKSI')->group(function () {
        Route::get('/payroll', [PayrollController::class, 'index'])->name('payroll.index');
        Route::get('/payroll/{payroll}', [PayrollController::class, 'show'])->name('payroll.show');
        Route::get('/payroll/{payroll}/slip/{item}', [PdfController::class, 'payslip'])->name('payroll.slip');
        Route::get('/payroll/{payroll}/export', [ReportExportController::class, 'payroll'])->name('payroll.export');
    });

    Route::middleware('role:DIREKSI')->group(function () {
        Route::post('/purchasing/{purchaseOrder}/approve', [PurchaseOrderController::class, 'approve'])->name('purchasing.approve');
        Route::post('/purchasing/{purchaseOrder}/reject', [PurchaseOrderController::class, 'reject'])->name('purchasing.reject');
        Route::post('/payroll/{payroll}/approve', [PayrollController::class, 'approve'])
            ->middleware('password.confirm')->name('payroll.approve');
        Route::post('/payroll/{payroll}/reject', [PayrollController::class, 'reject'])
            ->middleware('password.confirm')->name('payroll.reject');
    });

    Route::middleware('role:ADMIN|ADMIN_ABSENSI')->group(function () {
        Route::get('/attendance', [AttendanceController::class, 'index'])->name('attendance.index');
        Route::post('/attendance', [AttendanceController::class, 'store'])->name('attendance.store');
        Route::delete('/attendance/{attendanceLog}', [AttendanceController::class, 'destroy'])->name('attendance.destroy');
        Route::get('/attendance/import', [AttendanceImportController::class, 'index'])->name('attendance.import');
        Route::post('/attendance/import', [AttendanceImportController::class, 'store'])
            ->middleware('idempotent')->name('attendance.import.store');
    });

    Route::middleware('role:ADMIN|ADMIN_GUDANG|GUDANG|DIREKSI')->group(function () {
        Route::get('/inventory', [InventoryController::class, 'index'])->name('inventory.index');
    });

    Route::middleware('role:ADMIN|ADMIN_GUDANG')->group(function () {
        Route::post('/inventory/items', [InventoryController::class, 'storeItem'])->name('inventory.items.store');
        Route::post('/inventory/transfer', [InventoryController::class, 'transfer'])
            ->middleware('idempotent')->name('inventory.transfer');
    });

    Route::middleware('role:ADMIN|DIREKSI')->group(function () {
        Route::post('/inventory/ledger/{ledger}/void', [VoidController::class, 'store'])
            ->middleware('idempotent')->name('inventory.void');
    });

    Route::middleware('role:ADMIN|ADMIN_GUDANG|GUDANG|DIREKSI')->group(function () {
        Route::get('/purchasing', [PurchaseOrderController::class, 'index'])->name('purchasing.index');
        Route::get('/purchasing/{purchaseOrder}/pdf', [PdfController::class, 'purchaseOrder'])->name('purchasing.pdf');
    });

    Route::middleware('role:ADMIN|ADMIN_GUDANG|GUDANG')->group(function () {
        Route::post('/purchasing/{purchaseOrder}/receive', [PurchaseOrderController::class, 'receive'])
            ->middleware('idempotent')->name('purchasing.receive');
    });

    Route::middleware('role:ADMIN|ADMIN_GUDANG')->group(function () {
        Route::post('/purchasing', [PurchaseOrderController::class, 'store'])
            ->middleware('idempotent')->name('purchasing.store');
        Route::get('/partners', [PartnerController::class, 'index'])->name('partners.index');
        Route::post('/partners/vendors', [PartnerController::class, 'storeVendor'])->name('partners.vendors.store');
        Route::put('/partners/vendors/{vendor}', [PartnerController::class, 'updateVendor'])->name('partners.vendors.update');
        Route::post('/partners/customers', [PartnerController::class, 'storeCustomer'])->name('partners.customers.store');
        Route::put('/partners/customers/{customer}', [PartnerController::class, 'updateCustomer'])->name('partners.customers.update');
    });

    Route::middleware('role:ADMIN|ADMIN_GUDANG|GUDANG|MANDOR|DIREKSI')->group(function () {
        Route::get('/spk', [SpkController::class, 'index'])->name('spk.index');
        Route::get('/spk/{spk}', [SpkController::class, 'show'])->name('spk.show');
        Route::get('/spk/{spk}/pdf', [PdfController::class, 'spk'])->name('spk.pdf');
    });

    Route::middleware('role:ADMIN')->group(function () {
        Route::post('/spk', [SpkController::class, 'store'])
            ->middleware('idempotent')->name('spk.store');
        Route::post('/spk/{spk}/close', [SpkController::class, 'close'])->name('spk.close');
    });

    Route::middleware('role:ADMIN|ADMIN_GUDANG|GUDANG')->group(function () {
        Route::post('/spk/{spk}/material', [SpkController::class, 'issueMaterial'])->name('spk.material');
    });

    Route::middleware('role:GUDANG|MANDOR')->group(function () {
        Route::post('/spk/{spk}/output', [SpkController::class, 'recordOutput'])->name('spk.output');
    });

    Route::middleware('role:ADMIN_GUDANG|GUDANG|MANDOR')->group(function () {
        Route::post('/spk/{spk}/return', [SpkController::class, 'returnMaterial'])->name('spk.return');
    });

    Route::middleware('role:ADMIN|ADMIN_GUDANG|GUDANG|DIREKSI')->group(function () {
        Route::get('/opname', [StockOpnameController::class, 'index'])->name('opname.index');
    });

    Route::middleware('role:ADMIN_GUDANG|GUDANG')->group(function () {
        Route::post('/opname', [StockOpnameController::class, 'store'])
            ->middleware('idempotent')->name('opname.store');
    });

    Route::middleware('role:DIREKSI')->group(function () {
        Route::post('/opname/{opname}/approve', [StockOpnameController::class, 'approve'])
            ->middleware('password.confirm')->name('opname.approve');
        Route::post('/opname/{opname}/reject', [StockOpnameController::class, 'reject'])
            ->middleware('password.confirm')->name('opname.reject');
    });

    Route::middleware('role:ADMIN|ADMIN_GUDANG|GUDANG|DIREKSI')->group(function () {
        Route::get('/delivery', [DeliveryController::class, 'index'])->name('delivery.index');
        Route::get('/delivery/{deliveryOrder}/pdf', [PdfController::class, 'delivery'])->name('delivery.pdf');
    });

    Route::middleware('role:ADMIN|ADMIN_GUDANG|GUDANG')->group(function () {
        Route::post('/delivery', [DeliveryController::class, 'store'])
            ->middleware('idempotent')->name('delivery.store');
        Route::post('/delivery/{deliveryOrder}/status', [DeliveryController::class, 'updateStatus'])->name('delivery.status');
    });

    Route::middleware('role:ADMIN|DIREKSI')->group(function () {
        Route::get('/audit', [AuditController::class, 'index'])->name('audit.index');
        Route::get('/audit/export', [AuditController::class, 'export'])->name('audit.export');
    });

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::get('/notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::post('/notifications/{notification}/read', [NotificationController::class, 'read'])->name('notifications.read');
    Route::post('/notifications/read-all', [NotificationController::class, 'readAll'])->name('notifications.read-all');
});

require __DIR__.'/auth.php';
