<?php

namespace App\Events;

use App\Models\Event;
use Illuminate\Foundation\Events\Dispatchable;

class EventRegistered
{
    use Dispatchable;

    public function __construct(
        public readonly Event $event,
        public readonly string $entityName,
    ) {}
}
