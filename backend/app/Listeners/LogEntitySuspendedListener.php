<?php

namespace App\Listeners;

use App\Events\EntitySuspended;
use Illuminate\Support\Facades\Log;

class LogEntitySuspendedListener
{
    public function handle(EntitySuspended $event): void
    {
        Log::warning('entity_suspended', [
            'entity_id' => $event->entity->id,
            'critical_events_count' => $event->entity->critical_events_count,
        ]);
    }
}
