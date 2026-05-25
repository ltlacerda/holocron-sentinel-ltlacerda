import { getRanking } from '../ranking';
import { apiFetch } from '../client';

vi.mock('../client', () => ({ apiFetch: vi.fn() }));
const mockApiFetch = vi.mocked(apiFetch);

const fakeMeta = { current_page: 1, last_page: 1, per_page: 10, total: 0 };

describe('getRanking', () => {
  beforeEach(() => mockApiFetch.mockReset());

  it('chama /api/entities/ranking sem params', async () => {
    mockApiFetch.mockResolvedValue({ data: [], meta: fakeMeta });
    await getRanking();
    expect(mockApiFetch).toHaveBeenCalledWith('/api/entities/ranking');
  });

  it('serializa page e per_page', async () => {
    mockApiFetch.mockResolvedValue({ data: [], meta: fakeMeta });
    await getRanking({ page: 3, per_page: 20 });
    const url = mockApiFetch.mock.calls[0][0] as string;
    expect(url).toContain('page=3');
    expect(url).toContain('per_page=20');
  });
});
