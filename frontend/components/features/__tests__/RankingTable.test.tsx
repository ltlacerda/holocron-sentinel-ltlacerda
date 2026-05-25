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
