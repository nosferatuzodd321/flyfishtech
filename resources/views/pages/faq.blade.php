@extends('layouts.app')
@section('title','FAQ  -  Tradestokes')
@section('content')
<h1 class="text-3xl font-semibold">Frequently asked questions</h1><div class="mt-6 max-w-3xl space-y-4">@foreach([['How do I register?','Registration requires an invitation code and separate login and withdrawal passwords.'],['Where do prices come from?','Market data is requested from CoinGecko; if unavailable, the site displays fallback values.'],['How do withdrawals work?','Requests are reviewed by an administrator. Rejected requests are returned to your balance.'],['How do I reach support?','Sign in and send a message from the support page. You may attach an image.']] as [$q,$a])<details class="card p-5"><summary class="cursor-pointer font-medium">{{ $q }}</summary><p class="mt-3 text-slate-400">{{ $a }}</p></details>@endforeach</div>
@endsection
