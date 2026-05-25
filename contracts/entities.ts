export type EntityStatus = 'active' | 'suspended';

export interface Entity {
  id: string;
  name: string;
  status: EntityStatus;
  critical_events_count: number;
  total_events: number;
  total_critical_events: number;
  last_event_at: string | null;
  created_at: string;
  updated_at: string;
}
