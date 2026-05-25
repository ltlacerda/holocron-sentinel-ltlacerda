import { render, screen, fireEvent } from '@testing-library/react';
import type { Entity } from 'contracts/entities';
import { EventForm } from '../EventForm';
import { useEventForm } from '../../../hooks/useEventForm';

vi.mock('../../../hooks/useEventForm');

const mockEntitySearchSelect = vi.fn();
vi.mock('../../ui/EntitySearchSelect', () => ({
  EntitySearchSelect: (props: any) => mockEntitySearchSelect(props),
}));

const mockUseEventForm = vi.mocked(useEventForm);

const makeEvent = () => ({
  id: 'ev-1',
  entity_id: 'ent-1',
  external_id: 'ext-1',
  type: 'info' as const,
  payload: {},
  created_at: '2026-01-01T00:00:00Z',
});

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

beforeEach(() => {
  mockEntitySearchSelect.mockImplementation(
    ({ onChange }: { onChange: (id: string, entity: Entity | null) => void }) => (
      <input data-testid="entity-select" onChange={(e) => onChange(e.target.value, null)} />
    )
  );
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
      result: { created: true, event: makeEvent() },
    }));
    render(<EventForm />);
    expect(screen.getByText(/Evento registrado/i)).toBeInTheDocument();
  });

  it('exibe mensagem de idempotência quando status=duplicate', () => {
    mockUseEventForm.mockReturnValue(defaultHook({
      status: 'duplicate',
      result: { created: false, event: makeEvent() },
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

  it('exibe aviso inline quando entidade selecionada está suspensa', () => {
    const suspendedEntity: Entity = {
      id: 'ent-2', name: 'Suspended Base', status: 'suspended',
      critical_events_count: 10, total_events: 15, total_critical_events: 10,
      last_event_at: null, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
    };
    mockUseEventForm.mockReturnValue(defaultHook());
    mockEntitySearchSelect.mockImplementationOnce(
      ({ onChange }: { onChange: (id: string, entity: Entity | null) => void }) => (
        <button data-testid="select-suspended" onClick={() => onChange('ent-2', suspendedEntity)}>
          Selecionar
        </button>
      )
    );
    render(<EventForm />);
    fireEvent.click(screen.getByTestId('select-suspended'));
    expect(screen.getByText(/Entidade suspensa — eventos serão rejeitados/i)).toBeInTheDocument();
  });
});
