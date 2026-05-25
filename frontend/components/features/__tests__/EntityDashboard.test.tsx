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
