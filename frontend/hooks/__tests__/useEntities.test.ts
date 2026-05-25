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
  beforeEach(() => {
    vi.useRealTimers();
    mockListEntities.mockReset();
  });

  afterEach(() => vi.useRealTimers());

  it('inicia com isLoading=true e data vazio', async () => {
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
    const apiError = { message: 'Server error' };
    mockListEntities.mockImplementation(() => Promise.reject(apiError));
    const { result } = renderHook(() => useEntities());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toMatchObject({ message: 'Server error' });
    expect(result.current.data).toEqual([]);
  });

  it('faz retry automático a cada 5 segundos após erro', async () => {
    vi.useFakeTimers();
    const apiError = { message: 'error' };
    mockListEntities.mockImplementation(() => Promise.reject(apiError));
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
    await act(async () => { result.current.refetch(); });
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
