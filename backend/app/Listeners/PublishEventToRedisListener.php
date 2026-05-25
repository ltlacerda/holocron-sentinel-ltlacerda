<?php

namespace App\Listeners;

use App\Events\EventRegistered;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Redis;

class PublishEventToRedisListener
{
    public function handle(EventRegistered $event): void
    {
        $e = $event->event;
        $sseId = $e->created_at->toISOString().'|'.$e->id;

        $data = [
            'id' => $e->id,
            'entity_id' => $e->entity_id,
            'entity_name' => $event->entityName,
            'external_id' => $e->external_id,
            'type' => $e->type->value,
            'payload' => $e->payload,
            'created_at' => $e->created_at->toISOString(),
        ];

        $sseMessage = "id: {$sseId}\ndata: ".json_encode($data)."\n\n";

        Redis::publish('sentinel-events', $sseMessage);

        Log::debug('event_published_to_redis', ['event_id' => $e->id, 'sse_id' => $sseId]);
    }
}
