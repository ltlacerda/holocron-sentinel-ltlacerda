<?php

use App\Http\Requests\StoreEventRequest;
use App\Models\Entity;
use App\Models\Event;
use App\Services\EntityService;
use App\Services\EventService;
use Illuminate\Foundation\Testing\DatabaseTruncation;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

uses(DatabaseTruncation::class);

function makeRankingCacheEventRequest(array $data): StoreEventRequest
{
    $request = Mockery::mock(StoreEventRequest::class);
    $request->shouldReceive('validated')->andReturnUsing(
        fn (?string $key = null) => $key ? ($data[$key] ?? null) : $data
    );

    return $request;
}

describe('EntityService::getRanking — cache', function () {
    beforeEach(function () {
        config(['cache.default' => 'redis']);
        Cache::tags(['ranking'])->flush();
        $this->entity = Entity::factory()->create();
        Event::factory()->forEntity($this->entity)->critical()->count(3)->create(['created_at' => now()->subDay()]);
    });

    it('popula o cache na primeira chamada', function () {
        app(EntityService::class)->getRanking();

        expect(Cache::tags(['ranking'])->has('ranking:7:20:1'))->toBeTrue();
    });

    it('retorna resultado cacheado sem nova query ao banco', function () {
        $service = app(EntityService::class);
        $service->getRanking();

        DB::enableQueryLog();
        $service->getRanking();
        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        expect($queries)->toBeEmpty();
    });

    it('gera chaves distintas para diferentes per_page', function () {
        $service = app(EntityService::class);
        $service->getRanking(days: 7, perPage: 20);
        $service->getRanking(days: 7, perPage: 10);

        expect(Cache::tags(['ranking'])->has('ranking:7:20:1'))->toBeTrue();
        expect(Cache::tags(['ranking'])->has('ranking:7:10:1'))->toBeTrue();
    });
});

describe('EventService::register — invalidação de cache', function () {
    beforeEach(function () {
        config(['cache.default' => 'redis']);
        Cache::tags(['ranking'])->flush();
        $this->entity = Entity::factory()->create();
    });

    it('evento crítico invalida o cache de ranking', function () {
        Cache::tags(['ranking'])->put('ranking:7:20:1', 'cached-data', 60);

        app(EventService::class)->register(makeRankingCacheEventRequest([
            'entity_id'   => $this->entity->id,
            'external_id' => 'cache-crit-001',
            'type'        => 'critical',
            'payload'     => [],
        ]));

        expect(Cache::tags(['ranking'])->has('ranking:7:20:1'))->toBeFalse();
    });

    it('evento não-crítico não invalida o cache de ranking', function () {
        Cache::tags(['ranking'])->put('ranking:7:20:1', 'cached-data', 60);

        app(EventService::class)->register(makeRankingCacheEventRequest([
            'entity_id'   => $this->entity->id,
            'external_id' => 'cache-info-001',
            'type'        => 'info',
            'payload'     => [],
        ]));

        expect(Cache::tags(['ranking'])->has('ranking:7:20:1'))->toBeTrue();
    });

    it('evento idempotente não invalida o cache de ranking', function () {
        $service = app(EventService::class);

        $service->register(makeRankingCacheEventRequest([
            'entity_id'   => $this->entity->id,
            'external_id' => 'cache-idem-001',
            'type'        => 'critical',
            'payload'     => [],
        ]));

        // Re-popula o cache depois da primeira invalidação
        Cache::tags(['ranking'])->put('ranking:7:20:1', 'cached-data', 60);

        // Segunda chamada com mesmo external_id (idempotente)
        $service->register(makeRankingCacheEventRequest([
            'entity_id'   => $this->entity->id,
            'external_id' => 'cache-idem-001',
            'type'        => 'critical',
            'payload'     => [],
        ]));

        expect(Cache::tags(['ranking'])->has('ranking:7:20:1'))->toBeTrue();
    });
});
