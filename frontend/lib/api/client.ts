import type { ApiError } from 'contracts/api';

export const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

export async function apiFetch<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${apiBase}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });
  } catch {
    throw { message: 'Network error: servidor inacessível' } as ApiError;
  }

  if (!response.ok) {
    const error: ApiError = await response
      .json()
      .catch(() => ({
        message: response.status >= 500
          ? 'Network error: servidor inacessível'
          : 'Unexpected error',
      }));
    throw { ...error, status: response.status };
  }

  return response.json() as Promise<T>;
}
