export type EventType = 'info' | 'warning' | 'critical';

export interface Event {
  id: string;
  entity_id: string;
  external_id: string;
  type: EventType;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface CreateEventPayload {
  entity_id: string;
  external_id: string;
  type: EventType;
  payload: Record<string, unknown>;
}

export interface StreamedEvent extends Event {
  entity_name: string;
}
