'use client';
import { useRef, useState } from 'react';
import type { CreateEventPayload, EventType } from 'contracts/events';
import type { IdempotentEventResponse, ApiError } from 'contracts/api';
import { createEvent } from '../lib/api/events';
import type { FormStatus } from '../types/form';

interface EventFormFields {
  entity_id: string;
  external_id: string;
  type: EventType | '';
  payload: string;
}

interface UseEventFormResult {
  fields: EventFormFields;
  setField: <K extends keyof EventFormFields>(key: K, value: EventFormFields[K]) => void;
  submit: () => Promise<void>;
  status: FormStatus;
  result: IdempotentEventResponse | null;
  error: ApiError | null;
  reset: () => void;
}

const defaultFields: EventFormFields = {
  entity_id: '',
  external_id: '',
  type: '',
  payload: '{}',
};

export function useEventForm(): UseEventFormResult {
  const [fields, setFields] = useState<EventFormFields>(defaultFields);
  const [status, setStatus] = useState<FormStatus>('idle');
  const [result, setResult] = useState<IdempotentEventResponse | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const submittingRef = useRef(false);

  const setField = <K extends keyof EventFormFields>(key: K, value: EventFormFields[K]) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const submit = async () => {
    if (!fields.type || submittingRef.current) return;
    submittingRef.current = true;
    setStatus('submitting');
    setError(null);

    let parsedPayload: Record<string, unknown>;
    try {
      parsedPayload = JSON.parse(fields.payload);
    } catch {
      setStatus('validation_error');
      setError({ message: 'Payload must be valid JSON.' });
      return;
    }

    try {
      const data: CreateEventPayload = {
        entity_id: fields.entity_id,
        external_id: fields.external_id,
        type: fields.type,
        payload: parsedPayload,
      };
      const res = await createEvent(data);
      setResult(res);
      setStatus(res.created ? 'success' : 'duplicate');
    } catch (err: unknown) {
      const apiError = err as ApiError & { status?: number };
      setError(apiError);
      if (apiError.status === 409) {
        setStatus('entity_suspended');
      } else if (apiError.status === 422) {
        setStatus('validation_error');
      } else {
        setStatus('error');
      }
    } finally {
      submittingRef.current = false;
    }
  };

  const reset = () => {
    setFields(defaultFields);
    setStatus('idle');
    setResult(null);
    setError(null);
    submittingRef.current = false;
  };

  return { fields, setField, submit, status, result, error, reset };
}
