<?php

use App\Http\Controllers\AttendanceController;
use App\Http\Controllers\AttendanceImportController;
use App\Http\Controllers\AttendanceMachineProfileController;
use App\Http\Controllers\AuditController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\CashAdvanceController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DeliveryController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\EmployeeMasterController;
use App\Http\Controllers\InventoryController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PartnerController;
use App\Http\Controllers\PayrollConfigController;
use App\Http\Controllers\PayrollController;
use App\Http\Controllers\PdfController;
use App\Http\Controllers\PieceRateController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\PurchaseOrderController;
use App\Http\Controllers\ReportExportController;
use App\Http\Controllers\SalaryLevelController;
use App\Http\Controllers\SettingController;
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

    Route::get('/salary-levels', [SalaryLevelController::class, 'index'])
        ->middleware('role:ADMIN|DIREKSI|MANDOR')
        ->name('salary-levels.index');

    Route::get('/piece-rates', [PieceRateController::class, 'index'])
        ->middleware('role:ADMIN|MANDOR|DIREKSI')
        ->name('piece-rates.index');

    Route::middleware('role:ADMIN')->group(function () {
        Route::resource('users', UserController::class)->only(['index', 'update', 'destroy']);
        Route::get('/settings', [SettingController::class, 'index'])->name('settings.index');
        Route::put('/settings', [SettingController::class, 'update'])->name('settings.update');
        Route::post('/users', [UserController::class, 'store'])
            ->middleware('idempotent')->name('users.store');
        Route::post('/users/{user}/reset-password', [UserController::class, 'resetPassword'])
            ->middleware('idempotent')->name('users.reset-password');
        Route::resource('employees', EmployeeController::class)->only(['store', 'update', 'destroy']);
        Route::post('/employees/{employee}/restore', [EmployeeController::class, 'restore'])->name('employees.restore');
        Route::get('/employees/master', [EmployeeMasterController::class, 'index'])->name('employees.master');
        Route::post('/employees/master/divisions', [EmployeeMasterController::class, 'storeDivision'])->name('employees.master.divisions.store');
        Route::put('/employees/master/divisions/{division}', [EmployeeMasterController::class, 'updateDivision'])->name('employees.master.divisions.update');
        Route::delete('/employees/master/divisions/{division}', [EmployeeMasterController::class, 'destroyDivision'])->name('employees.master.divisions.destroy');
        Route::post('/employees/master/job-roles', [EmployeeMasterController::class, 'storeJobRole'])->name('employees.master.job-roles.store');
        Route::put('/employees/master/job-roles/{jobRole}', [EmployeeMasterController::class, 'updateJobRole'])->name('employees.master.job-roles.update');
        Route::delete('/employees/master/job-roles/{jobRole}', [EmployeeMasterController::class, 'destroyJobRole'])->name('employees.master.job-roles.destroy');
        Route::post('/employees/master/work-schedules', [EmployeeMasterController::class, 'storeWorkSchedule'])->name('employees.master.work-schedules.store');
        Route::put('/employees/master/work-schedules/{workSchedule}', [EmployeeMasterController::class, 'updateWorkSchedule'])->name('employees.master.work-schedules.update');
        Route::delete('/employees/master/work-schedules/{workSchedule}', [EmployeeMasterController::class, 'destroyWorkSchedule'])->name('employees.master.work-schedules.destroy');
        Route::post('/employees/master/work-calendars', [EmployeeMasterController::class, 'storeWorkCalendar'])->name('employees.master.work-calendars.store');
        Route::put('/employees/master/work-calendars/{workCalendar}', [EmployeeMasterController::class, 'updateWorkCalendar'])->name('employees.master.work-calendars.update');
        Route::delete('/employees/master/work-calendars/{workCalendar}', [EmployeeMasterController::class, 'destroyWorkCalendar'])->name('employees.master.work-calendars.destroy');
        Route::post('/salary-levels', [SalaryLevelController::class, 'store'])->name('salary-levels.store');
        Route::put('/salary-levels/{salaryLevel}', [SalaryLevelController::class, 'update'])->name('salary-levels.update');
        Route::post('/salary-levels/rates', [SalaryLevelController::class, 'storeRate'])->name('salary-levels.rates');

        Route::post('/payroll/generate', [PayrollController::class, 'generate'])->name('payroll.generate');
        Route::post('/payroll/{payroll}/items/{item}/adjust', [PayrollController::class, 'adjustItem'])->name('payroll.items.adjust');
        Route::post('/payroll/{payroll}/submit', [PayrollController::class, 'submit'])->name('payroll.submit');
        Route::get('/payroll/config', [PayrollConfigController::class, 'index'])->name('payroll.config');
        Route::post('/payroll/config', [PayrollConfigController::class, 'storeConfig'])->name('payroll.config.store');
        Route::post('/payroll/config/penalty', [PayrollConfigController::class, 'storePenalty'])->name('payroll.config.penalty');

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
        Route::get('/payroll/{payroll}/slip/{item}', [PdfController::class, 'payslip'])->middleware('signed')->name('payroll.slip');
        Route::get('/payroll/{payroll}/export', [ReportExportController::class, 'payroll'])->name('payroll.export');
        Route::get('/payroll/{payroll}/export-xlsx', [ReportExportController::class, 'payrollXlsx'])->name('payroll.export.xlsx');
        Route::get('/payroll/{payroll}/slips-zip', [PdfController::class, 'payrollBulk'])->name('payroll.slips.zip');
        Route::get('/payroll/{payroll}/slips-download', [PdfController::class, 'downloadSlipZip'])->middleware('signed')->name('payroll.slips.download');
        Route::post('/payroll/{payroll}/paid', [PayrollController::class, 'markPaid'])->middleware('idempotent')->name('payroll.paid');
    });

    Route::middleware('role:DIREKSI')->group(function () {
        Route::post('/purchasing/{purchaseOrder}/approve', [PurchaseOrderController::class, 'approve'])->name('purchasing.approve');
        Route::post('/purchasing/{purchaseOrder}/reject', [PurchaseOrderController::class, 'reject'])->name('purchasing.reject');
        Route::post('/payroll/{payroll}/approve', [PayrollController::class, 'approve'])
            ->middleware(['password.confirm', 'idempotent'])->name('payroll.approve');
        Route::post('/payroll/{payroll}/reject', [PayrollController::class, 'reject'])
            ->middleware(['password.confirm', 'idempotent'])->name('payroll.reject');
    });

    Route::get('/attendance/overtime', [AttendanceController::class, 'overtimeIndex'])
        ->middleware('role:ADMIN|ADMIN_ABSENSI|MANDOR')->name('attendance.overtime.index');

    Route::post('/attendance/{attendanceLog}/overtime', [AttendanceController::class, 'proposeOvertime'])
        ->middleware('role:MANDOR')->name('attendance.overtime.propose');

    Route::middleware('role:ADMIN|ADMIN_ABSENSI')->group(function () {
        Route::get('/attendance', [AttendanceController::class, 'index'])->name('attendance.index');
        Route::post('/attendance', [AttendanceController::class, 'store'])->name('attendance.store');
        Route::post('/attendance/{attendanceLog}/overtime/approve', [AttendanceController::class, 'approveOvertime'])
            ->name('attendance.overtime.approve');
        Route::delete('/attendance/{attendanceLog}', [AttendanceController::class, 'destroy'])->name('attendance.destroy');
        Route::get('/attendance/import', [AttendanceImportController::class, 'index'])->name('attendance.import');
        Route::post('/attendance/import/preview', [AttendanceImportController::class, 'preview'])->name('attendance.import.preview');
        Route::post('/attendance/import/unmapped/{unmapped}/resolve', [AttendanceImportController::class, 'resolveUnmapped'])
            ->name('attendance.import.unmapped.resolve');
        Route::post('/attendance/import/profiles', [AttendanceMachineProfileController::class, 'store'])
            ->name('attendance.import.profiles.store');
        Route::put('/attendance/import/profiles/{profile}', [AttendanceMachineProfileController::class, 'update'])
            ->name('attendance.import.profiles.update');
        Route::delete('/attendance/import/profiles/{profile}', [AttendanceMachineProfileController::class, 'destroy'])
            ->name('attendance.import.profiles.destroy');
        Route::post('/attendance/import', [AttendanceImportController::class, 'store'])
            ->middleware('idempotent')->name('attendance.import.store');
    });

    Route::middleware('role:ADMIN|ADMIN_GUDANG|GUDANG|DIREKSI')->group(function () {
        Route::get('/inventory', [InventoryController::class, 'index'])->name('inventory.index');
        Route::get('/inventory/mutasi', [InventoryController::class, 'movements'])->name('inventory.movements');
        Route::get('/inventory/transfer', [InventoryController::class, 'transfers'])->name('inventory.transfers');
        Route::get('/inventory/export', [ReportExportController::class, 'ledger'])->name('inventory.export');
    });

    Route::middleware('role:ADMIN|ADMIN_GUDANG')->group(function () {
        Route::post('/inventory/items', [InventoryController::class, 'storeItem'])->name('inventory.items.store');
        Route::get('/inventory/master', [InventoryController::class, 'masterIndex'])->name('inventory.master');
        Route::post('/inventory/categories', [InventoryController::class, 'storeCategory'])->name('inventory.categories.store');
        Route::put('/inventory/categories/{category}', [InventoryController::class, 'updateCategory'])->name('inventory.categories.update');
        Route::delete('/inventory/categories/{category}', [InventoryController::class, 'destroyCategory'])->name('inventory.categories.destroy');
        Route::post('/inventory/warehouses', [InventoryController::class, 'storeWarehouse'])->name('inventory.warehouses.store');
        Route::put('/inventory/warehouses/{warehouse}', [InventoryController::class, 'updateWarehouse'])->name('inventory.warehouses.update');
        Route::delete('/inventory/warehouses/{warehouse}', [InventoryController::class, 'destroyWarehouse'])->name('inventory.warehouses.destroy');
        Route::post('/inventory/items/{item}/units', [InventoryController::class, 'storeUnit'])->name('inventory.items.units.store');
        Route::put('/inventory/items/{item}/units/{unit}', [InventoryController::class, 'updateUnit'])->name('inventory.items.units.update');
        Route::delete('/inventory/items/{item}/units/{unit}', [InventoryController::class, 'destroyUnit'])->name('inventory.items.units.destroy');
        Route::put('/inventory/items/{item}', [InventoryController::class, 'updateItem'])->name('inventory.items.update');
        Route::delete('/inventory/items/{item}', [InventoryController::class, 'destroyItem'])->name('inventory.items.destroy');
        Route::post('/inventory/transfer', [InventoryController::class, 'transfer'])
            ->middleware('idempotent')->name('inventory.transfer');
    });

    Route::middleware('role:ADMIN|DIREKSI')->group(function () {
        Route::post('/inventory/ledger/{ledger}/void', [VoidController::class, 'store'])
            ->middleware('idempotent')->name('inventory.void');
    });

    Route::middleware('role:ADMIN|ADMIN_GUDANG|GUDANG|DIREKSI')->group(function () {
        Route::get('/purchasing', [PurchaseOrderController::class, 'index'])->name('purchasing.index');
        Route::get('/purchasing/penerimaan', [PurchaseOrderController::class, 'receipts'])->name('purchasing.receipts');
        Route::get('/purchasing/export', [ReportExportController::class, 'purchaseOrders'])->name('purchasing.export');
        Route::get('/purchasing/{purchaseOrder}/pdf', [PdfController::class, 'purchaseOrder'])->middleware('signed')->name('purchasing.pdf');
    });

    Route::middleware('role:ADMIN|ADMIN_GUDANG|GUDANG')->group(function () {
        Route::post('/purchasing/{purchaseOrder}/receive', [PurchaseOrderController::class, 'receive'])
            ->middleware('idempotent')->name('purchasing.receive');
    });

    Route::middleware('role:ADMIN|ADMIN_GUDANG')->group(function () {
        Route::post('/purchasing', [PurchaseOrderController::class, 'store'])
            ->middleware('idempotent')->name('purchasing.store');
        Route::post('/purchasing/{purchaseOrder}/cancel', [PurchaseOrderController::class, 'cancel'])->name('purchasing.cancel');
        Route::get('/partners', [PartnerController::class, 'index'])->name('partners.index');
        Route::post('/partners/vendors', [PartnerController::class, 'storeVendor'])->name('partners.vendors.store');
        Route::put('/partners/vendors/{vendor}', [PartnerController::class, 'updateVendor'])->name('partners.vendors.update');
        Route::post('/partners/customers', [PartnerController::class, 'storeCustomer'])->name('partners.customers.store');
        Route::put('/partners/customers/{customer}', [PartnerController::class, 'updateCustomer'])->name('partners.customers.update');
    });

    Route::middleware('role:ADMIN|ADMIN_GUDANG|GUDANG|MANDOR|DIREKSI')->group(function () {
        Route::get('/spk', [SpkController::class, 'index'])->name('spk.index');
        Route::get('/spk/{spk}', [SpkController::class, 'show'])->name('spk.show');
        Route::get('/spk/{spk}/pdf', [PdfController::class, 'spk'])->middleware('signed')->name('spk.pdf');
    });

    Route::middleware('role:ADMIN')->group(function () {
        Route::post('/spk', [SpkController::class, 'store'])
            ->middleware('idempotent')->name('spk.store');
        Route::put('/spk/{spk}', [SpkController::class, 'update'])->name('spk.update');
        Route::post('/spk/{spk}/close', [SpkController::class, 'close'])->name('spk.close');
        Route::post('/spk/{spk}/release', [SpkController::class, 'release'])->name('spk.release');
    });

    Route::post('/spk/{spk}/cancel', [SpkController::class, 'cancel'])
        ->middleware('role:ADMIN|ADMIN_GUDANG')->name('spk.cancel');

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
        Route::get('/delivery/{deliveryOrder}/pdf', [PdfController::class, 'delivery'])->middleware('signed')->name('delivery.pdf');
    });

    Route::middleware('role:ADMIN|ADMIN_GUDANG|GUDANG')->group(function () {
        Route::post('/delivery', [DeliveryController::class, 'store'])
            ->middleware('idempotent')->name('delivery.store');
        Route::post('/delivery/{deliveryOrder}/status', [DeliveryController::class, 'updateStatus'])->name('delivery.status');
        Route::post('/delivery/{deliveryOrder}/cancel', [DeliveryController::class, 'cancel'])->name('delivery.cancel');
    });

    Route::middleware('role:ADMIN|DIREKSI')->group(function () {
        Route::get('/audit', [AuditController::class, 'index'])->name('audit.index');
        Route::get('/audit/export', [AuditController::class, 'export'])->name('audit.export');
    });

    Route::post('/session/extend', [AuthenticatedSessionController::class, 'extend'])->name('session.extend');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::get('/notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::post('/notifications/{notification}/read', [NotificationController::class, 'read'])->name('notifications.read');
    Route::post('/notifications/read-all', [NotificationController::class, 'readAll'])->name('notifications.read-all');
});

require __DIR__.'/auth.php';
