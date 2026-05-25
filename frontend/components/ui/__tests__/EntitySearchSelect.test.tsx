import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fireEvent } from '@testing-library/react';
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
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Rogue' } });
    // flush debounce timer + promise microtasks
    await act(async () => { await vi.runAllTimersAsync(); });
    expect(screen.getByText('Rogue One')).toBeInTheDocument();
  });

  it('chama onChange com id da entidade ao selecionar (mouseDown)', async () => {
    mockListEntities.mockResolvedValue({
      data: [makeEntity('ent-1', 'Alliance HQ')],
      meta: fakeMeta,
    });
    const onChange = vi.fn();
    render(<EntitySearchSelect value="" onChange={onChange} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Alliance' } });
    await act(async () => { await vi.runAllTimersAsync(); });
    fireEvent.mouseDown(screen.getByText('Alliance HQ'));
    expect(onChange).toHaveBeenCalledWith('ent-1', expect.objectContaining({ id: 'ent-1', name: 'Alliance HQ' }));
  });
});
