<?php

namespace App\Services;

use App\Models\Event;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class SseService
{
    public function listen(Request $request): void
    {
        set_time_limit(0);

        $redis = $this->connectRedis();
        $redis->setOption(\Redis::OPT_READ_TIMEOUT, 25);

        try {
            $this->replayMissedEvents($request);

            echo ": connected\n\n";
            flush();

            $failures = 0;

            while (! connection_aborted()) {
                try {
                    $redis->subscribe(['sentinel-events'], function ($redis, $channel, $message) use (&$failures) {
                        $failures = 0;
                        echo $message;

                        if (ob_get_level() > 0) {
                            ob_flush();
                        }
                        flush();

                        if (connection_aborted()) {
                            throw new \RuntimeException('client_disconnected');
                        }
                    });
                } catch (\RuntimeException) {
                    break;
                } catch (\RedisException) {
                    echo "event: heartbeat\ndata: {}\n\n";
                    flush();

                    try {
                        $redis->disconnect();
                    } catch (\Throwable) {
                    }

                    try {
                        $redis = $this->connectRedis();
                        $redis->setOption(\Redis::OPT_READ_TIMEOUT, 25);
                        $failures = 0;
                    } catch (\RedisException $e) {
                        $failures++;
                        Log::warning('sse_redis_reconnect_failed', ['attempt' => $failures, 'error' => $e->getMessage()]);

                        if ($failures >= 5) {
                            break;
                        }

                        sleep(min(2 ** $failures, 30));
                    }
                }
            }
        } finally {
            try {
                $redis->disconnect();
            } catch (\Throwable) {
            }
        }
    }

    private function replayMissedEvents(Request $request): void
    {
        $lastEventId = $request->header('Last-Event-ID');

        if (! $lastEventId || ! str_contains($lastEventId, '|')) {
            return;
        }

        [$ts, $lastId] = explode('|', $lastEventId, 2);

        if (! preg_match('/^\d{4}-\d{2}-\d{2}T[\d:.+Z-]+$/', $ts)) {
            return;
        }

        if (! Str::isUuid($lastId)) {
            return;
        }

        Event::with('entity')
            ->where(function ($q) use ($ts, $lastId) {
                $q->where('created_at', '>', $ts)
                    ->orWhere(function ($q2) use ($ts, $lastId) {
                        $q2->where('created_at', '=', $ts)
                            ->where('id', '>', $lastId);
                    });
            })
            ->orderBy('created_at')
            ->orderBy('id')
            ->each(function (Event $event) {
                $sseId = $event->created_at->toISOString().'|'.$event->id;
                $data = [
                    'id' => $event->id,
                    'entity_id' => $event->entity_id,
                    'entity_name' => $event->entity->name,
                    'external_id' => $event->external_id,
                    'type' => $event->type->value,
                    'payload' => $event->payload,
                    'created_at' => $event->created_at->toISOString(),
                ];
                echo "id: {$sseId}\ndata: ".json_encode($data)."\n\n";
                flush();
            });
    }

    private function connectRedis(): \Redis
    {
        $host = config('database.redis.default.host', '127.0.0.1');
        $port = (int) config('database.redis.default.port', 6379);
        $password = config('database.redis.default.password');
        $prefix = config('database.redis.options.prefix', '');

        $redis = new \Redis;
        $redis->connect($host, $port);

        if (! empty($password)) {
            $redis->auth($password);
        }

        if (! empty($prefix)) {
            $redis->setOption(\Redis::OPT_PREFIX, $prefix);
        }

        return $redis;
    }
}
