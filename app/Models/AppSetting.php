<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Schema;

class AppSetting extends Model
{
    protected $guarded = [];

    public static function current(): self
    {
        if (! Schema::hasTable('app_settings')) {
            return new static([
                'site_name' => 'WildShell',
                'company_name' => 'Pabrik Konveksi WildShell',
                'tagline' => 'Exploring Together',
                'primary_color' => '#f15a29',
            ]);
        }

        return static::query()->first() ?? new static([
            'site_name' => 'WildShell',
            'company_name' => 'Pabrik Konveksi WildShell',
            'tagline' => 'Exploring Together',
            'primary_color' => '#f15a29',
        ]);
    }
}
