import type { CreateEventPayload } from 'contracts/events';
import type { IdempotentEventResponse } from 'contracts/api';
import { apiFetch } from './client';

export async function createEvent(
  data: CreateEventPayload,
): Promise<IdempotentEventResponse> {
  return apiFetch('/api/events', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}
