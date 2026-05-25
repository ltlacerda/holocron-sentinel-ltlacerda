export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface ApiError {
  message: string;
  errors?: Record<string, string[]>;
}

export type IdempotentEventResponse =
  | { created: true; event: import('./events').Event }
  | { created: false; event: import('./events').Event };
