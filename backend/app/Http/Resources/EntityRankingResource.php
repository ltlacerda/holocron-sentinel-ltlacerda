<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;

class EntityRankingResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'status' => $this->status->value,
            'critical_events_in_period' => (int) $this->critical_events_in_period,
            'last_event_at' => $this->last_event_at
                ? Carbon::parse($this->last_event_at)->toISOString()
                : null,
        ];
    }
}
