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
  beforeEach(() => { vi.useFakeTimers(); mockCreateEntity.mockReset(); });
  afterEach(() => { vi.useRealTimers(); mockCreateEntity.mockReset(); });

  it('inicia com name vazio e status idle', () => {
    const { result } = renderHook(() => useEntityForm(vi.fn()));
    expect(result.current.fields.name).toBe('');
    expect(result.current.status).toBe('idle');
    expect(result.current.error).toBeNull();
  });

  it('setField atualiza o valor do campo', async () => {
    const { result } = renderHook(() => useEntityForm(vi.fn()));
    await act(async () => result.current.setField('name', 'Alliance HQ'));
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
    await act(async () => result.current.setField('name', '  Rogue One  '));
    await act(async () => result.current.submit());
    expect(mockCreateEntity).toHaveBeenCalledWith({ name: 'Rogue One' });
  });

  it('seta status=success e chama onCreated após sucesso', async () => {
    mockCreateEntity.mockResolvedValue(makeEntity());
    const onCreated = vi.fn();
    const { result } = renderHook(() => useEntityForm(onCreated));
    await act(async () => result.current.setField('name', 'Rogue One'));
    await act(async () => result.current.submit());
    expect(result.current.status).toBe('success');
    expect(onCreated).toHaveBeenCalledTimes(1);
  });

  it('seta status=error em falha genérica de API (5xx)', async () => {
    mockCreateEntity.mockImplementation(async () => { throw { message: 'Server error', status: 500 }; });
    const { result } = renderHook(() => useEntityForm(vi.fn()));
    await act(async () => result.current.setField('name', 'Rogue One'));
    await act(async () => result.current.submit());
    expect(result.current.status).toBe('error');
    expect(result.current.error).toMatchObject({ message: 'Server error' });
  });

  it('seta status=validation_error em resposta 422', async () => {
    mockCreateEntity.mockImplementation(async () => { throw { message: 'Validation failed', status: 422 }; });
    const { result } = renderHook(() => useEntityForm(vi.fn()));
    await act(async () => result.current.setField('name', 'Rogue One'));
    await act(async () => result.current.submit());
    expect(result.current.status).toBe('validation_error');
  });

  it('reset limpa fields, status e error', async () => {
    mockCreateEntity.mockResolvedValue(makeEntity());
    const { result } = renderHook(() => useEntityForm(vi.fn()));
    await act(async () => result.current.setField('name', 'Rogue One'));
    await act(async () => result.current.submit());
    await act(async () => result.current.reset());
    expect(result.current.fields.name).toBe('');
    expect(result.current.status).toBe('idle');
    expect(result.current.error).toBeNull();
  });
});
