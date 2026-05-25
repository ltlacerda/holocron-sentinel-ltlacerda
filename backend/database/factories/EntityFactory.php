<?php

namespace Database\Factories;

use App\Enums\EntityStatus;
use App\Models\Entity;
use Illuminate\Database\Eloquent\Factories\Factory;

class EntityFactory extends Factory
{
    protected $model = Entity::class;

    public function definition(): array
    {
        return [
            'name' => $this->faker->unique()->words(3, true),
            'status' => EntityStatus::Active,
            'critical_events_count' => 0,
        ];
    }

    public function suspended(): static
    {
        return $this->state(['status' => EntityStatus::Suspended]);
    }

    public function withCriticalCount(int $count): static
    {
        return $this->state(['critical_events_count' => $count]);
    }
}
