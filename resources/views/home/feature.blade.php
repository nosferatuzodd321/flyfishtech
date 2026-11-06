@extends('layouts.app')
@section('title',$title.'  -  Tradestokes')
@section('content')
<div class="card max-w-2xl p-7"><h1 class="text-3xl font-semibold">{{ $title }}</h1><p class="mt-3 text-slate-400">{{ $body }}</p><a class="btn mt-6" href="{{ route('home') }}">Back to dashboard</a></div>
@endsection