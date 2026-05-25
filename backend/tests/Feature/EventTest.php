<?php

use App\Enums\EntityStatus;
use App\Models\Entity;
use App\Models\Event;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

describe('POST /api/events — sucesso', function () {
    it('creates a new event and returns 201 with created: true', function () {
        $entity = Entity::factory()->create();

        $response = $this->postJson('/api/events', [
            'entity_id' => $entity->id,
            'external_id' => 'evt-001',
            'type' => 'info',
            'payload' => ['source' => 'test'],
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('created', true)
            ->assertJsonStructure(['created', 'event' => ['id', 'entity_id', 'external_id', 'type', 'payload', 'created_at']]);

        expect(Event::where('external_id', 'evt-001')->exists())->toBeTrue();
    });

    it('increments critical_events_count for critical events', function () {
        $entity = Entity::factory()->create();

        $this->postJson('/api/events', [
            'entity_id' => $entity->id,
            'external_id' => 'evt-critical-001',
            'type' => 'critical',
            'payload' => ['threat' => 'empire'],
        ])->assertStatus(201);

        expect($entity->fresh()->critical_events_count)->toBe(1);
    });

    it('does not increment critical_events_count for info or warning events', function () {
        $entity = Entity::factory()->create();

        $this->postJson('/api/events', [
            'entity_id' => $entity->id,
            'external_id' => 'evt-info-001',
            'type' => 'info',
            'payload' => [],
        ]);

        $this->postJson('/api/events', [
            'entity_id' => $entity->id,
            'external_id' => 'evt-warning-001',
            'type' => 'warning',
            'payload' => [],
        ]);

        expect($entity->fresh()->critical_events_count)->toBe(0);
    });
});

describe('POST /api/events — idempotência', function () {
    it('returns 200 with created: false for duplicate external_id', function () {
        $entity = Entity::factory()->create();
        $payload = [
            'entity_id' => $entity->id,
            'external_id' => 'evt-dup-001',
            'type' => 'info',
            'payload' => ['data' => 'x'],
        ];

        $this->postJson('/api/events', $payload)->assertStatus(201);
        $second = $this->postJson('/api/events', $payload)->assertStatus(200);

        $second->assertJsonPath('created', false);
        expect(Event::where('external_id', 'evt-dup-001')->count())->toBe(1);
    });

    it('does not double-increment critical_events_count on duplicate critical event', function () {
        $entity = Entity::factory()->create();
        $payload = [
            'entity_id' => $entity->id,
            'external_id' => 'evt-crit-dup',
            'type' => 'critical',
            'payload' => [],
        ];

        $this->postJson('/api/events', $payload)->assertStatus(201);
        $this->postJson('/api/events', $payload)->assertStatus(200);

        expect($entity->fresh()->critical_events_count)->toBe(1);
    });

    it('handles many identical requests without creating duplicates', function () {
        $entity = Entity::factory()->create();
        $payload = [
            'entity_id' => $entity->id,
            'external_id' => 'evt-concurrent-001',
            'type' => 'info',
            'payload' => ['test' => true],
        ];

        collect(range(1, 10))->each(fn () => $this->postJson('/api/events', $payload));

        expect(Event::where('external_id', 'evt-concurrent-001')->count())->toBe(1);
    });
});

describe('POST /api/events — entidade suspensa', function () {
    it('returns 409 when entity is suspended', function () {
        $entity = Entity::factory()->suspended()->create();

        $this->postJson('/api/events', [
            'entity_id' => $entity->id,
            'external_id' => 'evt-suspended-001',
            'type' => 'info',
            'payload' => [],
        ])->assertStatus(409)
            ->assertJsonPath('message', fn ($v) => str_contains(strtolower($v), 'suspend'));
    });
});

describe('POST /api/events — suspensão automática', function () {
    it('suspends entity when critical_events_count reaches limit', function () {
        $limit = config('app.critical_events_limit', 10);
        $entity = Entity::factory()->withCriticalCount($limit - 1)->create();

        $this->postJson('/api/events', [
            'entity_id' => $entity->id,
            'external_id' => 'evt-suspending',
            'type' => 'critical',
            'payload' => [],
        ])->assertStatus(201);

        $fresh = $entity->fresh();
        expect($fresh->status)->toBe(EntityStatus::Suspended);
        expect($fresh->critical_events_count)->toBe($limit);
    });

    it('does not suspend entity before reaching limit', function () {
        $limit = config('app.critical_events_limit', 10);
        $entity = Entity::factory()->withCriticalCount($limit - 2)->create();

        $this->postJson('/api/events', [
            'entity_id' => $entity->id,
            'external_id' => 'evt-not-suspending',
            'type' => 'critical',
            'payload' => [],
        ])->assertStatus(201);

        expect($entity->fresh()->status)->toBe(EntityStatus::Active);
    });
});

describe('POST /api/events — validação', function () {
    it('rejects invalid event type with 422', function () {
        $entity = Entity::factory()->create();

        $this->postJson('/api/events', [
            'entity_id' => $entity->id,
            'external_id' => 'evt-bad-type',
            'type' => 'unknown',
            'payload' => [],
        ])->assertStatus(422)
            ->assertJsonStructure(['errors' => ['type']]);
    });

    it('rejects non-existent entity_id with 422', function () {
        $this->postJson('/api/events', [
            'entity_id' => '00000000-0000-0000-0000-000000000000',
            'external_id' => 'evt-no-entity',
            'type' => 'info',
            'payload' => [],
        ])->assertStatus(422)
            ->assertJsonStructure(['errors' => ['entity_id']]);
    });
});

describe('GET /api/events/stream', function () {
    it('returns text/event-stream content type', function () {
        $response = $this->get('/api/events/stream');
        expect($response->headers->get('Content-Type'))->toContain('text/event-stream');
    })->skip(function () {
        try {
            \Illuminate\Support\Facades\Redis::connection()->ping();
            return false;
        } catch (\Throwable) {
            return true;
        }
    }, 'Redis indisponível — suba com docker-compose up e rode novamente');
});
