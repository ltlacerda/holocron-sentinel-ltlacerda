import { apiFetch } from '../client';

function makeResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  } as Response;
}

describe('apiFetch', () => {
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockFetch = vi.fn();
    vi.stubGlobal('fetch', mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('retorna JSON parseado em resposta 200', async () => {
    mockFetch.mockResolvedValue(makeResponse({ id: '1' }));
    const result = await apiFetch('/api/test');
    expect(result).toEqual({ id: '1' });
  });

  it('envia Content-Type: application/json', async () => {
    mockFetch.mockResolvedValue(makeResponse({}));
    await apiFetch('/api/test');
    expect(mockFetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      }),
    );
  });

  it('lança erro de rede quando fetch rejeita', async () => {
    mockFetch.mockRejectedValue(new Error('network down'));
    await expect(apiFetch('/api/test')).rejects.toMatchObject({
      message: 'Network error: servidor inacessível',
    });
  });

  it('lança ApiError com status em resposta 4xx', async () => {
    mockFetch.mockResolvedValue(makeResponse({ message: 'Not found' }, 404));
    await expect(apiFetch('/api/test')).rejects.toMatchObject({
      message: 'Not found',
      status: 404,
    });
  });

  it('lança "servidor inacessível" em resposta 5xx com JSON inacessível', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.reject(new Error('no body')),
    } as unknown as Response);
    await expect(apiFetch('/api/test')).rejects.toMatchObject({
      message: 'Network error: servidor inacessível',
      status: 500,
    });
  });

  it('lança "Unexpected error" quando body 4xx não é JSON válido', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 422,
      json: () => Promise.reject(new Error('invalid json')),
    } as unknown as Response);
    await expect(apiFetch('/api/test')).rejects.toMatchObject({
      message: 'Unexpected error',
    });
  });

  it('propaga body do servidor em resposta 5xx com JSON válido', async () => {
    mockFetch.mockResolvedValue(makeResponse({ message: 'Internal failure' }, 500));
    await expect(apiFetch('/api/test')).rejects.toMatchObject({
      message: 'Internal failure',
      status: 500,
    });
  });

  it('preserva Content-Type com headers customizados', async () => {
    mockFetch.mockResolvedValue(makeResponse({}));
    await apiFetch('/api/test', { headers: { 'X-Custom': 'value' } });
    expect(mockFetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
          'X-Custom': 'value',
        }),
      }),
    );
  });
});
