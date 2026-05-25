<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreEventRequest;
use App\Http\Resources\StoreEventResource;
use App\Services\EventService;
use App\Services\SseService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class EventController extends Controller
{
    public function __construct(
        private readonly EventService $eventService,
        private readonly SseService $sseService,
    ) {}

    public function store(StoreEventRequest $request): JsonResponse
    {
        $result = $this->eventService->register($request);

        return response()->json(
            (new StoreEventResource(
                event: $result['event'],
                created: $result['created'],
            ))->resolve($request),
            $result['created'] ? 201 : 200,
        );
    }

    public function stream(Request $request): StreamedResponse
    {
        return response()->stream(
            callback: function () use ($request) {
                if (ob_get_level() > 0) {
                    ob_end_clean();
                }
                @ini_set('zlib.output_compression', '0');
                $this->sseService->listen($request);
            },
            status: 200,
            headers: [
                'Content-Type' => 'text/event-stream',
                'Cache-Control' => 'no-cache',
                'X-Accel-Buffering' => 'no',
                'Connection' => 'keep-alive',
            ],
        );
    }
}
