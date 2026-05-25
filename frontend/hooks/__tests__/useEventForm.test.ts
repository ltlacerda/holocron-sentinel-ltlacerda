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
  beforeEach(() => { vi.useFakeTimers(); mockCreateEvent.mockReset(); });
  afterEach(() => { vi.useRealTimers(); mockCreateEvent.mockReset(); });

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
    await act(async () => result.current.setField('entity_id', 'ent-1'));
    await act(async () => result.current.setField('external_id', 'ext-1'));
    await act(async () => result.current.submit());
    expect(mockCreateEvent).not.toHaveBeenCalled();
    expect(result.current.status).toBe('idle');
  });

  it('seta validation_error quando payload não é JSON válido', async () => {
    const { result } = renderHook(() => useEventForm());
    await act(async () => result.current.setField('entity_id', 'ent-1'));
    await act(async () => result.current.setField('external_id', 'ext-1'));
    await act(async () => result.current.setField('type', 'info'));
    await act(async () => result.current.setField('payload', 'not-json'));
    await act(async () => result.current.submit());
    expect(result.current.status).toBe('validation_error');
    expect(mockCreateEvent).not.toHaveBeenCalled();
  });

  it('seta status=success e result quando created=true', async () => {
    const event = makeEvent();
    mockCreateEvent.mockResolvedValue({ created: true, event });
    const { result } = renderHook(() => useEventForm());
    await act(async () => result.current.setField('entity_id', 'ent-1'));
    await act(async () => result.current.setField('external_id', 'ext-1'));
    await act(async () => result.current.setField('type', 'info'));
    await act(async () => result.current.submit());
    expect(result.current.status).toBe('success');
    expect(result.current.result).toEqual({ created: true, event });
  });

  it('seta status=duplicate quando created=false (idempotência)', async () => {
    const event = makeEvent();
    mockCreateEvent.mockResolvedValue({ created: false, event });
    const { result } = renderHook(() => useEventForm());
    await act(async () => result.current.setField('entity_id', 'ent-1'));
    await act(async () => result.current.setField('external_id', 'ext-1'));
    await act(async () => result.current.setField('type', 'info'));
    await act(async () => result.current.submit());
    expect(result.current.status).toBe('duplicate');
  });

  it('seta status=entity_suspended em resposta 409', async () => {
    mockCreateEvent.mockImplementation(async () => { throw { message: 'Entidade suspensa', status: 409 }; });
    const { result } = renderHook(() => useEventForm());
    await act(async () => result.current.setField('entity_id', 'ent-1'));
    await act(async () => result.current.setField('external_id', 'ext-1'));
    await act(async () => result.current.setField('type', 'critical'));
    await act(async () => result.current.submit());
    expect(result.current.status).toBe('entity_suspended');
  });

  it('seta status=validation_error em resposta 422', async () => {
    mockCreateEvent.mockImplementation(async () => { throw { message: 'Validation error', status: 422 }; });
    const { result } = renderHook(() => useEventForm());
    await act(async () => result.current.setField('entity_id', 'ent-1'));
    await act(async () => result.current.setField('external_id', 'ext-1'));
    await act(async () => result.current.setField('type', 'warning'));
    await act(async () => result.current.submit());
    expect(result.current.status).toBe('validation_error');
  });

  it('seta status=error em resposta inesperada (ex: 500)', async () => {
    mockCreateEvent.mockImplementation(async () => { throw { message: 'Internal Server Error', status: 500 }; });
    const { result } = renderHook(() => useEventForm());
    await act(async () => result.current.setField('entity_id', 'ent-1'));
    await act(async () => result.current.setField('external_id', 'ext-1'));
    await act(async () => result.current.setField('type', 'info'));
    await act(async () => result.current.submit());
    expect(result.current.status).toBe('error');
    expect(result.current.error).toEqual({ message: 'Internal Server Error', status: 500 });
  });

  it('reset limpa fields, status, result e error', async () => {
    const event = makeEvent();
    mockCreateEvent.mockResolvedValue({ created: true, event });
    const { result } = renderHook(() => useEventForm());
    await act(async () => result.current.setField('entity_id', 'ent-1'));
    await act(async () => result.current.setField('external_id', 'ext-1'));
    await act(async () => result.current.setField('type', 'info'));
    await act(async () => result.current.submit());
    await act(async () => result.current.reset());
    expect(result.current.fields.entity_id).toBe('');
    expect(result.current.fields.external_id).toBe('');
    expect(result.current.fields.type).toBe('');
    expect(result.current.fields.payload).toBe('{}');
    expect(result.current.status).toBe('idle');
    expect(result.current.result).toBeNull();
    expect(result.current.error).toBeNull();
  });
});
