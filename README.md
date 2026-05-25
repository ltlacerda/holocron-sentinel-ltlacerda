# Holocron Sentinel

Sistema de monitoramento de entidades estratégicas da Aliança Rebelde.

**Stack:** Laravel 13 · Next.js 16 · PostgreSQL 16 · Redis 7

---

## Como rodar

### Com Docker (recomendado)

```bash
cp backend/.env.example backend/.env
docker compose up --build
```

- API disponível em `http://localhost:8000`
- Frontend disponível em `http://localhost:3000`

Na primeira execução o backend roda `php artisan migrate` automaticamente.

### Sem Docker

**Backend:**

```bash
cd backend
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan serve
```

**Frontend:**

```bash
cd frontend
cp .env.example .env    # ajustar API_BASE_URL=http://localhost:8000
npm install
npm run dev
```

**Pré-requisitos:** PHP 8.4 (`pdo_pgsql`, `redis`), Composer, Node 22, PostgreSQL 16, Redis 7.

### Rodando os testes

**Backend:**

```bash
cd backend && php artisan test --compact
```

**Frontend:**

```bash
cd frontend && npm test              # todos os testes (modo watch)
cd frontend && npm test -- --run    # execução única (CI)
cd frontend && npm run test:coverage # com relatório de cobertura
```

---

## Estrutura do Monorepo

```
holocron-sentinel/
├── backend/          # Laravel 13 — API REST
├── frontend/         # Next.js 16 — Interface do operador
├── contracts/        # Tipos TypeScript compartilhados (fonte única da verdade)
│   ├── entities.ts
│   ├── events.ts
│   ├── ranking.ts
│   └── api.ts
└── docker-compose.yml
```

---

## Schema do Banco

### `entities`

| Coluna                     | Tipo           | Nota                    |
| -------------------------- | -------------- | ----------------------- |
| `id`                       | UUID PK        | `gen_random_uuid()`     |
| `name`                     | VARCHAR UNIQUE |                         |
| `status`                   | VARCHAR        | `active` ou `suspended` |
| `critical_events_count`    | INTEGER        | Contador denormalizado  |
| `created_at`, `updated_at` | TIMESTAMPTZ    |                         |

### `events`

| Coluna        | Tipo           | Nota                                     |
| ------------- | -------------- | ---------------------------------------- |
| `id`          | UUID PK        |                                          |
| `entity_id`   | UUID FK        | RESTRICT on delete                       |
| `external_id` | VARCHAR UNIQUE | Garante idempotência no banco            |
| `type`        | VARCHAR        | `info`, `warning`, `critical`            |
| `payload`     | JSONB          |                                          |
| `created_at`  | TIMESTAMPTZ    | Sem `updated_at` — eventos são imutáveis |

---

## Decisões Técnicas

### Concorrência e Idempotência

O endpoint `POST /api/events` é o ponto mais crítico do sistema. Ele precisa garantir que o mesmo `external_id` não produza dois registros, mesmo sob carga paralela.

**Estratégia adotada:**

```
1. INSERT ... ON CONFLICT DO NOTHING  (UNIQUE em external_id)
2. SELECT FOR UPDATE na entidade      (serializa escritas por entity_id)
3. Incremento e suspensão atômicos    (dentro da mesma transação)
4. DB::afterCommit() para Redis       (publica só após persistência)
```

**Por que `INSERT OR IGNORE` em vez de `SELECT → INSERT`?**

No PostgreSQL, qualquer `ERROR` aborta a transação inteira. Uma abordagem "checar antes de inserir" exigiria ou serialização total (lento) ou tratar exceção de UNIQUE violation — que é exatamente o que `ON CONFLICT DO NOTHING` faz de forma silenciosa e eficiente. O `insertOrIgnore()` do Laravel usa essa instrução nativamente.

**Por que `SELECT FOR UPDATE`?**

Dois requests simultâneos para a mesma entidade podem ler `critical_events_count = 9`, ambos incrementarem para `10`, e apenas um acionar a suspensão. O `SELECT FOR UPDATE` serializa esses requests: o segundo espera o primeiro commitar antes de ler o valor atualizado. Isso garante que o limite é atingido exatamente uma vez.

**Transação atômica:**

O incremento de `critical_events_count` e a eventual mudança de `status` para `suspended` ocorrem dentro da mesma transação com `SELECT FOR UPDATE`. Não existe estado intermediário visível para outros readers.

### SSE vs WebSocket

SSE foi escolhido porque a comunicação é estritamente unidirecional (servidor → cliente). O protocolo é mais simples, funciona sobre HTTP/1.1, e o `EventSource` do browser reconecta automaticamente enviando `Last-Event-ID`.

**Arquitetura do streaming:**

```
POST /api/events
  └── EventService::store()
        └── DB::afterCommit()
              └── Redis::publish('events', $payload)   ← só após commit

GET /api/events/stream
  └── Redis::subscribe('events')
        └── echo "data: {json}\n\n"    ← para cada cliente conectado
```

O `DB::afterCommit()` é importante: garante que o Redis nunca publica um evento que ainda não foi confirmado no banco. Sem isso, um cliente SSE poderia receber um evento que falhou na transação.

**Cursor composto:** O `Last-Event-ID` usa o formato `"{created_at}|{uuid}"` para desempate estável quando dois eventos têm o mesmo timestamp de microsegundo.

**Heartbeat:** A cada 30 segundos o backend envia `event: heartbeat` para manter a conexão aberta através de proxies e load balancers que fecham conexões ociosas.

### Cache do Ranking

O endpoint `GET /api/entities/ranking` executa uma query pesada (JOIN + GROUP BY + COUNT sobre 7 dias de eventos) a cada request. Para evitar computação repetida sob carga, o resultado é cacheado no Redis.

**Estratégia:** `Cache::tags(['ranking'])->remember(key, 60, fn)` em `EntityService::getRanking()`

**Chave de cache:** `ranking:{days}:{perPage}:{page}` — inclui todos os parâmetros que afetam o resultado da query, garantindo que combinações distintas de `page` e `per_page` tenham entradas independentes no cache.

**TTL:** 60 segundos. Cache stale por até 60s é degradação aceitável (não falha de negócio).

**Tags Redis:** A tag `ranking` permite invalidar todas as combinações de `per_page`/`page` com uma única chamada `Cache::tags(['ranking'])->flush()`.

**Invalidação:** Ocorre em `EventService::register()` quando um evento crítico é inserido com sucesso — via `DB::afterCommit()` separado, garantindo que o Redis nunca é invalidado antes do commit ser confirmado:

```php
DB::afterCommit(function () {
    try {
        Cache::tags(['ranking'])->flush();
    } catch (\Throwable $e) {
        Log::warning('ranking_cache_flush_failed', ['error' => $e->getMessage()]);
    }
});
```

Falha no flush é logada como `warning` (não `error`) e não propaga exceção — o ranking fica stale por até 60s, depois expirar naturalmente.

**Eventos não-críticos e idempotentes não invalidam o cache** — apenas eventos críticos recém-inseridos alteram o ranking.

**Configuração obrigatória:** Cache com tags exige um store que suporte tagging. Definir `CACHE_STORE=redis` no `.env` do backend.

**Fluxo resumido:**

```
GET /api/entities/ranking
  → EntityService::getRanking()
    → cache hit  → retorna resultado cacheado
    → cache miss → executa query → armazena no Redis (60s) → retorna

POST /api/events (type=critical, novo external_id)
  → EventService::register()
    → DB::transaction → INSERT evento → increment critical_events_count
    → DB::afterCommit → Cache::tags(['ranking'])->flush()
    → DB::afterCommit → Redis::publish (SSE)
```

---

### Performance

**Contador denormalizado (`critical_events_count`):**

Calcular `COUNT(*) WHERE type = 'critical'` para cada entidade em tempo real não escala para milhões de eventos. O contador é mantido incrementalmente no momento do insert, dentro da mesma transação. O ranking e a listagem leem diretamente da coluna.

**Listagem com stats via JOIN + GROUP BY:**

A listagem de entidades precisa trazer, para cada item da página, o total de eventos e a data do último evento. O desafio está na ordenação: para devolver as 20 primeiras entidades ordenadas por `last_event_at`, o banco precisa conhecer esse valor para _todas_ as entidades antes de cortar o resultado.

Com subqueries correlacionados, o Postgres executaria uma subquery independente por entidade para calcular `COUNT` e `MAX` — inviável em escala, pois o custo cresce linearmente com o número de entidades independente do tamanho da página.

A solução adotada usa um único `LEFT JOIN` com `GROUP BY`:

```sql
SELECT entities.*, COUNT(e.id) AS total_events, MAX(e.created_at) AS events_max_created_at
FROM entities
LEFT JOIN events AS e ON entities.id = e.entity_id
GROUP BY entities.id
ORDER BY events_max_created_at DESC
LIMIT 20
```

O Postgres executa um hash join entre `entities` e `events` usando o índice em `events(entity_id)`, computa `COUNT` e `MAX` por grupo em um único passe sobre os dados, e só então ordena e aplica o `LIMIT`. O custo é dominado pela leitura de `events` — que acontece uma vez — e não pelo número de entidades.

O `LEFT JOIN` (em vez de `INNER JOIN`) garante que entidades sem nenhum evento apareçam na listagem com `total_events = 0` e `last_event_at = null`.

**Índices criados:**

| Tabela     | Coluna(s)           | Justificativa                             |
| ---------- | ------------------- | ----------------------------------------- |
| `events`   | `external_id`       | UNIQUE — lookup por idempotência          |
| `events`   | `entity_id`         | FK — join eventos ↔ entidade              |
| `events`   | `created_at`        | Filtro temporal (ranking 7 dias)          |
| `events`   | `(entity_id, type)` | Composto — contagem por tipo por entidade |
| `entities` | `status`            | Filtro por status na listagem             |

**Ranking dos últimos 7 dias:**

A query de ranking filtra `events.created_at >= now() - interval '7 days'` e agrupa por entidade. Com índice em `created_at` e o contador denormalizado disponível, a query permanece eficiente mesmo com milhões de eventos.

**Paginação:**

Todos os endpoints de listagem são paginados (padrão: 15 itens). O frontend passa `page` e exibe controles de navegação.

### Frontend

**Arquitetura em camadas:**

```
app/          → páginas finas, apenas composição de feature components
features/     → composição de UI components + hooks (sem fetch direto)
ui/           → componentes puramente apresentacionais (props in → render out)
hooks/        → estado e efeitos (useEntities, useRanking, useEventStream)
lib/api/      → único lugar onde fetch é chamado
contracts/    → tipos TypeScript compartilhados com o backend
```

Essa separação garante que mudanças de contrato (shape da API) propagam de um único ponto (`contracts/`), e que hooks podem ser testados sem renderizar componentes.

**Proxy e variáveis de ambiente:**

O browser nunca chama o Laravel diretamente. As chamadas passam pelo Next.js em dois caminhos distintos:

```
REST:  browser → /api/entities        → [next.config.ts rewrite]       → http://backend:8000/api/entities
SSE:   browser → /api/events/stream   → [app/api/events/stream/route.ts] → http://backend:8000/api/events/stream
```

O rewrite do `next.config.ts` cobre todas as chamadas REST (`GET /api/entities`, `POST /api/events`, etc.). O endpoint SSE é tratado pela Route Handler porque o proxy `beforeFiles` do Next.js fecha a conexão ao receber o primeiro chunk de dados em conexões de longa duração. Para isolar o comportamento, o rewrite usa uma condição `missing` que o exclui quando o header `Accept: text/event-stream` está presente (enviado automaticamente pelo `EventSource` do browser):

```ts
{
  source: '/api/:path*',
  missing: [{ type: 'header', key: 'accept', value: 'text/event-stream' }],
  destination: `${process.env.API_BASE_URL}/api/:path*`,
}
```

Variáveis de ambiente:

| Variável                   | Escopo      | Docker                                     | Local                                   |
| -------------------------- | ----------- | ------------------------------------------ | --------------------------------------- |
| `API_BASE_URL`             | Server-only | `http://backend:8000` (docker-compose.yml) | `http://localhost:8000` (frontend/.env) |
| `NEXT_PUBLIC_API_BASE_URL` | Browser     | vazio                                      | vazio                                   |

`NEXT_PUBLIC_API_BASE_URL` fica vazio em ambos os cenários: o browser usa URLs relativas (`/api/...`) e o Next.js faz o proxy. Isso evita CORS e mantém a URL interna do backend fora do bundle JavaScript público.

**Reconexão automática:**

O `useEventStream` implementa reconexão manual com `setTimeout(connect, 3000)` em vez de depender da reconexão nativa do `EventSource`. Isso é necessário porque o `EventSource` fecha permanentemente quando o servidor retorna um status HTTP de erro (ex: 502 do proxy Next.js quando o backend está fora), e não reconecta nessas condições.

Os hooks de dados (`useEntities`, `useRanking`) também implementam retry automático a cada 5 segundos quando em estado de erro, retomando automaticamente quando o backend volta.

---

## API

| Método | Endpoint                | Descrição                      | Status                                    |
| ------ | ----------------------- | ------------------------------ | ----------------------------------------- |
| POST   | `/api/entities`         | Criar entidade                 | 201 / 422                                 |
| GET    | `/api/entities`         | Listar com stats (paginado)    | 200                                       |
| GET    | `/api/entities/ranking` | Ranking últimos 7 dias         | 200                                       |
| POST   | `/api/events`           | Registrar evento (idempotente) | 201 criado / 200 duplicata / 409 suspensa |
| GET    | `/api/events/stream`    | SSE stream em tempo real       | `text/event-stream`                       |

---

## O que faria diferente em produção

**Filas para desacoplar o SSE:**

Atualmente o Redis `publish` acontece no ciclo de vida do request HTTP (mesmo que pós-commit). Em produção, o evento seria publicado por um job assíncrono (Laravel Queue + Horizon), isolando falhas de Redis das falhas da API.

**Redis Streams em vez de Pub/Sub:**

O Pub/Sub atual é "fire and forget" — clientes desconectados durante a publicação perdem eventos. Redis Streams (`XADD`/`XREAD`) persiste mensagens e permite replay, tornando o `Last-Event-ID` verdadeiramente confiável para reconexão com recuperação de mensagens perdidas.

**SSE com sticky sessions ou gateway dedicado:**

Para múltiplas instâncias do backend, o SSE exige que o cliente reconecte sempre na mesma instância (sticky session) ou que todas as instâncias consumam o mesmo stream Redis. Em produção, um gateway SSE dedicado (ex: Soketi, Mercure) seria mais adequado.

**Read replicas:**

Endpoints de leitura (listagem, ranking) poderiam ser roteados para uma read replica do PostgreSQL, liberando a primary para escritas.

**Rate limiting no endpoint de eventos:**

Sem rate limiting, um cliente mal-configurado pode saturar o banco com inserts. Em produção, limitaria por IP e por `entity_id` usando o `ThrottleRequests` middleware do Laravel com Redis como backend.

**Observabilidade:**

- Logs estruturados (JSON) com correlação por `request_id`
- Métricas de latência p95/p99 por endpoint
- Alertas em `critical_events_count` próximo do limite

**Autenticação e multi-tenancy:**

O sistema atual não tem auth. Em produção, cada operador teria credenciais e veria apenas as entidades do seu "setor", com Row-Level Security no PostgreSQL.
# holocron-sentinel-leonardolacerda
# holocron-sentinel-ltlacerda
