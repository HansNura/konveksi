<?php

namespace App\Http\Middleware;

use App\Models\AuditTrailLog;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class LogMutation
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if ($request->isMethod('GET') || ! $request->user() || $response->getStatusCode() >= 400) {
            return $response;
        }

        $payload = collect($request->except(['password', 'password_confirmation', '_token', '_method']))
            ->map(fn ($value) => is_array($value) ? '[array]' : $value)
            ->all();

        AuditTrailLog::create([
            'user_id' => $request->user()->id,
            'action' => $request->method(),
            'module' => strtoupper((string) str($request->path())->before('/')),
            'record_id' => (string) ($request->route()?->parameters() ? collect($request->route()->parameters())->last() : ''),
            'new_values' => $payload,
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 500),
        ]);

        return $response;
    }
}
