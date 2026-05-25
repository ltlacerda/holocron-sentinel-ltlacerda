<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;

class EntityResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'status' => $this->status->value,
            'critical_events_count' => $this->critical_events_count,
            'total_events' => (int) ($this->total_events ?? 0),
            'total_critical_events' => $this->critical_events_count,
            'last_event_at' => $this->events_max_created_at
                ? Carbon::parse($this->events_max_created_at)->toISOString()
                : null,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
