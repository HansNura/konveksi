<?php

namespace App\Http\Middleware;

use App\Models\IdempotencyKey;
use Closure;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Ramsey\Uuid\Uuid;
use Symfony\Component\HttpFoundation\Response;

class EnsureIdempotency
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->isMethodSafe() || ! Auth::check()) {
            return $next($request);
        }

        $scope = $request->route()?->getName() ?: $request->path();
        $payload = json_encode($request->except(['_token', '_method', '_idempotency_key']), JSON_THROW_ON_ERROR);
        $hash = hash('sha256', $scope.'|'.Auth::id().'|'.$payload);
        $key = $request->header('Idempotency-Key')
            ?: $request->input('_idempotency_key')
            ?: Uuid::uuid5(Uuid::NAMESPACE_URL, $hash)->toString();

        $existing = IdempotencyKey::where('key', $key)->where('scope', $scope)->first();
        if ($existing && $existing->created_at && $existing->created_at->gt(now()->subMinutes(10))) {
            if ($existing->request_hash && ! hash_equals($existing->request_hash, $hash)) {
                abort(422, 'Idempotency key dipakai untuk payload berbeda.');
            }

            return back()->withErrors([
                'idempotency' => 'Permintaan yang sama sudah diproses. Muat ulang halaman bila perlu.',
            ]);
        }

        try {
            IdempotencyKey::create([
                'key' => $key,
                'scope' => $scope,
                'user_id' => Auth::id(),
                'request_hash' => $hash,
            ]);
        } catch (QueryException) {
            return back()->withErrors([
                'idempotency' => 'Permintaan serupa sedang diproses.',
            ]);
        }

        $response = $next($request);

        if ($response->getStatusCode() >= 400) {
            IdempotencyKey::where('key', $key)->where('scope', $scope)->delete();
        } else {
            IdempotencyKey::where('key', $key)->where('scope', $scope)
                ->update(['response_ref' => (string) $response->getStatusCode()]);
        }

        return $response;
    }
}
