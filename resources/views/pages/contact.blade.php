@extends('layouts.app')
@section('title','Contact  -  Tradestokes')
@section('content')
<div class="max-w-2xl"><h1 class="text-3xl font-semibold">Contact support</h1><p class="mt-3 text-slate-400">For help with your account, sign in and use the private support inbox.</p><a class="btn mt-5" href="{{ auth()->check()?route('support'):route('login') }}">Open support</a></div>
@endsection