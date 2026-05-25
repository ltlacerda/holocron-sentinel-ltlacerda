<?php

namespace App\Services;

use App\Enums\EntityStatus;
use App\Enums\EventType;
use App\Events\EntitySuspended;
use App\Events\EventRegistered;
use App\Exceptions\EntitySuspendedException;
use App\Http\Requests\StoreEventRequest;
use App\Models\Entity;
use App\Models\Event;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class EventService
{
    public function register(StoreEventRequest $request): array
    {
        $data = $request->validated();
        $t0 = hrtime(true);
        $traceId = $data['external_id'];
        $ms = fn () => round((hrtime(true) - $t0) / 1e6, 2);

        return DB::transaction(function () use ($data, $ms, $traceId) {
            // SELECT FOR UPDATE serializa requests concorrentes para a mesma entidade.
            // Sem esse lock, dois requests simultâneos poderiam ler critical_events_count = 9,
            // ambos incrementarem para 10 e nenhum (ou ambos) acionar a suspensão.
            $entity = Entity::lockForUpdate()->findOrFail($data['entity_id']);
            Log::debug('sse_timing', ['trace' => $traceId, 'phase' => 'lock_acquired', 'ms' => $ms()]);

            if ($entity->status === EntityStatus::Suspended) {
                throw new EntitySuspendedException;
            }

            // insertOrIgnore gera INSERT ... ON CONFLICT (external_id) DO NOTHING.
            // Retorna 0 quando o external_id já existe, sem lançar exceção — ao contrário
            // de uma abordagem SELECT→INSERT, que exigiria tratar UniqueConstraintViolationException
            // e ainda seria vulnerável a race conditions sem serialização total.
            $inserted = DB::table('events')->insertOrIgnore([
                'id' => (string) Str::uuid(),
                'entity_id' => $data['entity_id'],
                'external_id' => $data['external_id'],
                'type' => $data['type'],
                'payload' => json_encode($data['payload']),
                'created_at' => now(),
            ]);
            Log::debug('sse_timing', ['trace' => $traceId, 'phase' => 'insert_done', 'ms' => $ms()]);

            if ($inserted === 0) {
                Log::info('event_idempotent', ['external_id' => $data['external_id']]);
                $existing = Event::where('external_id', $data['external_id'])->firstOrFail();

                return ['event' => $existing, 'created' => false];
            }

            $event = Event::where('external_id', $data['external_id'])->firstOrFail();
            $entityName = $entity->name;
            Log::debug('sse_timing', ['trace' => $traceId, 'phase' => 'event_loaded', 'ms' => $ms()]);

            // afterCommit garante que o Redis nunca publica um evento que o banco ainda
            // não confirmou. Registrado primeiro para executar antes do flush de cache,
            // que pode ser lento e atrasaria a entrega SSE ao cliente.
            DB::afterCommit(function () use ($event, $entityName, $ms, $traceId) {
                Log::debug('sse_timing', ['trace' => $traceId, 'phase' => 'after_commit', 'ms' => $ms()]);
                try {
                    event(new EventRegistered($event, $entityName));
                    Log::debug('sse_timing', ['trace' => $traceId, 'phase' => 'sse_published', 'ms' => $ms()]);
                } catch (\Throwable $e) {
                    Log::error('redis_publish_failed', [
                        'event_id' => $event->id,
                        'external_id' => $event->external_id,
                        'error' => $e->getMessage(),
                    ]);
                }
            });

            if ($event->type === EventType::Critical) {
                // increment() emite UPDATE ... SET critical_events_count = critical_events_count + 1,
                // que é atômico no banco. O refresh() relê a linha para ter o valor pós-incremento,
                // necessário para a verificação de limite logo abaixo.
                $entity->increment('critical_events_count');
                $entity->refresh();
                Log::debug('sse_timing', ['trace' => $traceId, 'phase' => 'critical_handled', 'ms' => $ms()]);

                DB::afterCommit(function () {
                    try {
                        Cache::tags(['ranking'])->flush();
                    } catch (\Throwable $e) {
                        Log::warning('ranking_cache_flush_failed', ['error' => $e->getMessage()]);
                    }
                });

                if ($entity->critical_events_count >= config('app.critical_events_limit', 10)) {
                    $entity->update(['status' => EntityStatus::Suspended]);

                    // afterCommit garante que o evento de domínio só dispara após o commit.
                    // O try/catch isola falhas de listeners (ex: fila indisponível) para que
                    // não façam rollback de uma transação já bem-sucedida.
                    DB::afterCommit(function () use ($entity) {
                        try {
                            event(new EntitySuspended($entity));
                        } catch (\Throwable $e) {
                            Log::error('entity_suspended_event_failed', [
                                'entity_id' => $entity->id,
                                'error' => $e->getMessage(),
                            ]);
                        }
                    });
                }
            }

            return ['event' => $event, 'created' => true];
        });
    }
}
