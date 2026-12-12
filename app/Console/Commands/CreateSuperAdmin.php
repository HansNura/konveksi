<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;

class CreateSuperAdmin extends Command
{
    protected $signature = 'superadmin:create
        {--username=superadmin : Username akun}
        {--email=superadmin@konveksi.local : Email akun}
        {--name=Super Admin : Nama tampilan}
        {--password= : Sandi akun; fallback SEED_DEMO_PASSWORD}';

    protected $description = 'Buat atau sinkronkan akun Super Admin dengan akses penuh';

    public function handle(): int
    {
        $password = (string) ($this->option('password') ?: env('SEED_DEMO_PASSWORD'));

        if ($password === '') {
            $this->error('Isi --password atau set SEED_DEMO_PASSWORD.');

            return self::FAILURE;
        }

        $username = (string) $this->option('username');
        $email = (string) $this->option('email');
        $name = (string) $this->option('name');

        Role::firstOrCreate(['name' => 'SUPER_ADMIN', 'guard_name' => 'web']);

        $user = User::updateOrCreate(
            ['username' => $username],
            [
                'name' => $name,
                'email' => $email,
                'password' => Hash::make($password),
                'is_active' => true,
                'must_change_password' => false,
                'failed_login_attempts' => 0,
                'locked_until' => null,
            ]
        );
        $user->syncRoles(['SUPER_ADMIN']);

        $this->info("Super Admin siap: {$username} ({$email})");
        $this->line('Akses: seluruh route, policy, dan menu. Aksi tetap masuk audit trail.');

        return self::SUCCESS;
    }
}
