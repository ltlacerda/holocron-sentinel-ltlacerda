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
  afterEach(() => vi.useRealTimers());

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
