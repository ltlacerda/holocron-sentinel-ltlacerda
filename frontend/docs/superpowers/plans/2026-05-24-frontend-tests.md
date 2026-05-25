# Frontend Tests Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Instalar Vitest e implementar cobertura completa de testes no frontend Holocron Sentinel, cobrindo lib/api, hooks, componentes UI puros e componentes de feature.

**Architecture:** Pirâmide clássica com 4 camadas — lib/api (mock do `fetch` global), hooks customizados (`renderHook` + mocks de API), UI puras (render + assertions simples) e features (`vi.mock()` nos hooks). Cada camada é testada em isolamento.

**Tech Stack:** Vitest 3, @testing-library/react 16, @testing-library/user-event 14, @testing-library/jest-dom 6, jsdom, @vitejs/plugin-react.

---

## Arquivos criados/modificados

```
frontend/
├── vitest.config.ts              (novo)
├── vitest.setup.ts               (novo)
├── vitest.d.ts                   (novo)
├── package.json                  (modificado: scripts test/test:ui/test:coverage)
├── lib/api/
│   └── __tests__/
│       ├── client.test.ts        (novo)
│       ├── entities.test.ts      (novo)
│       ├── events.test.ts        (novo)
│       └── ranking.test.ts       (novo)
├── hooks/
│   └── __tests__/
│       ├── useEntities.test.ts   (novo)
│       ├── useRanking.test.ts    (novo)
│       ├── useEventStream.test.ts(novo)
│       ├── useEntityForm.test.ts (novo)
│       └── useEventForm.test.ts  (novo)
└── components/
    ├── ui/
    │   └── __tests__/
    │       ├── StatusBadge.test.tsx      (novo)
    │       ├── EventTypeBadge.test.tsx   (novo)
    │       ├── AlertBadge.test.tsx       (novo)
    │       ├── EmptyState.test.tsx       (novo)
    │       ├── LoadingSpinner.test.tsx   (novo)
    │       ├── ErrorMessage.test.tsx     (novo)
    │       ├── SystemOffline.test.tsx    (novo)
    │       ├── NavLink.test.tsx          (novo)
    │       └── EntitySearchSelect.test.tsx (novo)
    └── features/
        └── __tests__/
            ├── EntityDashboard.test.tsx  (novo)
            ├── EntityForm.test.tsx       (novo)
            ├── EventForm.test.tsx        (novo)
            ├── EventFeed.test.tsx        (novo)
            └── RankingTable.test.tsx     (novo)
```

---

## Task 1: Setup — Instalar deps e criar arquivos de configuração

**Files:**
- Create: `frontend/vitest.config.ts`
- Create: `frontend/vitest.setup.ts`
- Create: `frontend/vitest.d.ts`
- Modify: `frontend/package.json`

- [ ] **Step 1.1: Instalar dependências**

```bash
cd frontend && npm install -D \
  vitest@3 \
  @vitest/coverage-v8 \
  @testing-library/react \
  @testing-library/user-event \
  @testing-library/jest-dom \
  @vitejs/plugin-react \
  jsdom
```

Esperado: instalação sem erros, `package.json` atualizado com devDependencies.

- [ ] **Step 1.2: Criar `vitest.config.ts`**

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
      include: ['lib/api/**', 'hooks/**'],
    },
  },
  resolve: {
    alias: {
      contracts: path.resolve(__dirname, 'contracts'),
    },
  },
});
```

- [ ] **Step 1.3: Criar `vitest.setup.ts`**

```ts
import '@testing-library/jest-dom';
```

- [ ] **Step 1.4: Criar `vitest.d.ts`** (expõe globals do Vitest ao TypeScript sem alterar `tsconfig.json`)

```ts
/// <reference types="vitest/globals" />
```

- [ ] **Step 1.5: Adicionar scripts em `package.json`**

No campo `"scripts"`, adicionar após `"lint"`:

```json
"test": "vitest",
"test:ui": "vitest --ui",
"test:coverage": "vitest --coverage"
```

- [ ] **Step 1.6: Criar diretórios de teste**

```bash
mkdir -p frontend/lib/api/__tests__ \
         frontend/hooks/__tests__ \
         frontend/components/ui/__tests__ \
         frontend/components/features/__tests__
```

- [ ] **Step 1.7: Verificar que o setup funciona**

```bash
cd frontend && npm test -- --run
```

Esperado: "No test files found" (saída sem erros de configuração).

- [ ] **Step 1.8: Commit**

```bash
git add frontend/vitest.config.ts frontend/vitest.setup.ts frontend/vitest.d.ts frontend/package.json frontend/package-lock.json
git commit -m "test: configure Vitest with jsdom, RTL and jest-dom matchers"
```

---

## Task 2: Testes de `lib/api/client.ts`

**Files:**
- Create: `frontend/lib/api/__tests__/client.test.ts`

- [ ] **Step 2.1: Criar o arquivo de teste**

```ts
import { apiFetch } from '../client';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

function makeResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  } as Response;
}

describe('apiFetch', () => {
  beforeEach(() => mockFetch.mockReset());

  it('retorna JSON parseado em resposta 200', async () => {
    mockFetch.mockResolvedValue(makeResponse({ id: '1' }));
    const result = await apiFetch('/api/test');
    expect(result).toEqual({ id: '1' });
  });

  it('envia Content-Type: application/json', async () => {
    mockFetch.mockResolvedValue(makeResponse({}));
    await apiFetch('/api/test');
    expect(mockFetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      }),
    );
  });

  it('lança erro de rede quando fetch rejeita', async () => {
    mockFetch.mockRejectedValue(new Error('network down'));
    await expect(apiFetch('/api/test')).rejects.toMatchObject({
      message: 'Network error: servidor inacessível',
    });
  });

  it('lança ApiError com status em resposta 4xx', async () => {
    mockFetch.mockResolvedValue(makeResponse({ message: 'Not found' }, 404));
    await expect(apiFetch('/api/test')).rejects.toMatchObject({
      message: 'Not found',
      status: 404,
    });
  });

  it('lança "servidor inacessível" em resposta 5xx', async () => {
    mockFetch.mockResolvedValue(makeResponse({ message: 'Internal error' }, 500));
    await expect(apiFetch('/api/test')).rejects.toMatchObject({
      message: 'Network error: servidor inacessível',
      status: 500,
    });
  });

  it('lança "Unexpected error" quando body 4xx não é JSON válido', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 422,
      json: () => Promise.reject(new Error('invalid json')),
    } as unknown as Response);
    await expect(apiFetch('/api/test')).rejects.toMatchObject({
      message: 'Unexpected error',
    });
  });
});
```

- [ ] **Step 2.2: Executar e verificar que passam**

```bash
cd frontend && npm test -- --run lib/api/__tests__/client.test.ts
```

Esperado: 6 testes passando.

- [ ] **Step 2.3: Commit**

```bash
git add frontend/lib/api/__tests__/client.test.ts
git commit -m "test: add apiFetch unit tests (network error, 4xx, 5xx)"
```

---

## Task 3: Testes de `lib/api/entities.ts`, `events.ts`, `ranking.ts`

**Files:**
- Create: `frontend/lib/api/__tests__/entities.test.ts`
- Create: `frontend/lib/api/__tests__/events.test.ts`
- Create: `frontend/lib/api/__tests__/ranking.test.ts`

- [ ] **Step 3.1: Criar `entities.test.ts`**

```ts
import { listEntities, createEntity } from '../entities';
import { apiFetch } from '../client';

vi.mock('../client', () => ({ apiFetch: vi.fn() }));
const mockApiFetch = vi.mocked(apiFetch);

const fakeMeta = { current_page: 1, last_page: 1, per_page: 10, total: 0 };

describe('listEntities', () => {
  beforeEach(() => mockApiFetch.mockReset());

  it('chama /api/entities sem query string quando sem params', async () => {
    mockApiFetch.mockResolvedValue({ data: [], meta: fakeMeta });
    await listEntities();
    expect(mockApiFetch).toHaveBeenCalledWith('/api/entities');
  });

  it('serializa filtro status', async () => {
    mockApiFetch.mockResolvedValue({ data: [], meta: fakeMeta });
    await listEntities({ status: 'active' });
    expect(mockApiFetch).toHaveBeenCalledWith(
      expect.stringContaining('status=active'),
    );
  });

  it('serializa page e per_page', async () => {
    mockApiFetch.mockResolvedValue({ data: [], meta: fakeMeta });
    await listEntities({ page: 2, per_page: 5 });
    const url = mockApiFetch.mock.calls[0][0] as string;
    expect(url).toContain('page=2');
    expect(url).toContain('per_page=5');
  });

  it('serializa sort_dir', async () => {
    mockApiFetch.mockResolvedValue({ data: [], meta: fakeMeta });
    await listEntities({ sort_dir: 'asc' });
    expect(mockApiFetch).toHaveBeenCalledWith(
      expect.stringContaining('sort_dir=asc'),
    );
  });

  it('serializa search', async () => {
    mockApiFetch.mockResolvedValue({ data: [], meta: fakeMeta });
    await listEntities({ search: 'rogue' });
    expect(mockApiFetch).toHaveBeenCalledWith(
      expect.stringContaining('search=rogue'),
    );
  });
});

describe('createEntity', () => {
  it('faz POST em /api/entities com name no body', async () => {
    const entity = { id: '1', name: 'Rogue One', status: 'active' };
    mockApiFetch.mockResolvedValue(entity);
    const result = await createEntity({ name: 'Rogue One' });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/api/entities',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ name: 'Rogue One' }),
      }),
    );
    expect(result).toEqual(entity);
  });
});
```

- [ ] **Step 3.2: Criar `events.test.ts`**

```ts
import { createEvent } from '../events';
import { apiFetch } from '../client';

vi.mock('../client', () => ({ apiFetch: vi.fn() }));
const mockApiFetch = vi.mocked(apiFetch);

describe('createEvent', () => {
  beforeEach(() => mockApiFetch.mockReset());

  it('faz POST em /api/events com payload completo', async () => {
    const response = { created: true, event: { id: 'ev-1' } };
    mockApiFetch.mockResolvedValue(response);
    const payload = {
      entity_id: 'ent-1',
      external_id: 'ext-1',
      type: 'info' as const,
      payload: { key: 'value' },
    };
    const result = await createEvent(payload);
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/api/events',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    );
    expect(result).toEqual(response);
  });

  it('repassa resposta idempotente (created: false)', async () => {
    const response = { created: false, event: { id: 'ev-1' } };
    mockApiFetch.mockResolvedValue(response);
    const result = await createEvent({
      entity_id: 'ent-1',
      external_id: 'ext-1',
      type: 'info',
      payload: {},
    });
    expect(result.created).toBe(false);
  });
});
```

- [ ] **Step 3.3: Criar `ranking.test.ts`**

```ts
import { getRanking } from '../ranking';
import { apiFetch } from '../client';

vi.mock('../client', () => ({ apiFetch: vi.fn() }));
const mockApiFetch = vi.mocked(apiFetch);

const fakeMeta = { current_page: 1, last_page: 1, per_page: 10, total: 0 };

describe('getRanking', () => {
  beforeEach(() => mockApiFetch.mockReset());

  it('chama /api/entities/ranking sem params', async () => {
    mockApiFetch.mockResolvedValue({ data: [], meta: fakeMeta });
    await getRanking();
    expect(mockApiFetch).toHaveBeenCalledWith('/api/entities/ranking');
  });

  it('serializa page e per_page', async () => {
    mockApiFetch.mockResolvedValue({ data: [], meta: fakeMeta });
    await getRanking({ page: 3, per_page: 20 });
    const url = mockApiFetch.mock.calls[0][0] as string;
    expect(url).toContain('page=3');
    expect(url).toContain('per_page=20');
  });
});
```

- [ ] **Step 3.4: Executar e verificar**

```bash
cd frontend && npm test -- --run lib/api/__tests__
```

Esperado: 9 testes passando.

- [ ] **Step 3.5: Commit**

```bash
git add frontend/lib/api/__tests__/entities.test.ts frontend/lib/api/__tests__/events.test.ts frontend/lib/api/__tests__/ranking.test.ts
git commit -m "test: add lib/api layer tests (entities, events, ranking)"
```

---

## Task 4: Testes de `hooks/useEntities.ts`

**Files:**
- Create: `frontend/hooks/__tests__/useEntities.test.ts`

- [ ] **Step 4.1: Criar o arquivo de teste**

```ts
import { renderHook, act, waitFor } from '@testing-library/react';
import { useEntities } from '../useEntities';
import { listEntities } from '../../lib/api/entities';

vi.mock('../../lib/api/entities', () => ({ listEntities: vi.fn() }));
const mockListEntities = vi.mocked(listEntities);

const makeMeta = () => ({ current_page: 1, last_page: 1, per_page: 10, total: 1 });
const makeEntity = (overrides = {}) => ({
  id: '1',
  name: 'Rogue One',
  status: 'active' as const,
  critical_events_count: 0,
  total_events: 5,
  total_critical_events: 0,
  last_event_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  ...overrides,
});

describe('useEntities', () => {
  beforeEach(() => mockListEntities.mockReset());

  it('inicia com isLoading=true e data vazio', () => {
    mockListEntities.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useEntities());
    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('popula data e meta após sucesso', async () => {
    const entity = makeEntity();
    mockListEntities.mockResolvedValue({ data: [entity], meta: makeMeta() });
    const { result } = renderHook(() => useEntities());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual([entity]);
    expect(result.current.meta?.total).toBe(1);
    expect(result.current.error).toBeNull();
  });

  it('seta error e mantém data vazio após falha de API', async () => {
    mockListEntities.mockRejectedValue({ message: 'Server error' });
    const { result } = renderHook(() => useEntities());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toMatchObject({ message: 'Server error' });
    expect(result.current.data).toEqual([]);
  });

  it('faz retry automático a cada 5 segundos após erro', async () => {
    vi.useFakeTimers();
    mockListEntities.mockRejectedValue({ message: 'error' });
    renderHook(() => useEntities());
    await act(async () => { await Promise.resolve(); });
    expect(mockListEntities).toHaveBeenCalledTimes(1);
    await act(async () => {
      vi.advanceTimersByTime(5000);
      await Promise.resolve();
    });
    expect(mockListEntities).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it('refetch dispara nova chamada à API', async () => {
    mockListEntities.mockResolvedValue({ data: [], meta: makeMeta() });
    const { result } = renderHook(() => useEntities());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => result.current.refetch());
    await waitFor(() => expect(mockListEntities).toHaveBeenCalledTimes(2));
  });

  it('refaz fetch quando filtro status muda', async () => {
    mockListEntities.mockResolvedValue({ data: [], meta: makeMeta() });
    const { rerender } = renderHook(
      ({ status }: { status?: 'active' | 'suspended' }) => useEntities({ status }),
      { initialProps: { status: undefined } },
    );
    await waitFor(() => expect(mockListEntities).toHaveBeenCalledTimes(1));
    rerender({ status: 'active' });
    await waitFor(() => expect(mockListEntities).toHaveBeenCalledTimes(2));
  });
});
```

- [ ] **Step 4.2: Executar e verificar**

```bash
cd frontend && npm test -- --run hooks/__tests__/useEntities.test.ts
```

Esperado: 6 testes passando.

- [ ] **Step 4.3: Commit**

```bash
git add frontend/hooks/__tests__/useEntities.test.ts
git commit -m "test: add useEntities hook tests (loading, success, error, retry, refetch)"
```

---

## Task 5: Testes de `hooks/useRanking.ts`

**Files:**
- Create: `frontend/hooks/__tests__/useRanking.test.ts`

- [ ] **Step 5.1: Criar o arquivo de teste**

```ts
import { renderHook, act, waitFor } from '@testing-library/react';
import { useRanking } from '../useRanking';
import { getRanking } from '../../lib/api/ranking';

vi.mock('../../lib/api/ranking', () => ({ getRanking: vi.fn() }));
const mockGetRanking = vi.mocked(getRanking);

const makeMeta = () => ({ current_page: 1, last_page: 1, per_page: 10, total: 1 });
const makeItem = () => ({
  id: '1',
  name: 'Rogue One',
  status: 'active' as const,
  critical_events_in_period: 5,
  last_event_at: '2026-01-01T00:00:00Z',
});

describe('useRanking', () => {
  beforeEach(() => mockGetRanking.mockReset());

  it('inicia com isLoading=true e data vazio', () => {
    mockGetRanking.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useRanking());
    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('popula data e meta após sucesso', async () => {
    const item = makeItem();
    mockGetRanking.mockResolvedValue({ data: [item], meta: makeMeta() });
    const { result } = renderHook(() => useRanking());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual([item]);
    expect(result.current.meta?.total).toBe(1);
  });

  it('seta error após falha de API', async () => {
    mockGetRanking.mockRejectedValue({ message: 'Network error' });
    const { result } = renderHook(() => useRanking());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toMatchObject({ message: 'Network error' });
  });

  it('faz retry automático a cada 5 segundos após erro', async () => {
    vi.useFakeTimers();
    mockGetRanking.mockRejectedValue({ message: 'error' });
    renderHook(() => useRanking());
    await act(async () => { await Promise.resolve(); });
    expect(mockGetRanking).toHaveBeenCalledTimes(1);
    await act(async () => {
      vi.advanceTimersByTime(5000);
      await Promise.resolve();
    });
    expect(mockGetRanking).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it('refaz fetch quando page muda', async () => {
    mockGetRanking.mockResolvedValue({ data: [], meta: makeMeta() });
    const { rerender } = renderHook(
      ({ page }: { page: number }) => useRanking({ page }),
      { initialProps: { page: 1 } },
    );
    await waitFor(() => expect(mockGetRanking).toHaveBeenCalledTimes(1));
    rerender({ page: 2 });
    await waitFor(() => expect(mockGetRanking).toHaveBeenCalledTimes(2));
  });
});
```

- [ ] **Step 5.2: Executar e verificar**

```bash
cd frontend && npm test -- --run hooks/__tests__/useRanking.test.ts
```

Esperado: 5 testes passando.

- [ ] **Step 5.3: Commit**

```bash
git add frontend/hooks/__tests__/useRanking.test.ts
git commit -m "test: add useRanking hook tests"
```

---

## Task 6: Testes de `hooks/useEventStream.ts`

**Files:**
- Create: `frontend/hooks/__tests__/useEventStream.test.ts`

- [ ] **Step 6.1: Criar o arquivo de teste**

```ts
import { renderHook, act } from '@testing-library/react';
import { useEventStream } from '../useEventStream';

class MockEventSource {
  static instances: MockEventSource[] = [];
  url: string;
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  close = vi.fn();

  constructor(url: string) {
    this.url = url;
    MockEventSource.instances.push(this);
  }

  static last(): MockEventSource {
    return MockEventSource.instances[MockEventSource.instances.length - 1];
  }

  static reset() {
    MockEventSource.instances = [];
  }
}

vi.stubGlobal('EventSource', MockEventSource);

const makeStreamEvent = () => ({
  id: 'ev-1',
  entity_id: 'ent-1',
  entity_name: 'Rogue One',
  external_id: 'ext-1',
  type: 'info' as const,
  payload: {},
  created_at: '2026-01-01T00:00:00Z',
});

describe('useEventStream', () => {
  beforeEach(() => MockEventSource.reset());

  it('conecta ao endpoint SSE ao montar', () => {
    renderHook(() => useEventStream({ onEvent: vi.fn() }));
    expect(MockEventSource.instances).toHaveLength(1);
    expect(MockEventSource.last().url).toContain('/api/events/stream');
  });

  it('seta isConnected=true no onopen', () => {
    const { result } = renderHook(() => useEventStream({ onEvent: vi.fn() }));
    expect(result.current.isConnected).toBe(false);
    act(() => { MockEventSource.last().onopen?.(); });
    expect(result.current.isConnected).toBe(true);
    expect(result.current.error).toBeNull();
  });

  it('chama onEvent com objeto parseado ao receber mensagem', () => {
    const onEvent = vi.fn();
    renderHook(() => useEventStream({ onEvent }));
    const event = makeStreamEvent();
    act(() => {
      MockEventSource.last().onmessage?.({ data: JSON.stringify(event) });
    });
    expect(onEvent).toHaveBeenCalledWith(event);
  });

  it('ignora mensagem com JSON inválido sem lançar erro', () => {
    const onEvent = vi.fn();
    renderHook(() => useEventStream({ onEvent }));
    act(() => {
      MockEventSource.last().onmessage?.({ data: 'not-json' });
    });
    expect(onEvent).not.toHaveBeenCalled();
  });

  it('seta isConnected=false e error no onerror', () => {
    const { result } = renderHook(() => useEventStream({ onEvent: vi.fn() }));
    act(() => { MockEventSource.last().onopen?.(); });
    expect(result.current.isConnected).toBe(true);
    act(() => { MockEventSource.last().onerror?.(); });
    expect(result.current.isConnected).toBe(false);
    expect(result.current.error).toMatchObject({ message: 'Network error: SSE connection lost' });
  });

  it('fecha a conexão e agenda reconexão após 3 segundos no onerror', () => {
    vi.useFakeTimers();
    renderHook(() => useEventStream({ onEvent: vi.fn() }));
    const first = MockEventSource.last();
    act(() => { first.onerror?.(); });
    expect(first.close).toHaveBeenCalled();
    expect(MockEventSource.instances).toHaveLength(1);
    act(() => { vi.advanceTimersByTime(3000); });
    expect(MockEventSource.instances).toHaveLength(2);
    vi.useRealTimers();
  });

  it('fecha EventSource ao desmontar o componente', () => {
    const { unmount } = renderHook(() => useEventStream({ onEvent: vi.fn() }));
    const es = MockEventSource.last();
    unmount();
    expect(es.close).toHaveBeenCalled();
  });
});
```

- [ ] **Step 6.2: Executar e verificar**

```bash
cd frontend && npm test -- --run hooks/__tests__/useEventStream.test.ts
```

Esperado: 7 testes passando.

- [ ] **Step 6.3: Commit**

```bash
git add frontend/hooks/__tests__/useEventStream.test.ts
git commit -m "test: add useEventStream hook tests (SSE connect, onEvent, onerror, reconnect)"
```

---

## Task 7: Testes de `hooks/useEntityForm.ts`

**Files:**
- Create: `frontend/hooks/__tests__/useEntityForm.test.ts`

- [ ] **Step 7.1: Criar o arquivo de teste**

```ts
import { renderHook, act } from '@testing-library/react';
import { useEntityForm } from '../useEntityForm';
import { createEntity } from '../../lib/api/entities';

vi.mock('../../lib/api/entities', () => ({ createEntity: vi.fn(), listEntities: vi.fn() }));
const mockCreateEntity = vi.mocked(createEntity);

const makeEntity = () => ({
  id: '1',
  name: 'Rogue One',
  status: 'active' as const,
  critical_events_count: 0,
  total_events: 0,
  total_critical_events: 0,
  last_event_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
});

describe('useEntityForm', () => {
  beforeEach(() => mockCreateEntity.mockReset());

  it('inicia com name vazio e status idle', () => {
    const { result } = renderHook(() => useEntityForm(vi.fn()));
    expect(result.current.fields.name).toBe('');
    expect(result.current.status).toBe('idle');
    expect(result.current.error).toBeNull();
  });

  it('setField atualiza o valor do campo', () => {
    const { result } = renderHook(() => useEntityForm(vi.fn()));
    act(() => result.current.setField('name', 'Alliance HQ'));
    expect(result.current.fields.name).toBe('Alliance HQ');
  });

  it('não submete quando name está vazio', async () => {
    const { result } = renderHook(() => useEntityForm(vi.fn()));
    await act(async () => result.current.submit());
    expect(mockCreateEntity).not.toHaveBeenCalled();
    expect(result.current.status).toBe('idle');
  });

  it('chama createEntity com name sem espaços ao submeter', async () => {
    mockCreateEntity.mockResolvedValue(makeEntity());
    const { result } = renderHook(() => useEntityForm(vi.fn()));
    act(() => result.current.setField('name', '  Rogue One  '));
    await act(async () => result.current.submit());
    expect(mockCreateEntity).toHaveBeenCalledWith({ name: 'Rogue One' });
  });

  it('seta status=success e chama onCreated após sucesso', async () => {
    mockCreateEntity.mockResolvedValue(makeEntity());
    const onCreated = vi.fn();
    const { result } = renderHook(() => useEntityForm(onCreated));
    act(() => result.current.setField('name', 'Rogue One'));
    await act(async () => result.current.submit());
    expect(result.current.status).toBe('success');
    expect(onCreated).toHaveBeenCalledTimes(1);
  });

  it('seta status=error em falha genérica de API (5xx)', async () => {
    mockCreateEntity.mockRejectedValue({ message: 'Server error', status: 500 });
    const { result } = renderHook(() => useEntityForm(vi.fn()));
    act(() => result.current.setField('name', 'Rogue One'));
    await act(async () => result.current.submit());
    expect(result.current.status).toBe('error');
    expect(result.current.error).toMatchObject({ message: 'Server error' });
  });

  it('seta status=validation_error em resposta 422', async () => {
    mockCreateEntity.mockRejectedValue({ message: 'Validation failed', status: 422 });
    const { result } = renderHook(() => useEntityForm(vi.fn()));
    act(() => result.current.setField('name', 'Rogue One'));
    await act(async () => result.current.submit());
    expect(result.current.status).toBe('validation_error');
  });

  it('reset limpa fields, status e error', async () => {
    mockCreateEntity.mockResolvedValue(makeEntity());
    const { result } = renderHook(() => useEntityForm(vi.fn()));
    act(() => result.current.setField('name', 'Rogue One'));
    await act(async () => result.current.submit());
    act(() => result.current.reset());
    expect(result.current.fields.name).toBe('');
    expect(result.current.status).toBe('idle');
    expect(result.current.error).toBeNull();
  });
});
```

- [ ] **Step 7.2: Executar e verificar**

```bash
cd frontend && npm test -- --run hooks/__tests__/useEntityForm.test.ts
```

Esperado: 8 testes passando.

- [ ] **Step 7.3: Commit**

```bash
git add frontend/hooks/__tests__/useEntityForm.test.ts
git commit -m "test: add useEntityForm hook tests"
```

---

## Task 8: Testes de `hooks/useEventForm.ts`

**Files:**
- Create: `frontend/hooks/__tests__/useEventForm.test.ts`

- [ ] **Step 8.1: Criar o arquivo de teste**

```ts
import { renderHook, act } from '@testing-library/react';
import { useEventForm } from '../useEventForm';
import { createEvent } from '../../lib/api/events';

vi.mock('../../lib/api/events', () => ({ createEvent: vi.fn() }));
const mockCreateEvent = vi.mocked(createEvent);

const makeEvent = () => ({
  id: 'ev-1',
  entity_id: 'ent-1',
  external_id: 'ext-1',
  type: 'info' as const,
  payload: {},
  created_at: '2026-01-01T00:00:00Z',
});

describe('useEventForm', () => {
  beforeEach(() => mockCreateEvent.mockReset());

  it('inicia com campos padrão e status idle', () => {
    const { result } = renderHook(() => useEventForm());
    expect(result.current.fields.entity_id).toBe('');
    expect(result.current.fields.external_id).toBe('');
    expect(result.current.fields.type).toBe('');
    expect(result.current.fields.payload).toBe('{}');
    expect(result.current.status).toBe('idle');
    expect(result.current.error).toBeNull();
    expect(result.current.result).toBeNull();
  });

  it('não submete quando type está vazio', async () => {
    const { result } = renderHook(() => useEventForm());
    act(() => {
      result.current.setField('entity_id', 'ent-1');
      result.current.setField('external_id', 'ext-1');
    });
    await act(async () => result.current.submit());
    expect(mockCreateEvent).not.toHaveBeenCalled();
    expect(result.current.status).toBe('idle');
  });

  it('seta validation_error quando payload não é JSON válido', async () => {
    const { result } = renderHook(() => useEventForm());
    act(() => {
      result.current.setField('entity_id', 'ent-1');
      result.current.setField('external_id', 'ext-1');
      result.current.setField('type', 'info');
      result.current.setField('payload', 'not-json');
    });
    await act(async () => result.current.submit());
    expect(result.current.status).toBe('validation_error');
    expect(mockCreateEvent).not.toHaveBeenCalled();
  });

  it('seta status=success e result quando created=true', async () => {
    const event = makeEvent();
    mockCreateEvent.mockResolvedValue({ created: true, event });
    const { result } = renderHook(() => useEventForm());
    act(() => {
      result.current.setField('entity_id', 'ent-1');
      result.current.setField('external_id', 'ext-1');
      result.current.setField('type', 'info');
    });
    await act(async () => result.current.submit());
    expect(result.current.status).toBe('success');
    expect(result.current.result).toEqual({ created: true, event });
  });

  it('seta status=duplicate quando created=false (idempotência)', async () => {
    const event = makeEvent();
    mockCreateEvent.mockResolvedValue({ created: false, event });
    const { result } = renderHook(() => useEventForm());
    act(() => {
      result.current.setField('entity_id', 'ent-1');
      result.current.setField('external_id', 'ext-1');
      result.current.setField('type', 'info');
    });
    await act(async () => result.current.submit());
    expect(result.current.status).toBe('duplicate');
  });

  it('seta status=entity_suspended em resposta 409', async () => {
    mockCreateEvent.mockRejectedValue({ message: 'Entidade suspensa', status: 409 });
    const { result } = renderHook(() => useEventForm());
    act(() => {
      result.current.setField('entity_id', 'ent-1');
      result.current.setField('external_id', 'ext-1');
      result.current.setField('type', 'critical');
    });
    await act(async () => result.current.submit());
    expect(result.current.status).toBe('entity_suspended');
  });

  it('seta status=validation_error em resposta 422', async () => {
    mockCreateEvent.mockRejectedValue({ message: 'Validation error', status: 422 });
    const { result } = renderHook(() => useEventForm());
    act(() => {
      result.current.setField('entity_id', 'ent-1');
      result.current.setField('external_id', 'ext-1');
      result.current.setField('type', 'warning');
    });
    await act(async () => result.current.submit());
    expect(result.current.status).toBe('validation_error');
  });

  it('reset limpa fields, status, result e error', async () => {
    const event = makeEvent();
    mockCreateEvent.mockResolvedValue({ created: true, event });
    const { result } = renderHook(() => useEventForm());
    act(() => {
      result.current.setField('entity_id', 'ent-1');
      result.current.setField('external_id', 'ext-1');
      result.current.setField('type', 'info');
    });
    await act(async () => result.current.submit());
    act(() => result.current.reset());
    expect(result.current.fields.entity_id).toBe('');
    expect(result.current.fields.type).toBe('');
    expect(result.current.status).toBe('idle');
    expect(result.current.result).toBeNull();
    expect(result.current.error).toBeNull();
  });
});
```

- [ ] **Step 8.2: Executar e verificar**

```bash
cd frontend && npm test -- --run hooks/__tests__/useEventForm.test.ts
```

Esperado: 8 testes passando.

- [ ] **Step 8.3: Commit**

```bash
git add frontend/hooks/__tests__/useEventForm.test.ts
git commit -m "test: add useEventForm hook tests (success, duplicate, 409, 422, reset)"
```

---

## Task 9: Testes dos componentes UI puros

**Files:**
- Create: `frontend/components/ui/__tests__/StatusBadge.test.tsx`
- Create: `frontend/components/ui/__tests__/EventTypeBadge.test.tsx`
- Create: `frontend/components/ui/__tests__/AlertBadge.test.tsx`
- Create: `frontend/components/ui/__tests__/EmptyState.test.tsx`
- Create: `frontend/components/ui/__tests__/LoadingSpinner.test.tsx`
- Create: `frontend/components/ui/__tests__/ErrorMessage.test.tsx`
- Create: `frontend/components/ui/__tests__/SystemOffline.test.tsx`
- Create: `frontend/components/ui/__tests__/NavLink.test.tsx`
- Create: `frontend/components/ui/__tests__/EntitySearchSelect.test.tsx`

- [ ] **Step 9.1: Criar `StatusBadge.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react';
import { StatusBadge } from '../StatusBadge';

describe('StatusBadge', () => {
  it('renderiza "Ativo" para status active', () => {
    render(<StatusBadge status="active" />);
    expect(screen.getByText('Ativo')).toBeInTheDocument();
  });

  it('renderiza "Suspenso" para status suspended', () => {
    render(<StatusBadge status="suspended" />);
    expect(screen.getByText('Suspenso')).toBeInTheDocument();
  });
});
```

- [ ] **Step 9.2: Criar `EventTypeBadge.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react';
import { EventTypeBadge } from '../EventTypeBadge';

describe('EventTypeBadge', () => {
  it('renderiza INFO para tipo info', () => {
    render(<EventTypeBadge type="info" />);
    expect(screen.getByText('INFO')).toBeInTheDocument();
  });

  it('renderiza ALERTA para tipo warning', () => {
    render(<EventTypeBadge type="warning" />);
    expect(screen.getByText('ALERTA')).toBeInTheDocument();
  });

  it('renderiza CRÍTICO para tipo critical', () => {
    render(<EventTypeBadge type="critical" />);
    expect(screen.getByText('CRÍTICO')).toBeInTheDocument();
  });
});
```

- [ ] **Step 9.3: Criar `AlertBadge.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react';
import { AlertBadge } from '../AlertBadge';

describe('AlertBadge', () => {
  it('não renderiza nada quando ratio < 0.8', () => {
    const { container } = render(<AlertBadge count={7} limit={10} />);
    expect(container.firstChild).toBeNull();
  });

  it('renderiza badge com 80% quando ratio = 0.8', () => {
    render(<AlertBadge count={8} limit={10} />);
    expect(screen.getByText(/80%/)).toBeInTheDocument();
  });

  it('renderiza badge com 100% quando ratio = 1.0 (suspenso)', () => {
    render(<AlertBadge count={10} limit={10} />);
    expect(screen.getByText(/100%/)).toBeInTheDocument();
  });

  it('não renderiza nada quando count = 0', () => {
    const { container } = render(<AlertBadge count={0} limit={10} />);
    expect(container.firstChild).toBeNull();
  });
});
```

- [ ] **Step 9.4: Criar `EmptyState.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react';
import { EmptyState } from '../EmptyState';

describe('EmptyState', () => {
  it('renderiza a mensagem passada', () => {
    render(<EmptyState message="Nenhuma entidade encontrada." />);
    expect(screen.getByText('Nenhuma entidade encontrada.')).toBeInTheDocument();
  });
});
```

- [ ] **Step 9.5: Criar `LoadingSpinner.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react';
import { LoadingSpinner } from '../LoadingSpinner';

describe('LoadingSpinner', () => {
  it('renderiza o texto de carregamento', () => {
    render(<LoadingSpinner />);
    expect(screen.getByText('Carregando...')).toBeInTheDocument();
  });
});
```

- [ ] **Step 9.6: Criar `ErrorMessage.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react';
import { ErrorMessage } from '../ErrorMessage';

describe('ErrorMessage', () => {
  it('renderiza a mensagem de erro', () => {
    render(<ErrorMessage error={{ message: 'Algo deu errado' }} />);
    expect(screen.getByText('Algo deu errado')).toBeInTheDocument();
  });

  it('renderiza SystemOffline quando error.message contém "Network error"', () => {
    render(<ErrorMessage error={{ message: 'Network error: servidor inacessível' }} onRetry={vi.fn()} />);
    expect(screen.getByText(/Sinal perdido/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 9.7: Criar `SystemOffline.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SystemOffline } from '../SystemOffline';

describe('SystemOffline', () => {
  it('modo compact renderiza "Sinal perdido"', () => {
    render(<SystemOffline compact />);
    expect(screen.getByText(/Sinal perdido/i)).toBeInTheDocument();
  });

  it('modo full renderiza mensagem de servidor inacessível', () => {
    render(<SystemOffline />);
    expect(screen.getByText(/inacessível/i)).toBeInTheDocument();
  });

  it('botão Tentar chama onRetry quando fornecido', async () => {
    const onRetry = vi.fn();
    render(<SystemOffline compact onRetry={onRetry} />);
    await userEvent.click(screen.getByText('Tentar'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
```

- [ ] **Step 9.8: Criar `NavLink.test.tsx`**

NavLink usa `next/link` e `next/navigation` — ambos precisam de mock.

```tsx
import { render, screen } from '@testing-library/react';
import { NavLink } from '../NavLink';

vi.mock('next/link', () => ({
  default: ({
    href,
    className,
    children,
  }: {
    href: string;
    className?: string;
    children: React.ReactNode;
  }) => <a href={href} className={className}>{children}</a>,
}));

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));

import { usePathname } from 'next/navigation';
const mockUsePathname = vi.mocked(usePathname);

describe('NavLink', () => {
  it('renderiza o label corretamente', () => {
    mockUsePathname.mockReturnValue('/');
    render(<NavLink href="/dashboard" label="Monitoramento" />);
    expect(screen.getByText('Monitoramento')).toBeInTheDocument();
  });

  it('adiciona classe "current" quando pathname corresponde ao href', () => {
    mockUsePathname.mockReturnValue('/dashboard');
    render(<NavLink href="/dashboard" label="Monitoramento" />);
    expect(screen.getByText('Monitoramento').closest('a')).toHaveClass('current');
  });

  it('não adiciona classe "current" quando pathname não corresponde', () => {
    mockUsePathname.mockReturnValue('/ranking');
    render(<NavLink href="/dashboard" label="Monitoramento" />);
    expect(screen.getByText('Monitoramento').closest('a')).not.toHaveClass('current');
  });

  it('adiciona classe "current" para sub-rotas do href', () => {
    mockUsePathname.mockReturnValue('/dashboard/detail');
    render(<NavLink href="/dashboard" label="Monitoramento" />);
    expect(screen.getByText('Monitoramento').closest('a')).toHaveClass('current');
  });
});
```

- [ ] **Step 9.9: Criar `EntitySearchSelect.test.tsx`**

`EntitySearchSelect` chama `listEntities` internamente — mock necessário.

```tsx
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EntitySearchSelect } from '../EntitySearchSelect';
import { listEntities } from '../../../lib/api/entities';

vi.mock('../../../lib/api/entities', () => ({ listEntities: vi.fn() }));
const mockListEntities = vi.mocked(listEntities);

const makeEntity = (id: string, name: string) => ({
  id,
  name,
  status: 'active' as const,
  critical_events_count: 0,
  total_events: 0,
  total_critical_events: 0,
  last_event_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
});

const fakeMeta = { current_page: 1, last_page: 1, per_page: 10, total: 1 };

describe('EntitySearchSelect', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockListEntities.mockReset();
  });

  afterEach(() => vi.useRealTimers());

  it('renderiza o input de busca', () => {
    render(<EntitySearchSelect value="" onChange={vi.fn()} />);
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('exibe resultados após digitar e aguardar debounce', async () => {
    mockListEntities.mockResolvedValue({
      data: [makeEntity('1', 'Rogue One')],
      meta: fakeMeta,
    });
    render(<EntitySearchSelect value="" onChange={vi.fn()} />);
    await userEvent.type(screen.getByRole('textbox'), 'Rogue');
    await act(async () => { vi.advanceTimersByTime(300); });
    await waitFor(() => expect(screen.getByText('Rogue One')).toBeInTheDocument());
  });

  it('chama onChange com id da entidade ao selecionar', async () => {
    mockListEntities.mockResolvedValue({
      data: [makeEntity('ent-1', 'Alliance HQ')],
      meta: fakeMeta,
    });
    const onChange = vi.fn();
    render(<EntitySearchSelect value="" onChange={onChange} />);
    await userEvent.type(screen.getByRole('textbox'), 'Alliance');
    await act(async () => { vi.advanceTimersByTime(300); });
    await waitFor(() => screen.getByText('Alliance HQ'));
    await userEvent.click(screen.getByText('Alliance HQ'));
    expect(onChange).toHaveBeenCalledWith('ent-1');
  });
});
```

- [ ] **Step 9.10: Executar todos os testes de UI**

```bash
cd frontend && npm test -- --run components/ui/__tests__
```

Esperado: todos os testes de UI passando (≥18 testes).

- [ ] **Step 9.11: Commit**

```bash
git add frontend/components/ui/__tests__/
git commit -m "test: add UI component tests (StatusBadge, EventTypeBadge, AlertBadge, EmptyState, LoadingSpinner, ErrorMessage, SystemOffline, NavLink, EntitySearchSelect)"
```

---

## Task 10: Testes do feature component `EntityDashboard`

**Files:**
- Create: `frontend/components/features/__tests__/EntityDashboard.test.tsx`

`EntityDashboard` usa `useEntities`, `useEventStream` e renderiza `EntityForm` internamente. Os 3 são mockados.

- [ ] **Step 10.1: Criar o arquivo de teste**

```tsx
import { render, screen } from '@testing-library/react';
import { EntityDashboard } from '../EntityDashboard';
import { useEntities } from '../../../hooks/useEntities';
import { useEventStream } from '../../../hooks/useEventStream';

vi.mock('../../../hooks/useEntities');
vi.mock('../../../hooks/useEventStream');
vi.mock('../EntityForm', () => ({
  EntityForm: () => <div data-testid="entity-form" />,
}));

const mockUseEntities = vi.mocked(useEntities);
const mockUseEventStream = vi.mocked(useEventStream);

const makeMeta = () => ({ current_page: 1, last_page: 1, per_page: 10, total: 1 });
const makeEntity = (overrides = {}) => ({
  id: '1',
  name: 'Alliance HQ',
  status: 'active' as const,
  critical_events_count: 0,
  total_events: 5,
  total_critical_events: 0,
  last_event_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  ...overrides,
});

beforeEach(() => {
  mockUseEventStream.mockReturnValue({ isConnected: true, error: null });
});

describe('EntityDashboard', () => {
  it('exibe spinner quando isLoading=true e sem dados', () => {
    mockUseEntities.mockReturnValue({
      data: [], meta: null, isLoading: true, error: null, refetch: vi.fn(),
    });
    render(<EntityDashboard />);
    expect(screen.getByText('Carregando...')).toBeInTheDocument();
  });

  it('exibe mensagem de erro quando error está definido', () => {
    mockUseEntities.mockReturnValue({
      data: [], meta: null, isLoading: false,
      error: { message: 'Falha ao carregar entidades' }, refetch: vi.fn(),
    });
    render(<EntityDashboard />);
    expect(screen.getByText('Falha ao carregar entidades')).toBeInTheDocument();
  });

  it('renderiza nomes das entidades na tabela', () => {
    mockUseEntities.mockReturnValue({
      data: [makeEntity({ name: 'Alliance HQ' })],
      meta: makeMeta(), isLoading: false, error: null, refetch: vi.fn(),
    });
    render(<EntityDashboard />);
    expect(screen.getByText('Alliance HQ')).toBeInTheDocument();
  });

  it('exibe AlertBadge para entidade próxima do limite crítico (≥80%)', () => {
    mockUseEntities.mockReturnValue({
      data: [makeEntity({ critical_events_count: 9 })],
      meta: makeMeta(), isLoading: false, error: null, refetch: vi.fn(),
    });
    render(<EntityDashboard />);
    expect(screen.getByText(/90%/)).toBeInTheDocument();
  });

  it('renderiza o EntityForm', () => {
    mockUseEntities.mockReturnValue({
      data: [], meta: makeMeta(), isLoading: false, error: null, refetch: vi.fn(),
    });
    render(<EntityDashboard />);
    expect(screen.getByTestId('entity-form')).toBeInTheDocument();
  });
});
```

- [ ] **Step 10.2: Executar e verificar**

```bash
cd frontend && npm test -- --run components/features/__tests__/EntityDashboard.test.tsx
```

Esperado: 5 testes passando.

- [ ] **Step 10.3: Commit**

```bash
git add frontend/components/features/__tests__/EntityDashboard.test.tsx
git commit -m "test: add EntityDashboard feature tests (loading, error, data, alert)"
```

---

## Task 11: Testes do feature component `EntityForm`

**Files:**
- Create: `frontend/components/features/__tests__/EntityForm.test.tsx`

- [ ] **Step 11.1: Criar o arquivo de teste**

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EntityForm } from '../EntityForm';
import { useEntityForm } from '../../../hooks/useEntityForm';

vi.mock('../../../hooks/useEntityForm');
const mockUseEntityForm = vi.mocked(useEntityForm);

const defaultHook = (overrides = {}) => ({
  fields: { name: '' },
  setField: vi.fn(),
  submit: vi.fn(),
  status: 'idle' as const,
  error: null,
  reset: vi.fn(),
  ...overrides,
});

describe('EntityForm', () => {
  it('renderiza o campo de nome', () => {
    mockUseEntityForm.mockReturnValue(defaultHook());
    render(<EntityForm onCreated={vi.fn()} />);
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('exibe mensagem de sucesso quando status=success', () => {
    mockUseEntityForm.mockReturnValue(defaultHook({ status: 'success' }));
    render(<EntityForm onCreated={vi.fn()} />);
    expect(screen.getByText(/Entidade criada com sucesso/i)).toBeInTheDocument();
  });

  it('exibe mensagem de erro quando status=error', () => {
    mockUseEntityForm.mockReturnValue(defaultHook({
      status: 'error',
      error: { message: 'Erro interno do servidor' },
    }));
    render(<EntityForm onCreated={vi.fn()} />);
    expect(screen.getByText('Erro interno do servidor')).toBeInTheDocument();
  });

  it('chama setField ao digitar no input', async () => {
    const setField = vi.fn();
    mockUseEntityForm.mockReturnValue(defaultHook({ setField }));
    render(<EntityForm onCreated={vi.fn()} />);
    await userEvent.type(screen.getByRole('textbox'), 'A');
    expect(setField).toHaveBeenCalledWith('name', expect.any(String));
  });
});
```

- [ ] **Step 11.2: Executar e verificar**

```bash
cd frontend && npm test -- --run components/features/__tests__/EntityForm.test.tsx
```

Esperado: 4 testes passando.

- [ ] **Step 11.3: Commit**

```bash
git add frontend/components/features/__tests__/EntityForm.test.tsx
git commit -m "test: add EntityForm feature tests"
```

---

## Task 12: Testes do feature component `EventForm`

**Files:**
- Create: `frontend/components/features/__tests__/EventForm.test.tsx`

`EventForm` usa `useEventForm` e renderiza `EntitySearchSelect` internamente. Os dois são mockados.

- [ ] **Step 12.1: Criar o arquivo de teste**

```tsx
import { render, screen } from '@testing-library/react';
import { EventForm } from '../EventForm';
import { useEventForm } from '../../../hooks/useEventForm';

vi.mock('../../../hooks/useEventForm');
vi.mock('../../ui/EntitySearchSelect', () => ({
  EntitySearchSelect: ({ onChange }: { onChange: (id: string) => void }) => (
    <input data-testid="entity-select" onChange={(e) => onChange(e.target.value)} />
  ),
}));

const mockUseEventForm = vi.mocked(useEventForm);

const defaultHook = (overrides = {}) => ({
  fields: { entity_id: '', external_id: '', type: '' as const, payload: '{}' },
  setField: vi.fn(),
  submit: vi.fn(),
  status: 'idle' as const,
  result: null,
  error: null,
  reset: vi.fn(),
  ...overrides,
});

describe('EventForm', () => {
  it('renderiza os campos do formulário', () => {
    mockUseEventForm.mockReturnValue(defaultHook());
    render(<EventForm />);
    expect(screen.getByTestId('entity-select')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('unique-event-id')).toBeInTheDocument();
  });

  it('exibe mensagem de sucesso quando status=success', () => {
    mockUseEventForm.mockReturnValue(defaultHook({
      status: 'success',
      result: { created: true, event: { id: 'ev-1', entity_id: 'ent-1', external_id: 'ext-1', type: 'info', payload: {}, created_at: '2026-01-01T00:00:00Z' } },
    }));
    render(<EventForm />);
    expect(screen.getByText(/Evento registrado/i)).toBeInTheDocument();
  });

  it('exibe mensagem de idempotência quando status=duplicate', () => {
    mockUseEventForm.mockReturnValue(defaultHook({
      status: 'duplicate',
      result: { created: false, event: { id: 'ev-1', entity_id: 'ent-1', external_id: 'ext-1', type: 'info', payload: {}, created_at: '2026-01-01T00:00:00Z' } },
    }));
    render(<EventForm />);
    expect(screen.getByText(/idempotência/i)).toBeInTheDocument();
  });

  it('exibe mensagem de entidade suspensa quando status=entity_suspended', () => {
    mockUseEventForm.mockReturnValue(defaultHook({ status: 'entity_suspended' }));
    render(<EventForm />);
    expect(screen.getByText(/suspensa/i)).toBeInTheDocument();
  });

  it('exibe mensagem de erro quando status=error', () => {
    mockUseEventForm.mockReturnValue(defaultHook({
      status: 'error',
      error: { message: 'Erro inesperado' },
    }));
    render(<EventForm />);
    expect(screen.getByText('Erro inesperado')).toBeInTheDocument();
  });
});
```

- [ ] **Step 12.2: Executar e verificar**

```bash
cd frontend && npm test -- --run components/features/__tests__/EventForm.test.tsx
```

Esperado: 5 testes passando.

- [ ] **Step 12.3: Commit**

```bash
git add frontend/components/features/__tests__/EventForm.test.tsx
git commit -m "test: add EventForm feature tests (success, duplicate, entity_suspended, error)"
```

---

## Task 13: Testes do feature component `EventFeed`

**Files:**
- Create: `frontend/components/features/__tests__/EventFeed.test.tsx`

- [ ] **Step 13.1: Criar o arquivo de teste**

```tsx
import { render, screen, act } from '@testing-library/react';
import { EventFeed } from '../EventFeed';
import { useEventStream } from '../../../hooks/useEventStream';

vi.mock('../../../hooks/useEventStream');
const mockUseEventStream = vi.mocked(useEventStream);

type OnEventCallback = (event: import('contracts/events').StreamedEvent) => void;
let capturedOnEvent: OnEventCallback = () => {};

beforeEach(() => {
  mockUseEventStream.mockImplementation(({ onEvent }) => {
    capturedOnEvent = onEvent;
    return { isConnected: true, error: null };
  });
});

const makeStreamEvent = (overrides = {}) => ({
  id: 'ev-1',
  entity_id: 'ent-1',
  entity_name: 'Rogue One',
  external_id: 'ext-abc',
  type: 'info' as const,
  payload: {},
  created_at: '2026-01-01T00:00:00Z',
  ...overrides,
});

describe('EventFeed', () => {
  it('exibe "Aguardando eventos…" quando não há eventos', () => {
    render(<EventFeed />);
    expect(screen.getByText('Aguardando eventos…')).toBeInTheDocument();
  });

  it('exibe "Stream Ativo" quando isConnected=true', () => {
    render(<EventFeed />);
    expect(screen.getByText('Stream Ativo')).toBeInTheDocument();
  });

  it('exibe "Reconectando…" quando isConnected=false', () => {
    mockUseEventStream.mockReturnValue({ isConnected: false, error: null });
    render(<EventFeed />);
    expect(screen.getByText('Reconectando…')).toBeInTheDocument();
  });

  it('renderiza eventos recebidos via SSE', async () => {
    render(<EventFeed />);
    act(() => capturedOnEvent(makeStreamEvent({ entity_name: 'Rogue One', external_id: 'ext-abc' })));
    expect(screen.getByText('Rogue One')).toBeInTheDocument();
    expect(screen.getByText('ext-abc')).toBeInTheDocument();
  });

  it('exibe SystemOffline quando erro indica rede offline', () => {
    mockUseEventStream.mockReturnValue({
      isConnected: false,
      error: { message: 'Network error: SSE connection lost' },
    });
    render(<EventFeed />);
    expect(screen.getByText(/Sinal perdido/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 13.2: Executar e verificar**

```bash
cd frontend && npm test -- --run components/features/__tests__/EventFeed.test.tsx
```

Esperado: 5 testes passando.

- [ ] **Step 13.3: Commit**

```bash
git add frontend/components/features/__tests__/EventFeed.test.tsx
git commit -m "test: add EventFeed feature tests (empty state, SSE events, offline)"
```

---

## Task 14: Testes do feature component `RankingTable`

**Files:**
- Create: `frontend/components/features/__tests__/RankingTable.test.tsx`

- [ ] **Step 14.1: Criar o arquivo de teste**

```tsx
import { render, screen } from '@testing-library/react';
import { RankingTable } from '../RankingTable';
import { useRanking } from '../../../hooks/useRanking';

vi.mock('../../../hooks/useRanking');
const mockUseRanking = vi.mocked(useRanking);

const makeMeta = (overrides = {}) => ({
  current_page: 1, last_page: 1, per_page: 10, total: 1, ...overrides,
});

const makeItem = (overrides = {}) => ({
  id: '1',
  name: 'Rogue One',
  status: 'active' as const,
  critical_events_in_period: 8,
  last_event_at: '2026-01-01T00:00:00Z',
  ...overrides,
});

describe('RankingTable', () => {
  it('exibe spinner quando isLoading=true e sem dados', () => {
    mockUseRanking.mockReturnValue({
      data: [], meta: null, isLoading: true, error: null, refetch: vi.fn(),
    });
    render(<RankingTable />);
    expect(screen.getByText('Carregando...')).toBeInTheDocument();
  });

  it('exibe mensagem de erro quando error está definido', () => {
    mockUseRanking.mockReturnValue({
      data: [], meta: null, isLoading: false,
      error: { message: 'Erro ao carregar ranking' }, refetch: vi.fn(),
    });
    render(<RankingTable />);
    expect(screen.getByText('Erro ao carregar ranking')).toBeInTheDocument();
  });

  it('exibe empty state quando não há eventos críticos', () => {
    mockUseRanking.mockReturnValue({
      data: [], meta: makeMeta({ total: 0 }), isLoading: false, error: null, refetch: vi.fn(),
    });
    render(<RankingTable />);
    expect(screen.getByText(/Nenhum evento crítico/i)).toBeInTheDocument();
  });

  it('renderiza nome da entidade e contagem de eventos críticos', () => {
    mockUseRanking.mockReturnValue({
      data: [makeItem({ name: 'Rogue One', critical_events_in_period: 15 })],
      meta: makeMeta(), isLoading: false, error: null, refetch: vi.fn(),
    });
    render(<RankingTable />);
    expect(screen.getByText('Rogue One')).toBeInTheDocument();
    expect(screen.getByText('15')).toBeInTheDocument();
  });
});
```

- [ ] **Step 14.2: Executar todos os testes**

```bash
cd frontend && npm test -- --run
```

Esperado: todos os testes do projeto passando (≥70 testes).

- [ ] **Step 14.3: Verificar cobertura nas camadas lib/api e hooks**

```bash
cd frontend && npm run test:coverage
```

Esperado: cobertura de linha > 80% em `lib/api/` e `hooks/`.

- [ ] **Step 14.4: Commit final**

```bash
git add frontend/components/features/__tests__/RankingTable.test.tsx
git commit -m "test: add RankingTable feature tests"
```

---

## Critérios de conclusão

- [ ] `npm test -- --run` passa sem erros
- [ ] `npm run test:coverage` mostra > 80% de cobertura em `lib/api/` e `hooks/`
- [ ] Todos os casos listados acima implementados (≥70 testes no total)
