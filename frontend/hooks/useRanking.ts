'use client';
import { useCallback, useEffect, useState } from 'react';
import type { RankingItem } from 'contracts/ranking';
import type { PaginatedResponse, ApiError } from 'contracts/api';
import { getRanking } from '../lib/api/ranking';

interface UseRankingResult {
  data: RankingItem[];
  meta: PaginatedResponse<RankingItem>['meta'] | null;
  isLoading: boolean;
  error: ApiError | null;
  refetch: () => void;
}

export function useRanking(params: { page?: number; per_page?: number } = {}): UseRankingResult {
  const [data, setData] = useState<RankingItem[]>([]);
  const [meta, setMeta] = useState<PaginatedResponse<RankingItem>['meta'] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const fetch = useCallback(() => {
    setIsLoading(true);
    setError(null);
    getRanking({ page: params.page, per_page: params.per_page })
      .then((res) => {
        setData(res.data);
        setMeta(res.meta);
      })
      .catch((err: ApiError) => setError(err))
      .finally(() => setIsLoading(false));
  }, [params.page, params.per_page]);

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
