<?php

namespace App\Http\Resources;

use App\Models\Event;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StoreEventResource extends JsonResource
{
    public function __construct(
        private readonly Event $event,
        private readonly bool $created,
    ) {
        parent::__construct($event);
    }

    public function toArray(Request $request): array
    {
        return [
            'created' => $this->created,
            'event' => (new EventResource($this->event))->resolve($request),
        ];
    }
}
