<?php

namespace App\Listeners;

use App\Events\EventRegistered;
use Illuminate\Support\Facades\Log;

class LogEventRegisteredListener
{
    public function handle(EventRegistered $event): void
    {
        Log::info('event_registered', [
            'event_id' => $event->event->id,
            'entity_id' => $event->event->entity_id,
            'external_id' => $event->event->external_id,
            'type' => $event->event->type->value,
        ]);
    }
}
