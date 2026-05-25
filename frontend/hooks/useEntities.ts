'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Entity, EntityStatus } from 'contracts/entities';
import type { PaginatedResponse, ApiError } from 'contracts/api';
import { listEntities } from '../lib/api/entities';

interface UseEntitiesResult {
  data: Entity[];
  meta: PaginatedResponse<Entity>['meta'] | null;
  isLoading: boolean;
  error: ApiError | null;
  refetch: () => void;
}

export function useEntities(filters: {
  status?: EntityStatus;
  page?: number;
  per_page?: number;
  sort_dir?: 'asc' | 'desc';
} = {}): UseEntitiesResult {
  const [data, setData] = useState<Entity[]>([]);
  const [meta, setMeta] = useState<PaginatedResponse<Entity>['meta'] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const fetch = useCallback(() => {
    setIsLoading(true);
    setError(null);
    listEntities(filters)
      .then((res) => {
        setData(res.data);
        setMeta(res.meta);
      })
      .catch((err: ApiError) => setError(err))
      .finally(() => setIsLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.status, filters.page, filters.per_page, filters.sort_dir]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetch();
  }, [fetch]);

  useEffect(() => {
    if (!error) return;
    const timer = setInterval(fetch, 5000);
    return () => clearInterval(timer);
  }, [error, fetch]);

  return { data, meta, isLoading, error, refetch: fetch };
}
