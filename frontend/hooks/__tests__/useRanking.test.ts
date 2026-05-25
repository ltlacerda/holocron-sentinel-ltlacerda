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
  beforeEach(() => {
    vi.useRealTimers();
    mockGetRanking.mockReset();
  });

  afterEach(() => vi.useRealTimers());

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
    const apiError = { message: 'Network error' };
    mockGetRanking.mockImplementation(() => Promise.reject(apiError));
    const { result } = renderHook(() => useRanking());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toMatchObject({ message: 'Network error' });
  });

  it('faz retry automático a cada 5 segundos após erro', async () => {
    vi.useFakeTimers();
    const apiError = { message: 'error' };
    mockGetRanking.mockImplementation(() => Promise.reject(apiError));
    renderHook(() => useRanking());
    await act(async () => { await Promise.resolve(); });
    expect(mockGetRanking).toHaveBeenCalledTimes(1);
    await act(async () => {
      vi.advanceTimersByTime(5000);
      await Promise.resolve();
    });
    expect(mockGetRanking).toHaveBeenCalledTimes(2);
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
