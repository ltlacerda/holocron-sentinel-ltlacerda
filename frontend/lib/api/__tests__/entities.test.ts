import { listEntities, createEntity } from '../entities';
import { apiFetch } from '../client';

vi.mock('../client', () => ({ apiFetch: vi.fn() }));
const mockApiFetch = vi.mocked(apiFetch);

const fakeMeta = { current_page: 1, last_page: 1, per_page: 10, total: 0 };

describe('listEntities', () => {
  beforeEach(() => mockApiFetch.mockReset());

  it('chama /api/entities sem query string quando sem params', async () => {
    mockApiFetch.mockResolvedValue({ data: [], meta: fakeMeta });
    await listEntities();
    expect(mockApiFetch).toHaveBeenCalledWith('/api/entities');
  });

  it('serializa filtro status', async () => {
    mockApiFetch.mockResolvedValue({ data: [], meta: fakeMeta });
    await listEntities({ status: 'active' });
    expect(mockApiFetch).toHaveBeenCalledWith(
      expect.stringContaining('status=active'),
    );
  });

  it('serializa page e per_page', async () => {
    mockApiFetch.mockResolvedValue({ data: [], meta: fakeMeta });
    await listEntities({ page: 2, per_page: 5 });
    const url = mockApiFetch.mock.calls[0][0] as string;
    expect(url).toContain('page=2');
    expect(url).toContain('per_page=5');
  });

  it('serializa sort_dir', async () => {
    mockApiFetch.mockResolvedValue({ data: [], meta: fakeMeta });
    await listEntities({ sort_dir: 'asc' });
    expect(mockApiFetch).toHaveBeenCalledWith(
      expect.stringContaining('sort_dir=asc'),
    );
  });

  it('serializa search', async () => {
    mockApiFetch.mockResolvedValue({ data: [], meta: fakeMeta });
    await listEntities({ search: 'rogue' });
    expect(mockApiFetch).toHaveBeenCalledWith(
      expect.stringContaining('search=rogue'),
    );
  });
});

describe('createEntity', () => {
  beforeEach(() => mockApiFetch.mockReset());

  it('faz POST em /api/entities com name no body', async () => {
    const entity = { id: '1', name: 'Rogue One', status: 'active' };
    mockApiFetch.mockResolvedValue(entity);
    const result = await createEntity({ name: 'Rogue One' });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/api/entities',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ name: 'Rogue One' }),
      }),
    );
    expect(result).toEqual(entity);
  });
});
