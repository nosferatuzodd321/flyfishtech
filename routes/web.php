<?php
use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\SiteController;
use App\Http\Controllers\SupportController;
use App\Http\Controllers\TradeController;
use App\Http\Controllers\WithdrawalController;
use Illuminate\Support\Facades\Route;
Route::get('/api/health',fn()=>response()->json(['ok'=>true]))->name('health');
Route::middleware('site.open')->group(function () {
    Route::get('/',[SiteController::class,'home'])->name('landing');
    Route::get('/markets',[SiteController::class,'markets'])->name('markets');
    foreach(['about','faq','privacy','terms','contact'] as $page) Route::view('/'.$page,'pages.'.$page)->name($page);
    Route::get('/login',[AuthController::class,'loginForm'])->name('login');
    Route::post('/login',[AuthController::class,'login'])->middleware('throttle:8,5')->name('login.store');
    Route::get('/register',[AuthController::class,'registerForm'])->name('register');
    Route::post('/register',[AuthController::class,'register'])->middleware('throttle:5,60')->name('register.store');
});
Route::post('/logout',[AuthController::class,'logout'])->middleware('auth')->name('logout');
Route::middleware(['auth','active','site.open'])->prefix('home')->group(function () {
    Route::get('/',[HomeController::class,'index'])->name('home');
    Route::get('/account',[HomeController::class,'account'])->name('account');
    Route::post('/account/password',[HomeController::class,'changePassword'])->name('account.password');
    Route::get('/send',[HomeController::class,'send'])->name('send');
    Route::get('/earn',[HomeController::class,'earn'])->name('earn');
    Route::get('/refer',[HomeController::class,'refer'])->name('refer');
    Route::get('/convert',[HomeController::class,'convert'])->name('convert');
    Route::get('/trade',[TradeController::class,'index'])->name('trade');
    Route::post('/trade',[TradeController::class,'store'])->middleware('throttle:20,1')->name('trade.store');
    Route::get('/withdrawals',[WithdrawalController::class,'index'])->name('withdrawals');
    Route::post('/withdrawals',[WithdrawalController::class,'store'])->middleware('throttle:5,10')->name('withdrawals.store');
    Route::get('/support',[SupportController::class,'index'])->name('support');
    Route::post('/support',[SupportController::class,'store'])->middleware('throttle:30,1')->name('support.store');
    Route::get('/attachments/{filename}',[SupportController::class,'attachment'])->name('attachment.show');
});
Route::prefix('admin')->middleware(['auth','active','admin'])->group(function () {
    Route::get('/',[AdminController::class,'index'])->name('admin');
    Route::post('/users/{user}/balance',[AdminController::class,'balance'])->name('admin.users.balance');
    Route::post('/users/{user}/block',[AdminController::class,'block'])->name('admin.users.block');
    Route::post('/invites',[AdminController::class,'createInvites'])->name('admin.invites.create');
    Route::delete('/invites/{code}',[AdminController::class,'deleteInvite'])->name('admin.invites.delete');
    Route::post('/trades/{trade}/close',[AdminController::class,'closeTrade'])->name('admin.trades.close');
    Route::post('/withdrawals/{withdrawal}',[AdminController::class,'processWithdrawal'])->name('admin.withdrawals.process');
    Route::post('/messages/{user}',[AdminController::class,'reply'])->name('admin.messages.reply');
    Route::post('/settings/site',[AdminController::class,'siteSettings'])->name('admin.settings.site');
});
