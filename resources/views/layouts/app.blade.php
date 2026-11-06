<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="theme-color" content="#17181c">
    <link rel="manifest" href="{{ asset('manifest.json') }}">
    <link rel="icon" type="image/svg+xml" href="{{ asset('brand-mark.svg') }}">
    <title>@yield('title', 'Tradestokes')</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="min-h-screen">
    <!--
    THESIS: Tradestokes presents market information and account actions as a clear exchange dispatch board, not a promise of profit.
    OWN-WORLD: Graphite ground, ruled market bands, ember-orange identity and action signals, warm near-white type, and green/red reserved for gain and loss states.
    STORY: Visitors see available market information, understand the existing account and support tools, then choose markets or account creation.
    FIRST VIEWPORT: Compact dispatch masthead and mark above the existing split hero; product statement and actions left, seven-asset market board right. Keep prices tabular and labels aligned.
    FORM: Market dispatch board, fourth of seven grounded directions; seed e27e7a0b.
    FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
    -->
    <header class="site-header">
        <nav class="site-nav" aria-label="Main navigation">
            <a class="brand-lockup" href="{{ route('landing') }}" aria-label="Tradestokes home">
                <img class="brand-mark" src="{{ asset('brand-mark.svg') }}" alt="" width="38" height="38">
                <span class="brand-name">Trade<span>stokes</span></span>
            </a>
            <div class="nav-links">
                <a href="{{ route('markets') }}">Markets</a>
                <a href="{{ route('faq') }}">FAQ</a>
                @auth
                    <a href="{{ auth()->user()->is_admin ? route('admin') : route('home') }}">Dashboard</a>
                    <form method="POST" action="{{ route('logout') }}">@csrf<button class="nav-action">Log out</button></form>
                @else
                    <a href="{{ route('login') }}">Log in</a>
                    <a class="btn nav-cta" href="{{ route('register') }}">Create account</a>
                @endauth
            </div>
        </nav>
    </header>
    <main class="page-shell">
        @if(session('success'))
            <div class="flash flash-success" role="status">{{ session('success') }}</div>
        @endif
        @if($errors->any())
            <div class="flash flash-error" role="alert"><ul class="list-inside list-disc">@foreach($errors->all() as $error)<li>{{ $error }}</li>@endforeach</ul></div>
        @endif
        @yield('content')
    </main>
    <footer class="site-footer">
        <div class="footer-links"><a href="{{ route('about') }}">About</a><a href="{{ route('contact') }}">Contact</a><a href="{{ route('privacy') }}">Privacy</a><a href="{{ route('terms') }}">Terms</a></div>
        <p>Tradestokes <span aria-hidden="true">/</span> Digital asset markets carry risk.</p>
    </footer>
</body>
</html>
