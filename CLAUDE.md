# Holocron Sentinel — Monorepo

Sistema de monitoramento de entidades estratégicas da Aliança Rebelde.
**Stack:** Laravel 13 (backend) · Next.js (frontend) · PostgreSQL 16 · Redis 7

## Estrutura do Monorepo

```
holocron-sentinel/
├── backend/          # Laravel 13 API
├── frontend/         # Next.js app
├── contracts/        # Tipos TypeScript compartilhados (fonte única da verdade)
│   ├── entities.ts   # Entity, EntityStatus
│   ├── events.ts     # Event, CreateEventPayload, EventType
│   ├── ranking.ts    # RankingItem
│   └── api.ts        # PaginatedResponse, ApiError, IdempotentEventResponse
└── docker-compose.yml
```

## Setup Rápido

```bash
docker-compose up          # Sobe PostgreSQL, Redis, backend e frontend
```

Sem Docker (primeira vez):
```bash
cd backend && composer run setup  # Instala deps, cria .env, gera key, migra
```

Sem Docker (dev diário):
```bash
cd backend && composer run dev    # API :8000 + queue + logs + vite em paralelo
cd frontend && npm run dev        # UI em :3000 (terminal separado)
```

Portas: frontend `:3000` · backend `:8000` · postgres `:5432` · redis `:6379`

## Contratos Compartilhados (`contracts/`)

- O frontend importa tipos diretamente de `../../contracts/` — nunca redefine em `types/`
- O backend implementa `Resources` e `FormRequests` que produzem/aceitam o shape definido aqui
- **Qualquer mudança de contrato começa em `contracts/` e propaga para ambos os lados**

## Regras de Negócio Críticas

| ID | Regra |
|----|-------|
| RN-01 | Entidade inicia `active`, `critical_events_count = 0` |
| RN-02 | Eventos só em entidades `active`; suspensas retornam 409 |
| RN-03 | Evento `critical` incrementa `critical_events_count` atomicamente |
| RN-04 | Ao atingir `CRITICAL_EVENTS_LIMIT` (padrão: 10), entidade é suspensa |
| RN-05 | `external_id` único — duplicata retorna 200 sem criar novo registro |
| RN-06 | Incremento + suspensão em transação atômica com `SELECT FOR UPDATE` |

## API Endpoints

| Método | Endpoint | Status |
|--------|----------|--------|
| POST | `/api/entities` | 201 / 422 |
| GET | `/api/entities` | 200 (paginado) |
| GET | `/api/entities/ranking` | 200 (paginado, últimos 7 dias) |
| POST | `/api/events` | 201 criado / 200 idempotente / 409 suspensa |
| GET | `/api/events/stream` | SSE (text/event-stream) |

## Variáveis de Ambiente Chave

**Backend** (`backend/.env`):
```
CRITICAL_EVENTS_LIMIT=10   # Limite para suspensão automática
REDIS_HOST=redis            # Pub/Sub do SSE
DB_CONNECTION=pgsql
CACHE_STORE=redis           # Obrigatório: cache de ranking usa tags (Redis ou Memcached)
```

**Frontend** (`frontend/.env`):
```
API_BASE_URL=http://localhost:8000        # Server-side: rewrite /api/* → backend
NEXT_PUBLIC_API_BASE_URL=                # Client-side: vazio no docker (usa rewrite)
```

> Next.js **16.2.6** — versão com breaking changes; ler `frontend/node_modules/next/dist/docs/` antes de usar APIs desconhecidas.

---

# context-mode — MANDATORY routing rules

You have context-mode MCP tools available. These rules are NOT optional — they protect your context window from flooding. A single unrouted command can dump 56 KB into context and waste the entire session.

## BLOCKED commands — do NOT attempt these

### curl / wget — BLOCKED
Any Bash command containing `curl` or `wget` is intercepted and replaced with an error message. Do NOT retry.
Instead use:
- `ctx_fetch_and_index(url, source)` to fetch and index web pages
- `ctx_execute(language: "javascript", code: "const r = await fetch(...)")` to run HTTP calls in sandbox

### Inline HTTP — BLOCKED
Any Bash command containing `fetch('http`, `requests.get(`, `requests.post(`, `http.get(`, or `http.request(` is intercepted and replaced with an error message. Do NOT retry with Bash.
Instead use:
- `ctx_execute(language, code)` to run HTTP calls in sandbox — only stdout enters context

### WebFetch — BLOCKED
WebFetch calls are denied entirely. The URL is extracted and you are told to use `ctx_fetch_and_index` instead.
Instead use:
- `ctx_fetch_and_index(url, source)` then `ctx_search(queries)` to query the indexed content

## REDIRECTED tools — use sandbox equivalents

### Bash (>20 lines output)
Bash is ONLY for: `git`, `mkdir`, `rm`, `mv`, `cd`, `ls`, `npm install`, `pip install`, and other short-output commands.
For everything else, use:
- `ctx_batch_execute(commands, queries)` — run multiple commands + search in ONE call
- `ctx_execute(language: "shell", code: "...")` — run in sandbox, only stdout enters context

### Read (for analysis)
If you are reading a file to **Edit** it → Read is correct (Edit needs content in context).
If you are reading to **analyze, explore, or summarize** → use `ctx_execute_file(path, language, code)` instead. Only your printed summary enters context. The raw file content stays in the sandbox.

### Grep (large results)
Grep results can flood context. Use `ctx_execute(language: "shell", code: "grep ...")` to run searches in sandbox. Only your printed summary enters context.

## Tool selection hierarchy

1. **GATHER**: `ctx_batch_execute(commands, queries)` — Primary tool. Runs all commands, auto-indexes output, returns search results. ONE call replaces 30+ individual calls.
2. **FOLLOW-UP**: `ctx_search(queries: ["q1", "q2", ...])` — Query indexed content. Pass ALL questions as array in ONE call.
3. **PROCESSING**: `ctx_execute(language, code)` | `ctx_execute_file(path, language, code)` — Sandbox execution. Only stdout enters context.
4. **WEB**: `ctx_fetch_and_index(url, source)` then `ctx_search(queries)` — Fetch, chunk, index, query. Raw HTML never enters context.
5. **INDEX**: `ctx_index(content, source)` — Store content in FTS5 knowledge base for later search.

## Subagent routing

When spawning subagents (Agent/Task tool), the routing block is automatically injected into their prompt. Bash-type subagents are upgraded to general-purpose so they have access to MCP tools. You do NOT need to manually instruct subagents about context-mode.

## Output constraints

- Keep responses under 500 words.
- Write artifacts (code, configs, PRDs) to FILES — never return them as inline text. Return only: file path + 1-line description.
- When indexing content, use descriptive source labels so others can `ctx_search(source: "label")` later.

## ctx commands

| Command | Action |
|---------|--------|
| `ctx stats` | Call the `ctx_stats` MCP tool and display the full output verbatim |
| `ctx doctor` | Call the `ctx_doctor` MCP tool, run the returned shell command, display as checklist |
| `ctx upgrade` | Call the `ctx_upgrade` MCP tool, run the returned shell command, display as checklist |
