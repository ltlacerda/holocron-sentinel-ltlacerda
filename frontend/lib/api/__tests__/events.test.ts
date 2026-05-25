import { createEvent } from '../events';
import { apiFetch } from '../client';

vi.mock('../client', () => ({ apiFetch: vi.fn() }));
const mockApiFetch = vi.mocked(apiFetch);

describe('createEvent', () => {
  beforeEach(() => mockApiFetch.mockReset());

  it('faz POST em /api/events com payload completo', async () => {
    const response = { created: true, event: { id: 'ev-1' } };
    mockApiFetch.mockResolvedValue(response);
    const payload = {
      entity_id: 'ent-1',
      external_id: 'ext-1',
      type: 'info' as const,
      payload: { key: 'value' },
    };
    const result = await createEvent(payload);
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/api/events',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    );
    expect(result).toEqual(response);
  });

  it('repassa resposta idempotente (created: false) sem transformar o body', async () => {
    const response = { created: false, event: { id: 'ev-1' } };
    mockApiFetch.mockResolvedValue(response);
    const payload = { entity_id: 'ent-1', external_id: 'ext-1', type: 'info' as const, payload: {} };
    const result = await createEvent(payload);
    expect(result.created).toBe(false);
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/api/events',
      expect.objectContaining({ method: 'POST', body: JSON.stringify(payload) }),
    );
  });
});
