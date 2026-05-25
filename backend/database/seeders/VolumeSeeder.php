<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class VolumeSeeder extends Seeder
{
    private const ENTITY_COUNT = 1_000;

    private const EVENT_COUNT = 1_000_000;

    private const CHUNK_SIZE = 2_000;

    /**
     * Distribui entidades em dois grupos:
     *   - 200 "frias": taxa crítica de 0.5% → ficam ativas (para demo)
     *   - 800 "quentes": taxa crítica de 5%  → maioria suspensa (demonstra limite)
     */
    public function run(): void
    {
        DB::disableQueryLog();

        $this->command->info('Truncando tabelas…');
        DB::table('events')->truncate();
        DB::table('entities')->truncate();

        $this->command->info('Inserindo '.number_format(self::ENTITY_COUNT).' entidades…');
        $entityIds = $this->insertEntities();

        $activeIds = array_slice($entityIds, 0, 200);
        $bulkIds = array_slice($entityIds, 200);

        $this->command->info('Inserindo '.number_format(self::EVENT_COUNT).' eventos…');
        $criticalCounts = [];

        $this->command->getOutput()->writeln('  → 200k eventos em entidades ativas (taxa crítica 0.5%)');
        $this->insertEvents($activeIds, 200_000, 0.005, $criticalCounts);

        $this->command->getOutput()->writeln('  → 800k eventos em entidades de carga (taxa crítica 5%)');
        $this->insertEvents($bulkIds, 800_000, 0.05, $criticalCounts);

        $this->command->info('Sincronizando contadores e status…');
        $this->syncEntityStats();

        $this->command->info('✓ Volume seeding concluído.');
    }

    private function insertEntities(): array
    {
        $prefixes = ['Planeta', 'Base', 'Nave', 'Estação', 'Posto', 'Setor'];
        $now = now()->toDateTimeString();
        $batch = [];
        $ids = [];

        for ($i = 0; $i < self::ENTITY_COUNT; $i++) {
            $id = $this->uuid();
            $ids[] = $id;
            $batch[] = [
                'id' => $id,
                'name' => $prefixes[$i % count($prefixes)].' '.str_pad($i + 1, 4, '0', STR_PAD_LEFT),
                'status' => 'active',
                'critical_events_count' => 0,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        DB::table('entities')->insert($batch);

        return $ids;
    }

    /**
     * @param  array<string, int>  $criticalCounts  Contador de críticos por entity_id (passado por referência entre chamadas)
     */
    private function insertEvents(array $entityIds, int $total, float $criticalRate, array &$criticalCounts): void
    {
        $entityCount = count($entityIds);
        $warningRate = $criticalRate + 0.25;
        $limit = (int) config('sentinel.critical_events_limit', 10);
        $inserted = 0;

        $bar = $this->command->getOutput()->createProgressBar($total);
        $bar->setFormat(' %current%/%max% [%bar%] %percent:3s%% %elapsed:6s%');
        $bar->start();

        while ($inserted < $total) {
            $batchSize = min(self::CHUNK_SIZE, $total - $inserted);
            $batch = [];
            $baseTime = now()->getTimestamp();

            for ($i = 0; $i < $batchSize; $i++) {
                $rand = mt_rand() / mt_getrandmax();
                $entityId = $entityIds[mt_rand(0, $entityCount - 1)];

                $type = match (true) {
                    $rand < $criticalRate => 'critical',
                    $rand < $warningRate => 'warning',
                    default => 'info',
                };

                if ($type === 'critical') {
                    if (($criticalCounts[$entityId] ?? 0) >= $limit) {
                        $type = 'warning';
                    } else {
                        $criticalCounts[$entityId] = ($criticalCounts[$entityId] ?? 0) + 1;
                    }
                }

                $createdAt = date('Y-m-d H:i:s', $baseTime - mt_rand(0, 7 * 86_400));

                $batch[] = [
                    'id' => $this->uuid(),
                    'entity_id' => $entityId,
                    'external_id' => $this->uuid(),
                    'type' => $type,
                    'payload' => '{"seeded":true}',
                    'created_at' => $createdAt,
                ];
            }

            DB::table('events')->insert($batch);
            $inserted += $batchSize;
            $bar->advance($batchSize);
        }

        $bar->finish();
        $this->command->getOutput()->writeln('');
    }

    private function syncEntityStats(): void
    {
        $limit = (int) config('sentinel.critical_events_limit', 10);

        DB::statement("
            UPDATE entities e
            SET
                critical_events_count = sub.cnt,
                status                = CASE WHEN sub.cnt >= {$limit} THEN 'suspended' ELSE 'active' END,
                updated_at            = NOW()
            FROM (
                SELECT entity_id, COUNT(*) AS cnt
                FROM events
                WHERE type = 'critical'
                GROUP BY entity_id
            ) sub
            WHERE e.id = sub.entity_id
        ");
    }

    /** UUID v4 nativo — evita overhead do Str::uuid() em 1M chamadas */
    private function uuid(): string
    {
        $data = random_bytes(16);
        $data[6] = chr(ord($data[6]) & 0x0F | 0x40);
        $data[8] = chr(ord($data[8]) & 0x3F | 0x80);

        return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
    }
}
