import { useQuery } from '@tanstack/react-query';
import { templeApi, healthApi } from '@/services';
import { CHIDAMBARAM_TEMPLES } from '@/features/temples/data/chidambaramTemples';
import { cacheOfflineJson, readOfflineJson } from '@/utils/storage';
import type { Temple } from '@/types/temple';

/**
 * Fetches curated temples from FastAPI (/api/v1/temples).
 * Never pretends local reference data came from a live API: exposes `isBackendOffline`.
 * Persists the latest live directory for offline access on Android & Web.
 */
export function useTemples(): {
  temples: Temple[];
  dataSource: 'live_api' | 'bundled_reference';
  isBackendOffline: boolean;
  isLoading: boolean;
  backendDatabase?: string;
} {
  const query = useQuery({
    queryKey: ['temples'],
    queryFn: async () => {
      const res = await templeApi.list({ limit: 50 });
      if (res.items.length > 0) {
        void cacheOfflineJson('temples', res.items);
      }
      return res;
    },
    staleTime: 1000 * 60 * 5,
    retry: 0,
  });

  const cachedQuery = useQuery({
    queryKey: ['temples-offline-cache'],
    queryFn: () => readOfflineJson<Temple[]>('temples'),
    staleTime: Infinity,
    enabled: query.isError,
  });

  if (query.data && query.data.items.length > 0) {
    return {
      temples: query.data.items,
      dataSource: 'live_api',
      isBackendOffline: false,
      isLoading: false,
      backendDatabase: query.data.dataSource,
    };
  }

  return {
    temples:
      cachedQuery.data && cachedQuery.data.data.length > 0
        ? cachedQuery.data.data
        : CHIDAMBARAM_TEMPLES,
    dataSource: 'bundled_reference',
    isBackendOffline: query.isError,
    isLoading: query.isLoading,
  };
}

export function useBackendHealth() {
  return useQuery({
    queryKey: ['backend-health'],
    queryFn: () => healthApi.check(),
    staleTime: 1000 * 30,
    retry: 0,
  });
}
