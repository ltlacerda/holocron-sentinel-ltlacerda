import type { EntityStatus } from './entities';

export interface RankingItem {
  id: string;
  name: string;
  status: EntityStatus;
  critical_events_in_period: number;
  last_event_at: string | null;
}
