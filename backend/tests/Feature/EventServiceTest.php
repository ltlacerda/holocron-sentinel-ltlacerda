<?php

use App\Enums\EntityStatus;
use App\Enums\EventType;
use App\Exceptions\EntitySuspendedException;
use App\Http\Requests\StoreEventRequest;
use App\Models\Entity;
use App\Models\Event;
use App\Services\EventService;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

function makeEventRequest(array $data): StoreEventRequest
{
    $request = Mockery::mock(StoreEventRequest::class);
    $request->shouldReceive('validated')->andReturnUsing(
        fn (?string $key = null) => $key ? ($data[$key] ?? null) : $data
    );

    return $request;
}

describe('EventService::register — criação', function () {
    it('retorna created=true e o evento na primeira inserção', function () {
        $service = app(EventService::class);
        $entity = Entity::factory()->create();

        $result = $service->register(makeEventRequest([
            'entity_id' => $entity->id,
            'external_id' => 'svc-evt-001',
            'type' => 'info',
            'payload' => ['origin' => 'service-test'],
        ]));

        expect($result['created'])->toBeTrue();
        expect($result['event'])->toBeInstanceOf(Event::class);
        expect($result['event']->external_id)->toBe('svc-evt-001');
    });

    it('persiste o evento com os dados corretos', function () {
        $service = app(EventService::class);
        $entity = Entity::factory()->create();

        $service->register(makeEventRequest([
            'entity_id' => $entity->id,
            'external_id' => 'svc-evt-persist',
            'type' => 'warning',
            'payload' => ['detail' => 'x'],
        ]));

        $this->assertDatabaseHas('events', [
            'entity_id' => $entity->id,
            'external_id' => 'svc-evt-persist',
            'type' => 'warning',
        ]);
    });
});

describe('EventService::register — idempotência', function () {
    it('retorna created=false com o evento original na segunda chamada', function () {
        $service = app(EventService::class);
        $entity = Entity::factory()->create();
        $payload = [
            'entity_id' => $entity->id,
            'external_id' => 'svc-dup-001',
            'type' => 'info',
            'payload' => [],
        ];

        $first = $service->register(makeEventRequest($payload));
        $second = $service->register(makeEventRequest($payload));

        expect($second['created'])->toBeFalse();
        expect($second['event']->id)->toBe($first['event']->id);
        expect(Event::where('external_id', 'svc-dup-001')->count())->toBe(1);
    });

    it('não incrementa critical_events_count em duplicata de evento crítico', function () {
        $service = app(EventService::class);
        $entity = Entity::factory()->create();
        $payload = [
            'entity_id' => $entity->id,
            'external_id' => 'svc-crit-dup',
            'type' => 'critical',
            'payload' => [],
        ];

        $service->register(makeEventRequest($payload));
        $service->register(makeEventRequest($payload));

        expect($entity->fresh()->critical_events_count)->toBe(1);
    });
});

describe('EventService::register — regras de negócio críticas', function () {
    it('incrementa critical_events_count apenas para eventos do tipo critical', function () {
        $service = app(EventService::class);
        $entity = Entity::factory()->create();

        $service->register(makeEventRequest([
            'entity_id' => $entity->id, 'external_id' => 'e-info',
            'type' => 'info', 'payload' => [],
        ]));
        $service->register(makeEventRequest([
            'entity_id' => $entity->id, 'external_id' => 'e-warning',
            'type' => 'warning', 'payload' => [],
        ]));
        $service->register(makeEventRequest([
            'entity_id' => $entity->id, 'external_id' => 'e-critical',
            'type' => 'critical', 'payload' => [],
        ]));

        expect($entity->fresh()->critical_events_count)->toBe(1);
    });

    it('suspende a entidade exatamente ao atingir o limite de criticals', function () {
        $service = app(EventService::class);
        $limit = config('app.critical_events_limit', 10);
        $entity = Entity::factory()->withCriticalCount($limit - 1)->create();

        $result = $service->register(makeEventRequest([
            'entity_id' => $entity->id,
            'external_id' => 'svc-suspender',
            'type' => 'critical',
            'payload' => [],
        ]));

        expect($result['created'])->toBeTrue();

        $fresh = $entity->fresh();
        expect($fresh->status)->toBe(EntityStatus::Suspended);
        expect($fresh->critical_events_count)->toBe($limit);
    });

    it('não suspende a entidade antes de atingir o limite', function () {
        $service = app(EventService::class);
        $limit = config('app.critical_events_limit', 10);
        $entity = Entity::factory()->withCriticalCount($limit - 2)->create();

        $service->register(makeEventRequest([
            'entity_id' => $entity->id,
            'external_id' => 'svc-pre-limit',
            'type' => 'critical',
            'payload' => [],
        ]));

        expect($entity->fresh()->status)->toBe(EntityStatus::Active);
    });

    it('lança EntitySuspendedException para entidade suspensa', function () {
        $service = app(EventService::class);
        $entity = Entity::factory()->suspended()->create();

        expect(fn () => $service->register(makeEventRequest([
            'entity_id' => $entity->id,
            'external_id' => 'svc-suspended-evt',
            'type' => 'info',
            'payload' => [],
        ])))->toThrow(EntitySuspendedException::class);
    });

    it('não cria nenhum evento quando entidade está suspensa', function () {
        $service = app(EventService::class);
        $entity = Entity::factory()->suspended()->create();

        try {
            $service->register(makeEventRequest([
                'entity_id' => $entity->id,
                'external_id' => 'svc-no-event',
                'type' => 'info',
                'payload' => [],
            ]));
        } catch (EntitySuspendedException) {
        }

        expect(Event::where('entity_id', $entity->id)->exists())->toBeFalse();
    });
});

describe('EventService::register — incremento atômico', function () {
    it('mantém critical_events_count consistente após múltiplos eventos únicos', function () {
        $service = app(EventService::class);
        $entity = Entity::factory()->create();
        $limit = config('app.critical_events_limit', 10);

        foreach (range(1, 5) as $i) {
            $service->register(makeEventRequest([
                'entity_id' => $entity->id,
                'external_id' => "atomic-{$i}",
                'type' => 'critical',
                'payload' => [],
            ]));
        }

        expect($entity->fresh()->critical_events_count)->toBe(5);
        expect($entity->fresh()->status)->toBe(EntityStatus::Active);
    });

    it('o evento retornado tem o type correto como enum', function () {
        $service = app(EventService::class);
        $entity = Entity::factory()->create();

        $result = $service->register(makeEventRequest([
            'entity_id' => $entity->id,
            'external_id' => 'svc-type-check',
            'type' => 'critical',
            'payload' => [],
        ]));

        expect($result['event']->type)->toBe(EventType::Critical);
    });
});
