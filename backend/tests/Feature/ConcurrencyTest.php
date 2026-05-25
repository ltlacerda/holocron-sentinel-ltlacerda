<?php

use App\Enums\EntityStatus;
use App\Models\Entity;
use App\Models\Event;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;

uses(RefreshDatabase::class);

describe('Idempotência sob múltiplas chamadas', function () {
    it('garante exatamente 1 registro no banco para N chamadas com mesmo external_id', function () {
        $entity = Entity::factory()->create();
        $payload = [
            'entity_id' => $entity->id,
            'external_id' => 'evt-stress-001',
            'type' => 'info',
            'payload' => ['source' => 'stress'],
        ];

        $responses = collect(range(1, 10))->map(
            fn () => $this->postJson('/api/events', $payload)
        );

        expect(Event::where('external_id', 'evt-stress-001')->count())->toBe(1);

        $statuses = $responses->map(fn ($r) => $r->status());
        expect($statuses->filter(fn ($s) => $s === 201)->count())->toBe(1);
        expect($statuses->filter(fn ($s) => $s === 200)->count())->toBe(9);
    });

    it('não duplica critical_events_count com repeated critical events', function () {
        $entity = Entity::factory()->create();
        $payload = [
            'entity_id' => $entity->id,
            'external_id' => 'evt-crit-stress-001',
            'type' => 'critical',
            'payload' => [],
        ];

        collect(range(1, 5))->each(fn () => $this->postJson('/api/events', $payload));

        expect($entity->fresh()->critical_events_count)->toBe(1);
    });

    it('mantém critical_events_count correto com mix de eventos únicos e duplicatas', function () {
        $entity = Entity::factory()->create();

        // 3 critical únicos
        foreach (['ext-c1', 'ext-c2', 'ext-c3'] as $extId) {
            $this->postJson('/api/events', [
                'entity_id' => $entity->id,
                'external_id' => $extId,
                'type' => 'critical',
                'payload' => [],
            ])->assertStatus(201);
        }

        // reenvio de ext-c1 (duplicata) — não deve incrementar
        $this->postJson('/api/events', [
            'entity_id' => $entity->id,
            'external_id' => 'ext-c1',
            'type' => 'critical',
            'payload' => [],
        ])->assertStatus(200);

        expect($entity->fresh()->critical_events_count)->toBe(3);
    });
});

describe('Consistência sob concorrência simulada', function () {
    it('suspension ocorre exatamente ao atingir o limite, nem antes nem depois', function () {
        $limit = config('app.critical_events_limit', 10);
        $entity = Entity::factory()->create();

        // Envia (limit - 1) critical eventos únicos
        foreach (range(1, $limit - 1) as $i) {
            $this->postJson('/api/events', [
                'entity_id' => $entity->id,
                'external_id' => "evt-boundary-{$i}",
                'type' => 'critical',
                'payload' => [],
            ])->assertStatus(201);
        }

        expect($entity->fresh()->status)->toBe(EntityStatus::Active);

        // Envia o evento que completa o limite — deve suspender
        $this->postJson('/api/events', [
            'entity_id' => $entity->id,
            'external_id' => "evt-boundary-{$limit}",
            'type' => 'critical',
            'payload' => [],
        ])->assertStatus(201);

        $fresh = $entity->fresh();
        expect($fresh->status)->toBe(EntityStatus::Suspended);
        expect($fresh->critical_events_count)->toBe($limit);
    });

    it('bloqueia todos os eventos após suspensão, independente do tipo', function () {
        $entity = Entity::factory()->suspended()->create();

        foreach (['info', 'warning', 'critical'] as $type) {
            $this->postJson('/api/events', [
                'entity_id' => $entity->id,
                'external_id' => "evt-post-suspend-{$type}",
                'type' => $type,
                'payload' => [],
            ])->assertStatus(409);
        }

        expect(Event::where('entity_id', $entity->id)->count())->toBe(0);
    });

    it('reenvio de evento que causou suspension retorna 409 (suspensão tem prioridade sobre idempotência)', function () {
        $limit = config('app.critical_events_limit', 10);

        $entity = Entity::factory()->withCriticalCount($limit - 1)->create();

        // Primeiro envio: suspende a entidade
        $this->postJson('/api/events', [
            'entity_id' => $entity->id,
            'external_id' => 'evt-suspender',
            'type' => 'critical',
            'payload' => [],
        ])->assertStatus(201);

        expect($entity->fresh()->status)->toBe(EntityStatus::Suspended);
        $countAfterFirst = $entity->fresh()->critical_events_count;

        // Reenvio do mesmo external_id: entidade já suspensa → 409
        // A verificação de suspensão ocorre antes da checagem de idempotência
        $this->postJson('/api/events', [
            'entity_id' => $entity->id,
            'external_id' => 'evt-suspender',
            'type' => 'critical',
            'payload' => [],
        ])->assertStatus(409);

        // O contador NÃO foi incrementado novamente
        expect($entity->fresh()->critical_events_count)->toBe($countAfterFirst);
        expect($entity->fresh()->status)->toBe(EntityStatus::Suspended);
    });

    it('external_id é globalmente único — não pode ser reusado entre entidades', function () {
        $entityA = Entity::factory()->create(['name' => 'Tatooine']);
        $entityB = Entity::factory()->create(['name' => 'Alderaan']);

        $this->postJson('/api/events', [
            'entity_id' => $entityA->id,
            'external_id' => 'shared-ext-id',
            'type' => 'info',
            'payload' => [],
        ])->assertStatus(201);

        // Mesmo external_id para outra entidade — retorna idempotente (event já existe no banco)
        $response = $this->postJson('/api/events', [
            'entity_id' => $entityB->id,
            'external_id' => 'shared-ext-id',
            'type' => 'warning',
            'payload' => [],
        ]);

        // Deve retornar 200 (idempotente) pois o external_id já existe
        $response->assertStatus(200)->assertJsonPath('created', false);

        expect(Event::where('external_id', 'shared-ext-id')->count())->toBe(1);
    });
});

describe('Integridade transacional', function () {
    it('usa SELECT FOR UPDATE para serializar acesso à entidade', function () {
        DB::enableQueryLog();

        $entity = Entity::factory()->create();
        $this->postJson('/api/events', [
            'entity_id' => $entity->id,
            'external_id' => 'evt-lock-check',
            'type' => 'critical',
            'payload' => [],
        ])->assertStatus(201);

        $queries = collect(DB::getQueryLog())->pluck('query');
        $hasLock = $queries->contains(fn ($q) => str_contains(strtolower($q), 'for update'));

        DB::disableQueryLog();

        expect($hasLock)->toBeTrue();
    });

    it('rollback não cria evento parcial quando entity_id não existe', function () {
        $this->postJson('/api/events', [
            'entity_id' => '00000000-0000-0000-0000-000000000000',
            'external_id' => 'evt-rollback',
            'type' => 'info',
            'payload' => [],
        ])->assertStatus(422);

        expect(Event::where('external_id', 'evt-rollback')->exists())->toBeFalse();
    });
});
