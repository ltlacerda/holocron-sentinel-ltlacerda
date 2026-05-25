import { render, screen, act } from '@testing-library/react';
import { EventFeed } from '../EventFeed';
import { useEventStream } from '../../../hooks/useEventStream';

vi.mock('../../../hooks/useEventStream');
vi.mock('../../../lib/utils', () => ({ mergeUniqueById: (prev: unknown[], item: unknown) => [item, ...prev] }));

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
