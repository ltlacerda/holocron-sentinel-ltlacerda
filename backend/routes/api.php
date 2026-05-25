<?php

use App\Http\Controllers\EntityController;
use App\Http\Controllers\EventController;
use App\Http\Controllers\RankingController;
use Illuminate\Support\Facades\Route;

Route::get('/entities/ranking', [RankingController::class, 'index']);
Route::get('/entities', [EntityController::class, 'index']);
Route::post('/entities', [EntityController::class, 'store']);
Route::post('/events', [EventController::class, 'store']);
Route::get('/events/stream', [EventController::class, 'stream']);
