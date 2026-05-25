<?php

namespace App\Http\Controllers;

use App\Http\Resources\RankingCollection;
use App\Services\EntityService;
use Illuminate\Http\Request;

class RankingController extends Controller
{
    public function __construct(private readonly EntityService $entityService) {}

    public function index(Request $request): RankingCollection
    {
        $ranking = $this->entityService->getRanking(
            days: 7,
            perPage: $request->integer('per_page', 20),
        );

        return new RankingCollection($ranking);
    }
}
