<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnforceSessionTimeout
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! Auth::check()) {
            return $next($request);
        }

        $minutes = Auth::user()->hasAnyRole(['GUDANG', 'MANDOR']) ? 480 : 120;
        $last = (int) $request->session()->get('last_activity_at', now()->timestamp);

        if (now()->timestamp - $last > $minutes * 60) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()->route('login')->withErrors([
                'username' => 'Sesi berakhir karena tidak ada aktivitas. Silakan masuk kembali.',
            ]);
        }

        $request->session()->put('last_activity_at', now()->timestamp);

        return $next($request);
    }
}
