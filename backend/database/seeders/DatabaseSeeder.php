<?php

namespace Database\Seeders;

use App\Enums\EntityStatus;
use App\Models\Entity;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $entities = [
            'Yavin IV',
            'Hoth Base Echo',
            'Millennium Falcon',
            'Dagobah Station',
            'Mon Calamari Fleet',
        ];

        foreach ($entities as $name) {
            Entity::firstOrCreate(['name' => $name], [
                'status' => EntityStatus::Active,
                'critical_events_count' => 0,
            ]);
        }
    }
}
