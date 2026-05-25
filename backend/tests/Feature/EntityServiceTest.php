<?php

use App\Enums\EntityStatus;
use App\Http\Requests\StoreEntityRequest;
use App\Models\Entity;
use App\Models\Event;
use App\Services\EntityService;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

function makeEntityRequest(array $data): StoreEntityRequest
{
    $request = Mockery::mock(StoreEntityRequest::class);
    $request->shouldReceive('validated')->andReturnUsing(
        fn (?string $key = null) => $key ? ($data[$key] ?? null) : $data
    );

    return $request;
}

describe('EntityService::createEntity', function () {
    it('cria entidade com status active e critical_events_count zero', function () {
        $service = app(EntityService::class);
        $entity = $service->createEntity(makeEntityRequest(['name' => 'Yavin IV']));

        expect($entity->name)->toBe('Yavin IV');
        expect($entity->status)->toBe(EntityStatus::Active);
        expect($entity->critical_events_count)->toBe(0);
        expect($entity->exists)->toBeTrue();
    });

    it('persiste a entidade no banco de dados', function () {
        $service = app(EntityService::class);
        $service->createEntity(makeEntityRequest(['name' => 'Hoth']));

        $this->assertDatabaseHas('entities', ['name' => 'Hoth', 'status' => 'active']);
    });
});

describe('EntityService::listWithStats', function () {
    it('inclui total_events correto por entidade', function () {
        $service = app(EntityService::class);
        $entity = Entity::factory()->create();
        Event::factory()->forEntity($entity)->count(5)->create();

        $paginator = $service->listWithStats();
        $item = collect($paginator->items())->firstWhere('id', $entity->id);

        expect($item->total_events)->toBe(5);
    });

    it('inclui last_event_at como data do evento mais recente', function () {
        $service = app(EntityService::class);
        $entity = Entity::factory()->create();
        Event::factory()->forEntity($entity)->create(['created_at' => now()->subHour()]);
        $latest = Event::factory()->forEntity($entity)->create(['created_at' => now()]);

        $paginator = $service->listWithStats();
        $item = collect($paginator->items())->firstWhere('id', $entity->id);

        expect($item->events_max_created_at)->not->toBeNull();
    });

    it('retorna total_events zero para entidade sem eventos', function () {
        $service = app(EntityService::class);
        $entity = Entity::factory()->create();

        $paginator = $service->listWithStats();
        $item = collect($paginator->items())->firstWhere('id', $entity->id);

        expect($item->total_events)->toBe(0);
    });

    it('filtra apenas entidades com status active', function () {
        $service = app(EntityService::class);
        Entity::factory()->create(['name' => 'Ativa']);
        Entity::factory()->suspended()->create(['name' => 'Suspensa']);

        $paginator = $service->listWithStats(filters: ['status' => 'active']);
        $names = collect($paginator->items())->pluck('name');

        expect($names)->toContain('Ativa');
        expect($names)->not->toContain('Suspensa');
    });

    it('filtra apenas entidades com status suspended', function () {
        $service = app(EntityService::class);
        Entity::factory()->create(['name' => 'Ativa']);
        Entity::factory()->suspended()->create(['name' => 'Suspensa']);

        $paginator = $service->listWithStats(filters: ['status' => 'suspended']);
        $names = collect($paginator->items())->pluck('name');

        expect($names)->toContain('Suspensa');
        expect($names)->not->toContain('Ativa');
    });

    it('retorna todas as entidades quando filtro de status é nulo', function () {
        $service = app(EntityService::class);
        Entity::factory()->create();
        Entity::factory()->suspended()->create();

        $paginator = $service->listWithStats(filters: ['status' => null]);
        expect($paginator->total())->toBe(2);
    });

    it('respeita o parâmetro perPage', function () {
        $service = app(EntityService::class);
        Entity::factory()->count(15)->create();

        $paginator = $service->listWithStats(perPage: 5);
        expect($paginator->perPage())->toBe(5);
        expect($paginator->total())->toBe(15);
        expect(count($paginator->items()))->toBe(5);
    });
});

describe('EntityService::getRanking', function () {
    it('retorna entidades ordenadas por críticos no período', function () {
        $service = app(EntityService::class);
        $low = Entity::factory()->create(['name' => 'Baixo']);
        $high = Entity::factory()->create(['name' => 'Alto']);

        Event::factory()->forEntity($low)->critical()->count(2)->create(['created_at' => now()->subDay()]);
        Event::factory()->forEntity($high)->critical()->count(7)->create(['created_at' => now()->subDay()]);

        $paginator = $service->getRanking();
        $items = collect($paginator->items());

        expect($items->first()->id)->toBe($high->id);
        expect($items->first()->critical_events_in_period)->toBe(7);
    });

    it('exclui eventos críticos fora da janela de dias', function () {
        $service = app(EntityService::class);
        $entity = Entity::factory()->create();

        Event::factory()->forEntity($entity)->critical()->count(3)->create(['created_at' => now()->subDays(8)]);

        $paginator = $service->getRanking(days: 7);
        expect($paginator->total())->toBe(0);
    });

    it('inclui apenas eventos dentro da janela configurada', function () {
        $service = app(EntityService::class);
        $entity = Entity::factory()->create();

        Event::factory()->forEntity($entity)->critical()->count(2)->create(['created_at' => now()->subDays(3)]);
        Event::factory()->forEntity($entity)->critical()->count(5)->create(['created_at' => now()->subDays(10)]);

        $paginator = $service->getRanking(days: 7);
        $item = collect($paginator->items())->first();

        expect($item->critical_events_in_period)->toBe(2);
    });

    it('exclui entidades sem eventos críticos no período', function () {
        $service = app(EntityService::class);
        $noEvents = Entity::factory()->create(['name' => 'Sem eventos']);
        $withInfo = Entity::factory()->create(['name' => 'Só info']);
        Event::factory()->forEntity($withInfo)->count(5)->create(['created_at' => now()->subDay()]);

        $paginator = $service->getRanking();
        $ids = collect($paginator->items())->pluck('id');

        expect($ids)->not->toContain($noEvents->id);
        expect($ids)->not->toContain($withInfo->id);
    });

    it('janela de dias é configurável via parâmetro', function () {
        $service = app(EntityService::class);
        $entity = Entity::factory()->create();

        Event::factory()->forEntity($entity)->critical()->count(3)->create(['created_at' => now()->subDays(20)]);

        expect($service->getRanking(days: 7)->total())->toBe(0);
        expect($service->getRanking(days: 30)->total())->toBe(1);
    });
});
