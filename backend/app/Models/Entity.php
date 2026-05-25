<?php

namespace App\Models;

use App\Enums\EntityStatus;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Entity extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = ['name', 'status', 'critical_events_count'];

    /** @var array<string, mixed> */
    protected $attributes = [
        'status' => 'active',
        'critical_events_count' => 0,
    ];

    protected $casts = [
        'status' => EntityStatus::class,
        'critical_events_count' => 'integer',
    ];

    public function events(): HasMany
    {
        return $this->hasMany(Event::class);
    }
}
