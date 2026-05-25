<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreEntityRequest;
use App\Http\Resources\EntityCollection;
use App\Http\Resources\EntityResource;
use App\Services\EntityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EntityController extends Controller
{
    public function __construct(private readonly EntityService $entityService) {}

    public function store(StoreEntityRequest $request): JsonResponse
    {
        $entity = $this->entityService->createEntity($request);

        return response()->json(
            (new EntityResource($entity))->resolve($request),
            201
        );
    }

    public function index(Request $request): EntityCollection
    {
        $paginator = $this->entityService->listWithStats(
            filters: $request->only(['status', 'search']),
            perPage: $request->integer('per_page', 20),
            sortDir: $request->string('sort_dir', 'desc')->toString(),
        );

        return new EntityCollection($paginator);
    }
}
