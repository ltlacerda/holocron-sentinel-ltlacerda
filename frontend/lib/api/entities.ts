import type { Entity, EntityStatus } from 'contracts/entities';
import type { PaginatedResponse } from 'contracts/api';
import { apiFetch } from './client';

export async function listEntities(params: {
  page?: number;
  status?: EntityStatus;
  per_page?: number;
  sort_dir?: 'asc' | 'desc';
  search?: string;
} = {}): Promise<PaginatedResponse<Entity>> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.status) qs.set('status', params.status);
  if (params.per_page) qs.set('per_page', String(params.per_page));
  if (params.sort_dir) qs.set('sort_dir', params.sort_dir);
  if (params.search) qs.set('search', params.search);
  const query = qs.toString() ? `?${qs}` : '';
  return apiFetch(`/api/entities${query}`);
}

export async function createEntity(data: { name: string }): Promise<Entity> {
  return apiFetch('/api/entities', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}
