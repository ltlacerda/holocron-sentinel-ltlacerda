@AGENTS.md

# Holocron Sentinel — Frontend (Next.js)

## Contexto do Projeto

Interface para operadores da Aliança Rebelde monitorarem entidades estratégicas em tempo real. Ver regras de negócio completas em `../CLAUDE.md`.

## Comandos

```bash
npm run dev              # Servidor de desenvolvimento em :3000
npm run build            # Build de produção
npm run lint             # ESLint
npm test                 # Vitest (unit/integration)
npm run test:ui          # Vitest com UI interativa
npm run test:coverage    # Cobertura (somente lib/api/** e hooks/**)
```

## Arquitetura (camadas obrigatórias)

```
app/
├── layout.tsx          # Root layout com fontes e globals.css
├── global-error.tsx    # Error boundary para falhas no root layout
├── globals.css
└── api/events/stream/
    └── route.ts        # Route Handler SSE — proxy de longa duração para o backend
lib/
├── fonts.ts            # Shim de compatibilidade — fontes via @fontsource-variable/*
└── api/
    ├── entities.ts     # listEntities(params), createEntity(data)
    ├── events.ts       # createEvent(data)
    └── ranking.ts      # getRanking(params)
components/
├── ui/                 # Puramente apresentacionais (sem fetch, sem estado global)
│   ├── StatusBadge.tsx         # Badge para EntityStatus (active/suspended)
│   ├── EventTypeBadge.tsx      # Badge com cor por EventType (info/warning/critical)
│   ├── AlertBadge.tsx          # Alerta para entidades ≥ 80% do limite crítico
│   ├── EntitySearchSelect.tsx  # Select com busca de entidades
│   ├── NavLink.tsx             # Link de navegação com estado ativo
│   ├── SystemOffline.tsx       # Banner de sistema offline (SSE desconectado)
│   ├── EmptyState.tsx
│   ├── LoadingSpinner.tsx
│   └── ErrorMessage.tsx
└── features/           # Compõem UI components + hooks
    ├── EntityDashboard.tsx  # Lista de entidades com filtros e paginação
    ├── EventForm.tsx        # Formulário com feedback de sucesso/erro/idempotência
    ├── EventFeed.tsx        # Feed em tempo real via useEventStream
    ├── RankingTable.tsx     # Ranking com posição e status
    └── __tests__/           # Testes Vitest com @testing-library/react
hooks/
├── useEntities.ts    # { data, isLoading, error } — listagem de entidades
├── useRanking.ts     # { data, isLoading, error } — ranking crítico
├── useEventStream.ts # Conexão SSE com reconexão automática
├── useEventForm.ts   # Estado e submit do formulário
└── __tests__/        # Testes de hooks isolados (vitest)
types/            # APENAS tipos de UI/props — nunca redefinir o que está em contracts/
```

## Contratos de Tipo

- **Importar de `../../contracts/`** — nunca redefinir `Entity`, `Event`, `RankingItem` etc. no frontend
- `types/` contém apenas tipos específicos de UI (props de componentes, estado local)
- Nunca usar `any`; todo retorno de API tipado via `contracts/`
- TypeScript strict mode obrigatório

## Variáveis de Ambiente

```
API_BASE_URL=http://localhost:8000   # Server-side: Next.js reescreve /api/* → backend
NEXT_PUBLIC_API_BASE_URL=            # Client-side: vazio no docker (usa o rewrite do Next.js)
```

> **Gotcha do proxy:** `next.config.ts` redireciona `/api/:path*` → `${API_BASE_URL}/api/:path*` via `rewrites.beforeFiles` (não `fallback` — App Router responde 404 antes do fallback ser testado). Chamadas do browser para `/api/...` funcionam sem expor a URL do backend.
>
> **Gotcha de fontes:** fontes (Orbitron, Exo 2, JetBrains Mono) são auto-hospedadas via `@fontsource-variable/*` — sem dependência de CDN externo. Variáveis CSS (`--font-display`, `--font-body`, `--font-data`) definidas em `globals.css`. `lib/fonts.ts` é um shim de compatibilidade com exports vazios.
>
> **Gotcha do Docker HMR:** `allowedDevOrigins` em `next.config.ts` inclui ranges privados (192.168.x, 10.x, 172.16.x) para permitir HMR via IP de rede local.

## SSE — Consumo de Streaming

```ts
// Padrão obrigatório em useEventStream.ts
const es = new EventSource('/api/events/stream');
es.onmessage = (e) => { /* adicionar ao topo da lista */ };
es.onerror = () => { /* reconectar automaticamente */ };
// Limpar no cleanup: es.close()
```

- Novos eventos inseridos no **topo** do feed sem reload
- Reconexão **manual** via `setTimeout(connect, 3000)` — EventSource fecha permanentemente em erros HTTP (ex: 502), não reconecta nativamente nesse caso
- Hook expõe `{ events, connectionStatus }` — connectionStatus: `'connecting' | 'connected' | 'disconnected'`

## Regras Transversais

- Todo componente trata **três estados**: `isLoading`, `error`, e estado vazio
- Componentes nunca chamam `fetch` diretamente — sempre via `lib/api/`
- Componentes de features não contêm regra de negócio — apenas apresentação
- Idempotência visível: quando API retorna `{ created: false }`, exibir mensagem específica
- Entidades com `status === 'suspended'` → destaque visual diferenciado
- Entidades com `critical_events_count / CRITICAL_EVENTS_LIMIT >= 0.8` → AlertBadge
