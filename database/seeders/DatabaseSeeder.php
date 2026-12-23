<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            InitialSetupSeeder::class,
            DemoAttendanceSeeder::class,
            DemoOperationsSeeder::class,
            WildShellDemoSeeder::class,
            InventoryDummySeeder::class,
            PurchaseOrderDummySeeder::class,
            DeliveryDummySeeder::class,
        ]);
    }
}
