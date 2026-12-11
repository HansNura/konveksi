<?php

namespace App\Services;

use App\Models\AuditTrailLog;
use Illuminate\Support\Facades\Auth;

class AuditLogger
{
    public function log(string $action, string $module, ?string $recordId = null, array $newValues = [], array $oldValues = []): void
    {
        AuditTrailLog::create([
            'user_id' => Auth::id(),
            'action' => $action,
            'module' => $module,
            'record_id' => $recordId,
            'old_values' => $oldValues ?: null,
            'new_values' => $newValues ?: null,
            'ip_address' => request()->ip(),
            'user_agent' => substr((string) request()->userAgent(), 0, 500),
        ]);
    }
}
