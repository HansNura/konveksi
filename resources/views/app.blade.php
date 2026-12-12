@php($branding = \App\Models\AppSetting::current())
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        <title inertia>{{ $branding->site_name }}</title>
        <link rel="icon" href="{{ $branding->favicon_path ? asset($branding->favicon_path) : asset('favicon.ico') }}">
        <style>:root { --brand: {{ $branding->primary_color }}; }</style>
        <script>window.__APP_NAME__ = @json($branding->site_name);</script>

        <!-- Fonts -->
        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=inter:400,500,600,700|plus-jakarta-sans:500,600,700,800&display=swap" rel="stylesheet" />

        <!-- Theme & motion sebelum paint (hindari flash) -->
        <script>
            (function () {
                var root = document.documentElement;
                try {
                    if (localStorage.getItem('konveksi-theme') === 'dark') {
                        root.classList.add('dark');
                    }
                    root.classList.toggle(
                        'motion',
                        localStorage.getItem('konveksi-motion') !== 'off'
                    );
                } catch (e) {
                    root.classList.add('motion');
                }
            })();
        </script>

        <!-- Scripts -->
        @routes
        @viteReactRefresh
        @vite(['resources/js/app.tsx', "resources/js/Pages/{$page['component']}.tsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
