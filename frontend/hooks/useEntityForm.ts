'use client';
import { useEffect, useRef, useState } from 'react';
import type { ApiError } from 'contracts/api';
import { createEntity } from '../lib/api/entities';
import type { FormStatus } from '../types/form';

interface EntityFormFields {
  name: string;
}

interface UseEntityFormResult {
  fields: EntityFormFields;
  setField: <K extends keyof EntityFormFields>(key: K, value: EntityFormFields[K]) => void;
  submit: () => Promise<void>;
  status: FormStatus;
  error: ApiError | null;
  reset: () => void;
}

const defaultFields: EntityFormFields = { name: '' };

export function useEntityForm(onCreated: () => void): UseEntityFormResult {
  const [fields, setFields] = useState<EntityFormFields>(defaultFields);
  const [status, setStatus] = useState<FormStatus>('idle');
  const [error, setError] = useState<ApiError | null>(null);
  const submittingRef = useRef(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setField = <K extends keyof EntityFormFields>(key: K, value: EntityFormFields[K]) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const submit = async () => {
    if (!fields.name.trim() || submittingRef.current) return;
    submittingRef.current = true;
    setStatus('submitting');
    setError(null);

    try {
      await createEntity({ name: fields.name.trim() });
      setStatus('success');
      onCreated();
      resetTimerRef.current = setTimeout(reset, 2000);
    } catch (err: unknown) {
      const apiError = err as ApiError & { status?: number };
      setError(apiError);
      setStatus(apiError.status === 422 ? 'validation_error' : 'error');
    } finally {
      submittingRef.current = false;
    }
  };

  const reset = () => {
    setFields(defaultFields);
    setStatus('idle');
    setError(null);
    submittingRef.current = false;
  };

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  return { fields, setField, submit, status, error, reset };
}
