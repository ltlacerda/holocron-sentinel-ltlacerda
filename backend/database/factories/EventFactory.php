<?php

namespace Database\Factories;

use App\Enums\EventType;
use App\Models\Entity;
use App\Models\Event;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

class EventFactory extends Factory
{
    protected $model = Event::class;

    public function definition(): array
    {
        return [
            'entity_id' => Entity::factory(),
            'external_id' => (string) Str::uuid(),
            'type' => EventType::Info,
            'payload' => ['source' => $this->faker->word()],
        ];
    }

    public function critical(): static
    {
        return $this->state(['type' => EventType::Critical]);
    }

    public function warning(): static
    {
        return $this->state(['type' => EventType::Warning]);
    }

    public function forEntity(Entity $entity): static
    {
        return $this->state(['entity_id' => $entity->id]);
    }
}
