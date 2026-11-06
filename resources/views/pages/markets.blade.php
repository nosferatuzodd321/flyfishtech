@extends('layouts.app')
@section('title','Markets  -  Tradestokes')
@section('content')
<h1 class="text-3xl font-semibold">Markets</h1><p class="mt-2 text-slate-400">Indicative USD prices, updated when CoinGecko is available.</p><div class="mt-6 overflow-x-auto card"><table class="w-full text-left text-sm"><thead class="border-b border-white/10 text-slate-400"><tr><th class="p-4">Asset</th><th class="p-4">Price</th></tr></thead><tbody>@foreach($prices as $symbol=>$price)<tr class="border-b border-white/5"><td class="p-4 font-semibold">{{ $symbol }}</td><td class="p-4 font-mono">${{ number_format($price,$price < 1 ? 4 : 2) }}</td></tr>@endforeach</tbody></table></div>
@endsection