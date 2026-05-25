<?php

use App\Models\Entity;
use App\Models\Event;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;

uses(RefreshDatabase::class);

describe('GET /api/entities — eficiência de queries', function () {
    it('não dispara N+1 ao listar entidades com stats', function () {
        Entity::factory()
            ->count(10)
            ->create()
            ->each(fn ($entity) => Event::factory()->forEntity($entity)->count(3)->create());

        DB::enableQueryLog();
        $response = $this->getJson('/api/entities?per_page=10');
        $queryCount = count(DB::getQueryLog());
        DB::disableQueryLog();

        $response->assertStatus(200);
        // Deve usar agregações (withCount/withMax) — nunca mais que 3 queries (count + select + paginação)
        expect($queryCount)->toBeLessThanOrEqual(3);
    });

    it('retorna corretamente total_events e total_critical_events por entidade', function () {
        // total_critical_events reflete critical_events_count da entidade (atualizado atomicamente pelo service)
        // Criamos via factory já com o valor correto para não depender do service aqui
        $entity = Entity::factory()->withCriticalCount(3)->create();
        Event::factory()->forEntity($entity)->count(4)->create();
        Event::factory()->forEntity($entity)->critical()->count(3)->create();

        $response = $this->getJson('/api/entities');
        $item = collect($response->json('data'))->firstWhere('id', $entity->id);

        expect($item['total_events'])->toBe(7);
        expect($item['total_critical_events'])->toBe(3);
    });
});

describe('GET /api/entities — paginação', function () {
    it('respeita per_page e retorna o total correto', function () {
        Entity::factory()->count(25)->create();

        $response = $this->getJson('/api/entities?per_page=10');
        $response->assertStatus(200);

        expect($response->json('data'))->toHaveCount(10);
        expect($response->json('meta.total'))->toBe(25);
        expect($response->json('meta.per_page'))->toBe(10);
        expect($response->json('meta.last_page'))->toBe(3);
    });

    it('navega corretamente entre páginas', function () {
        Entity::factory()->count(15)->create();

        $page1 = $this->getJson('/api/entities?per_page=10&page=1');
        $page2 = $this->getJson('/api/entities?per_page=10&page=2');

        $ids1 = collect($page1->json('data'))->pluck('id');
        $ids2 = collect($page2->json('data'))->pluck('id');

        expect($ids1)->toHaveCount(10);
        expect($ids2)->toHaveCount(5);
        expect($ids1->intersect($ids2))->toBeEmpty();
    });

    it('retorna page 1 vazia quando não há entidades', function () {
        $response = $this->getJson('/api/entities?per_page=10');
        $response->assertStatus(200)
            ->assertJsonPath('data', [])
            ->assertJsonPath('meta.total', 0)
            ->assertJsonPath('meta.last_page', 1);
    });
});

describe('GET /api/entities/ranking — filtro de 7 dias', function () {
    it('inclui apenas eventos críticos dos últimos 7 dias no ranking', function () {
        $entity = Entity::factory()->create(['name' => 'Recente']);

        // 3 criticals dentro do período
        Event::factory()->forEntity($entity)->critical()->count(3)->create([
            'created_at' => now()->subDays(3),
        ]);
        // 5 criticals fora do período — não devem contar no ranking
        Event::factory()->forEntity($entity)->critical()->count(5)->create([
            'created_at' => now()->subDays(10),
        ]);

        $response = $this->getJson('/api/entities/ranking');
        $item = collect($response->json('data'))->firstWhere('id', $entity->id);

        expect($item)->not->toBeNull();
        expect($item['critical_events_in_period'])->toBe(3);
    });

    it('exclui do ranking entidades sem críticos nos últimos 7 dias', function () {
        $old = Entity::factory()->create(['name' => 'Antiga']);
        Event::factory()->forEntity($old)->critical()->count(5)->create([
            'created_at' => now()->subDays(8),
        ]);

        $response = $this->getJson('/api/entities/ranking');
        $ids = collect($response->json('data'))->pluck('id');

        expect($ids)->not->toContain($old->id);
    });

    it('ordena ranking por critical_events_in_period decrescente', function () {
        $low = Entity::factory()->create(['name' => 'Baixo']);
        $high = Entity::factory()->create(['name' => 'Alto']);

        Event::factory()->forEntity($low)->critical()->count(2)->create([
            'created_at' => now()->subDay(),
        ]);
        Event::factory()->forEntity($high)->critical()->count(5)->create([
            'created_at' => now()->subDay(),
        ]);

        $response = $this->getJson('/api/entities/ranking');
        $data = $response->json('data');

        expect($data[0]['id'])->toBe($high->id);
        expect($data[1]['id'])->toBe($low->id);
    });

    it('não dispara N+1 ao montar o ranking', function () {
        $entities = Entity::factory()->count(5)->create();
        $entities->each(fn ($entity) => Event::factory()->forEntity($entity)->critical()->count(2)->create([
            'created_at' => now()->subDay(),
        ]));

        DB::enableQueryLog();
        $response = $this->getJson('/api/entities/ranking');
        $queryCount = count(DB::getQueryLog());
        DB::disableQueryLog();

        $response->assertStatus(200);
        // Ranking usa JOIN + GROUP BY — deve ser resolvido em ≤ 3 queries
        expect($queryCount)->toBeLessThanOrEqual(3);
    });

    it('suporta paginação no ranking', function () {
        $entities = Entity::factory()->count(12)->create();
        $entities->each(fn ($entity) => Event::factory()->forEntity($entity)->critical()->count(1)->create([
            'created_at' => now()->subDay(),
        ]));

        $response = $this->getJson('/api/entities/ranking?per_page=5');
        $response->assertStatus(200);

        expect($response->json('data'))->toHaveCount(5);
        expect($response->json('meta.total'))->toBe(12);
    });
});
