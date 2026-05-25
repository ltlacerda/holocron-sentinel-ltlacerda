<?php

namespace App\Services;

use App\Enums\EventType;
use App\Http\Requests\StoreEntityRequest;
use App\Models\Entity;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Pagination\Paginator;
use Illuminate\Support\Facades\Cache;

class EntityService
{
    private const int RANKING_CACHE_TTL = 60;

    public function createEntity(StoreEntityRequest $request): Entity
    {
        return Entity::create(['name' => $request->validated('name')]);
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function listWithStats(array $filters = [], int $perPage = 20, string $sortDir = 'desc'): LengthAwarePaginator
    {
        $dir = $sortDir === 'asc' ? 'asc' : 'desc';

        return Entity::query()
            ->select('entities.*')
            ->selectRaw('COUNT(e.id) as total_events, MAX(e.created_at) as events_max_created_at')
            ->leftJoin('events as e', 'entities.id', '=', 'e.entity_id')
            ->groupBy('entities.id')
            ->when(
                isset($filters['status']) && $filters['status'] !== null,
                fn ($q) => $q->where('status', $filters['status'])
            )
            ->when(
                isset($filters['search']) && $filters['search'] !== '',
                fn ($q) => $q->where('entities.name', 'ilike', '%'.$filters['search'].'%')
            )
            ->orderBy('events_max_created_at', $dir)
            ->paginate($perPage);
    }

    public function getRanking(int $days = 7, int $perPage = 20): LengthAwarePaginator
    {
        $page = Paginator::resolveCurrentPage();
        $key = "ranking:{$days}:{$perPage}:{$page}";

        return Cache::tags(['ranking'])
            ->remember($key, self::RANKING_CACHE_TTL, fn () => $this->queryRanking($days, $perPage));
    }

    private function queryRanking(int $days, int $perPage): LengthAwarePaginator
    {
        $since = now()->subDays($days);

        return Entity::query()
            ->select('entities.*')
            ->selectRaw(
                'COUNT(e2.id) as critical_events_in_period, MAX(e2.created_at) as last_event_at',
            )
            ->leftJoin('events as e2', function ($join) use ($since) {
                $join->on('entities.id', '=', 'e2.entity_id')
                    ->where('e2.type', '=', EventType::Critical->value)
                    ->where('e2.created_at', '>=', $since);
            })
            ->groupBy('entities.id')
            ->havingRaw('COUNT(e2.id) > 0')
            ->orderByDesc('critical_events_in_period')
            ->paginate($perPage);
    }
}
