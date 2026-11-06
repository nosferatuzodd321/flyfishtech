<?php
use Illuminate\Support\Facades\Artisan;
Artisan::command('about-tradestokes', function () {
    $this->comment('Tradestokes on Laravel 13, PHP 8.4, and MySQL.');
})->purpose('Display project runtime information');
