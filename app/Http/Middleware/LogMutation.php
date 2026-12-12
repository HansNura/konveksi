<?php

namespace App\Http\Middleware;

use App\Models\AuditTrailLog;
use Closure;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Arr;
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
            ->map(fn ($value) => match (true) {
                $value instanceof UploadedFile => '[file] '.$value->getClientOriginalName(),
                is_array($value) => '[array]',
                default => $value,
            })
            ->all();

        $model = collect($request->route()?->parameters() ?? [])
            ->first(fn ($value) => $value instanceof Model);

        AuditTrailLog::create([
            'user_id' => $request->user()->id,
            'action' => $request->method(),
            'module' => strtoupper((string) str($request->path())->before('/')),
            'record_id' => (string) ($request->route()?->parameters() ? collect($request->route()->parameters())->last() : ''),
            'old_values' => $model
                ? Arr::except($model->getOriginal(), ['password', 'remember_token'])
                : null,
            'new_values' => $payload,
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 500),
        ]);

        return $response;
    }
}
