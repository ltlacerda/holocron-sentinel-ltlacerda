import type { RankingItem } from 'contracts/ranking';
import type { PaginatedResponse } from 'contracts/api';
import { apiFetch } from './client';

export async function getRanking(params: {
  page?: number;
  per_page?: number;
} = {}): Promise<PaginatedResponse<RankingItem>> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.per_page) qs.set('per_page', String(params.per_page));
  const query = qs.toString() ? `?${qs}` : '';
  return apiFetch(`/api/entities/ranking${query}`);
}
