<?php

use App\Http\Controllers\SessionController;
use App\Models\User;
use Illuminate\Support\Facades\Route;

Route::view('/', 'welcome')->name('login');
Route::prefix('api')->group(function () {
    Route::middleware('guest')->group(function () {
        Route::post('register', [SessionController::class, 'register'])->middleware('throttle:5,1');
        Route::post('login', [SessionController::class, 'login'])->middleware('throttle:8,1');
    });
    Route::middleware('auth')->group(function () {
        Route::get('me', [SessionController::class, 'show']);
        Route::post('logout', [SessionController::class, 'logout']);
        Route::get('admin/summary', fn () => ['players' => User::count()])
            ->middleware('can:admin');
    });
});

Route::get('/api/atlas', [\App\Http\Controllers\AtlasController::class,'state']);
Route::get('/api/districts/{id}/neighbors', [\App\Http\Controllers\AtlasController::class,'neighbors'])->whereNumber('id');
Route::post('/api/start', [\App\Http\Controllers\AtlasController::class,'start'])->middleware(['auth','throttle:20,1']);
Route::post('/api/admin/starts', [\App\Http\Controllers\AtlasController::class,'configure'])->middleware(['auth','can:admin']);

Route::controller(\App\Http\Controllers\LearningController::class)->group(function () {
    Route::get('/api/lessons/{id}','show')->whereNumber('id');
    Route::middleware(['auth','throttle:60,1'])->group(function () {
        Route::post('/api/lessons/{id}/read','read')->whereNumber('id');
        Route::post('/api/lessons/{id}/exam','start')->whereNumber('id');
        Route::post('/api/exams/{attempt}/submit','submit')->whereNumber('attempt');
        Route::middleware('can:admin')->group(function () {
            Route::get('/api/admin/lessons/{id}','editor')->whereNumber('id');
            Route::post('/api/admin/lessons/{id}','save')->whereNumber('id');
        });
    });
});

Route::middleware(['auth','throttle:90,1'])->controller(\App\Http\Controllers\CampaignController::class)->group(function(){
    Route::get('/api/campaigns','summary');
    Route::post('/api/campaigns','launch');
    Route::post('/api/campaigns/{id}/reinforce','reinforce')->whereNumber('id');
    Route::post('/api/campaigns/{id}/turn','turn')->whereNumber('id');
});

Route::post('/api/estate', [\App\Http\Controllers\EstateController::class,'manage'])->middleware(['auth','throttle:100,1']);

Route::post('/api/divan', [\App\Http\Controllers\DivanController::class,'manage'])->middleware(['auth','throttle:90,1']);
Route::post('/api/barracks', [\App\Http\Controllers\CampaignController::class,'barracks'])->middleware(['auth','throttle:90,1']);

Route::middleware(['auth','throttle:60,1'])->controller(\App\Http\Controllers\TrafficController::class)->group(function(){
    Route::get('/api/traffic','index');
    Route::post('/api/traffic/{id}/raid','raid')->whereNumber('id');
});

Route::post('/api/guild', [\App\Http\Controllers\GuildController::class,'manage'])->middleware(['auth','throttle:240,1']);
Route::post('/api/signals', [\App\Http\Controllers\SignalController::class,'inbox'])->middleware(['auth','throttle:90,1']);

Route::post('/api/explore', [\App\Http\Controllers\ExplorationController::class,'manage'])->middleware(['auth','throttle:90,1']);
Route::post('/api/realm', [\App\Http\Controllers\RealmController::class,'manage'])->middleware(['auth','throttle:90,1']);
Route::post('/api/push', [\App\Http\Controllers\PushController::class,'manage'])->middleware(['auth','throttle:20,1']);
Route::post('/api/rewards', [\App\Http\Controllers\RewardController::class,'manage'])->middleware(['auth','throttle:70,1']);
Route::get('/api/admob/ssv', [\App\Http\Controllers\RewardController::class,'callback'])->middleware('throttle:240,1');
Route::match(['get','post'],'/api/akin',[\App\Http\Controllers\AkinController::class,'sync'])->middleware(['auth','throttle:20,1']);
Route::get('/api/akin/rankings',[\App\Http\Controllers\AkinController::class,'rankings'])->middleware('throttle:30,1');
