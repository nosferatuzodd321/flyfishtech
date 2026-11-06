@extends('layouts.app')
@section('title','Referral  -  Tradestokes')
@section('content')
<div class="card max-w-2xl p-7"><h1 class="text-3xl font-semibold">Referral</h1><p class="mt-3 text-slate-400">Share your invitation code with people you refer.</p><div class="mt-6 rounded-xl bg-black/20 p-5"><p class="text-sm text-slate-400">Your code</p><p class="mt-2 font-mono text-2xl text-orange-300">{{ $code ?? 'No code assigned' }}</p><p class="mt-3 text-sm text-slate-400">Accounts registered: {{ $count }}</p></div></div>
@endsection