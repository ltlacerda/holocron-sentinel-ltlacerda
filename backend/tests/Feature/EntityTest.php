<?php

use App\Models\Entity;
use App\Models\Event;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

describe('POST /api/entities', function () {
    it('creates an entity with active status and zero critical count', function () {
        $response = $this->postJson('/api/entities', ['name' => 'Alderaan']);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'active')
            ->assertJsonPath('name', 'Alderaan')
            ->assertJsonPath('critical_events_count', 0);

        expect(Entity::where('name', 'Alderaan')->exists())->toBeTrue();
    });

    it('rejects duplicate entity names with 422', function () {
        Entity::factory()->create(['name' => 'Tatooine']);

        $this->postJson('/api/entities', ['name' => 'Tatooine'])
            ->assertStatus(422)
            ->assertJsonPath('errors.name.0', fn ($v) => str_contains($v, 'taken') || str_contains($v, 'already'));
    });

    it('rejects missing name with 422', function () {
        $this->postJson('/api/entities', [])
            ->assertStatus(422)
            ->assertJsonStructure(['message', 'errors' => ['name']]);
    });
});

describe('GET /api/entities', function () {
    it('returns paginated entities with stats', function () {
        $entity = Entity::factory()->withCriticalCount(2)->create();
        Event::factory()->forEntity($entity)->count(3)->create();
        Event::factory()->forEntity($entity)->critical()->count(2)->create();

        $response = $this->getJson('/api/entities');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'data' => [['id', 'name', 'status', 'critical_events_count',
                    'total_events', 'total_critical_events', 'last_event_at',
                    'created_at', 'updated_at']],
                'meta' => ['current_page', 'last_page', 'per_page', 'total'],
            ]);

        $item = collect($response->json('data'))->firstWhere('id', $entity->id);
        expect($item['total_events'])->toBe(5);
        expect($item['total_critical_events'])->toBe(2);
        expect($item['last_event_at'])->not->toBeNull();
    });

    it('filters entities by status', function () {
        Entity::factory()->create(['name' => 'Active One']);
        Entity::factory()->suspended()->create(['name' => 'Suspended One']);

        $activeOnly = $this->getJson('/api/entities?status=active');
        $activeOnly->assertStatus(200);
        $activeNames = collect($activeOnly->json('data'))->pluck('name');
        expect($activeNames)->toContain('Active One');
        expect($activeNames)->not->toContain('Suspended One');

        $suspendedOnly = $this->getJson('/api/entities?status=suspended');
        $suspendedNames = collect($suspendedOnly->json('data'))->pluck('name');
        expect($suspendedNames)->toContain('Suspended One');
        expect($suspendedNames)->not->toContain('Active One');
    });

    it('returns empty data array when no entities exist', function () {
        $this->getJson('/api/entities')
            ->assertStatus(200)
            ->assertJsonPath('data', [])
            ->assertJsonPath('meta.total', 0);
    });
});

describe('GET /api/entities/ranking', function () {
    it('returns entities ranked by critical events in last 7 days', function () {
        $entityA = Entity::factory()->create(['name' => 'Entity A']);
        $entityB = Entity::factory()->create(['name' => 'Entity B']);

        Event::factory()->forEntity($entityA)->critical()->count(3)->create();
        Event::factory()->forEntity($entityB)->critical()->count(1)->create();

        $response = $this->getJson('/api/entities/ranking');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'data' => [['id', 'name', 'status', 'critical_events_in_period', 'last_event_at']],
                'meta' => ['current_page', 'last_page', 'per_page', 'total'],
            ]);

        $data = $response->json('data');
        expect($data[0]['name'])->toBe('Entity A');
        expect($data[0]['critical_events_in_period'])->toBe(3);
        expect($data[1]['name'])->toBe('Entity B');
    });

    it('excludes entities with no critical events in period', function () {
        $entity = Entity::factory()->create();
        Event::factory()->forEntity($entity)->count(5)->create(); // info events only

        $response = $this->getJson('/api/entities/ranking');
        $response->assertStatus(200);
        expect($response->json('data'))->toBeEmpty();
    });
});
