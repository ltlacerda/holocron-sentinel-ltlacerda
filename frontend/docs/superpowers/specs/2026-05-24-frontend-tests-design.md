# Design: Testes do Frontend — Holocron Sentinel

**Data:** 2026-05-24
**Status:** Aprovado
**Escopo:** `frontend/`

---

## Objetivo

Implementar cobertura de testes completa no frontend Next.js 16 do Holocron Sentinel, cobrindo a camada de API (`lib/api/`), hooks customizados (`hooks/`), componentes UI puros (`components/ui/`) e componentes de feature (`components/features/`).

---

## Decisões Técnicas

| Decisão | Escolha | Motivo |
|---------|---------|--------|
| Framework | Vitest | Suporte nativo a ESM/TypeScript, API compatível com Jest, mais rápido que Jest com Next.js 16 |
| DOM | jsdom | Simula browser no Node sem necessidade de browser real |
| Renderização | @testing-library/react | Testa comportamento do usuário, não implementação interna |
| Interação | @testing-library/user-event | Simula eventos reais (click, type) com mais fidelidade |
| Matchers | @testing-library/jest-dom | `toBeInTheDocument()`, `toHaveTextContent()`, etc. |
| Cobertura | @vitest/coverage-v8 | Integrado ao Vitest, sem dependência extra |
| Mocking API (features) | `vi.mock()` nos hooks | Isola UI da camada de rede; testa o que o componente renderiza dado estado do hook |

---

## Setup

### Dependências

```bash
npm install -D vitest @vitest/coverage-v8 \
  @testing-library/react @testing-library/user-event @testing-library/jest-dom \
  @vitejs/plugin-react \
  jsdom
```

### `frontend/vitest.config.ts`

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
    },
  },
  resolve: {
    alias: {
      'contracts': path.resolve(__dirname, '../contracts'),
    },
  },
});
```

### `frontend/vitest.setup.ts`

```ts
import '@testing-library/jest-dom';
```

### `tsconfig.json` — adicionar ao `compilerOptions`

```json
{
  "compilerOptions": {
    "types": ["vitest/globals"]
  }
}
```

Necessário para que `describe`, `it`, `expect`, `vi` sejam reconhecidos pelo TypeScript sem import explícito.

### Scripts em `package.json`

```json
"test": "vitest",
"test:ui": "vitest --ui",
"test:coverage": "vitest --coverage"
```

---

## Estrutura dos Arquivos de Teste

```
frontend/
├── lib/api/
│   └── __tests__/
│       ├── client.test.ts
│       ├── entities.test.ts
│       ├── events.test.ts
│       └── ranking.test.ts
├── hooks/
│   └── __tests__/
│       ├── useEntities.test.ts
│       ├── useRanking.test.ts
│       ├── useEventStream.test.ts
│       ├── useEntityForm.test.ts
│       └── useEventForm.test.ts
├── components/
│   ├── ui/
│   │   └── __tests__/
│   │       ├── StatusBadge.test.tsx
│   │       ├── EventTypeBadge.test.tsx
│   │       ├── AlertBadge.test.tsx
│   │       ├── EmptyState.test.tsx
│   │       ├── LoadingSpinner.test.tsx
│   │       ├── ErrorMessage.test.tsx
│   │       ├── NavLink.test.tsx
│   │       ├── SystemOffline.test.tsx
│   │       └── EntitySearchSelect.test.tsx
│   └── features/
│       └── __tests__/
│           ├── EntityDashboard.test.tsx
│           ├── EntityForm.test.tsx
│           ├── EventFeed.test.tsx
│           ├── EventForm.test.tsx
│           └── RankingTable.test.tsx
```

---

## Camada 1 — `lib/api/`

### `client.test.ts`

Testa `apiFetch` diretamente mockando o `fetch` global com `vi.fn()`.

| Caso | Verificação |
|------|-------------|
| Resposta 200 | Retorna o JSON parseado |
| Rede cai (fetch rejeita) | Lança `{ message: 'Network error: servidor inacessível' }` |
| HTTP 4xx com body JSON | Lança `ApiError` com `status` e `message` do body |
| HTTP 5xx com body JSON | Lança com `message: 'Network error: servidor inacessível'` |
| HTTP 4xx com body inválido | Lança com `message: 'Unexpected error'` |
| Header Content-Type | Sempre enviado como `application/json` |

### `entities.test.ts`, `events.test.ts`, `ranking.test.ts`

Mockam `apiFetch` com `vi.mock('../client')` e verificam:
- Path da requisição correto (`/api/entities`, `/api/events`, `/api/entities/ranking`)
- Query params serializados corretamente (page, per_page, status, sort_dir)
- Payload do body para POST (events)

---

## Camada 2 — Hooks

### `useEntities.test.ts` e `useRanking.test.ts`

Usam `renderHook` e mockam a função de API (`listEntities`/`getRanking`) com `vi.fn()`.

| Caso | Verificação |
|------|-------------|
| Estado inicial | `isLoading: true`, `data: []`, `error: null` |
| Sucesso | `isLoading: false`, `data` e `meta` populados |
| Erro de API | `isLoading: false`, `error` preenchido, `data` vazio |
| Retry automático | Com `vi.useFakeTimers()`: após erro, avança 5s → nova chamada disparada |
| `refetch` manual | Chama a API novamente e atualiza estado |
| Filtros como deps | Mudar `status` ou `page` dispara novo fetch |

### `useEventStream.test.ts`

Mock do `EventSource` global com classe fake (vi.fn() + instância controlável).

| Caso | Verificação |
|------|-------------|
| Conecta ao montar | `new EventSource(url)` chamado com URL correta |
| `onopen` | `isConnected: true`, `error: null` |
| `onmessage` válido | Callback `onEvent` chamado com objeto parseado |
| `onmessage` JSON inválido | `onEvent` não chamado, sem throw |
| `onerror` | `isConnected: false`, `error` preenchido, `es.close()` chamado |
| Reconexão | Com `vi.useFakeTimers()`: após erro, avança 3s → novo `EventSource` criado |
| Cleanup no unmount | `es.close()` chamado; timer cancelado |

### `useEntityForm.test.ts` e `useEventForm.test.ts`

| Caso | Verificação |
|------|-------------|
| Estado inicial do form | Campos vazios, sem erros, `isSubmitting: false` |
| Validação de campos obrigatórios | `errors` preenchido ao submeter vazio |
| Submit com sucesso | Chama a API com payload correto, reseta form |
| Submit com erro de API | `error` preenchido, form não resetado |

---

## Camada 3 — Componentes UI Puros

Cada teste: `render(<Component ...props />)` e verifica texto, atributo ou presença no DOM.

| Componente | Casos-chave |
|------------|-------------|
| `StatusBadge` | `active` → "Ativo"; `suspended` → "Suspenso" |
| `EventTypeBadge` | Cada tipo de evento mapeia para label correto |
| `AlertBadge` | Renderiza contagem; não renderiza com count=0 |
| `EmptyState` | Renderiza mensagem de estado vazio |
| `LoadingSpinner` | Renderiza elemento de loading |
| `ErrorMessage` | Exibe mensagem de erro passada via prop |
| `NavLink` | Renderiza link com href correto; active state |
| `SystemOffline` | Renderiza banner de offline |
| `EntitySearchSelect` | Renderiza opções; chama onChange ao selecionar |

---

## Camada 4 — Componentes de Feature

Cada componente tem 3 cenários base, com o hook mockado via `vi.mock()`:

| Estado do hook | O que verificar |
|----------------|----------------|
| `isLoading: true` | `LoadingSpinner` visível |
| `error: ApiError` | `ErrorMessage` com a mensagem do erro |
| `data: [...]` | Conteúdo principal renderizado corretamente |

Casos adicionais por componente:

- **`EntityDashboard`**: filtro de status; paginação ao clicar; badge de status correto por entidade
- **`EventForm`**: campos renderizados; submit chama hook com payload certo; erro de 409 exibe mensagem específica
- **`EventFeed`**: lista de eventos renderizada; evento SSE novo aparece no topo
- **`RankingTable`**: posições e nomes das entidades renderizados; paginação funciona
- **`EntityForm`**: submit com sucesso exibe feedback; campos inválidos mostram erro

---

## O que não está no escopo

- Testes E2E (Playwright) — fora do escopo desta iteração
- Testes das rotas Next.js (`app/`) — páginas são thin wrappers; cobertura via componentes de feature é suficiente
- `app/api/events/stream/route.ts` — lógica de proxy SSE; testada end-to-end via backend

---

## Critérios de Conclusão

- [ ] `npm test` passa sem erros
- [ ] Todos os casos listados acima implementados
- [ ] Cobertura de linha > 80% nas camadas `lib/api/` e `hooks/`
