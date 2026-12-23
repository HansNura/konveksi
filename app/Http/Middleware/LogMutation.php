<?php

namespace App\Http\Middleware;

use App\Models\AuditTrailLog;
use Closure;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Arr;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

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

        $parameters = collect($request->route()?->parameters() ?? []);
        $model = $parameters->first(fn ($value) => $value instanceof Model);
        $record = $parameters->last();
        $recordId = match (true) {
            $record instanceof Model => (string) $record->getRouteKey(),
            is_scalar($record) => (string) $record,
            default => '',
        };

        try {
            AuditTrailLog::create([
                'user_id' => $request->user()->id,
                'action' => $request->method(),
                'module' => mb_substr(strtoupper((string) str($request->path())->before('/')), 0, 50),
                'record_id' => mb_substr($recordId, 0, 100),
                'old_values' => $model
                    ? Arr::except($model->getOriginal(), ['password', 'remember_token'])
                    : null,
                'new_values' => $payload,
                'ip_address' => $request->ip(),
                'user_agent' => substr((string) $request->userAgent(), 0, 500),
            ]);
        } catch (Throwable $exception) {
            report($exception);
        }

        return $response;
    }
}
