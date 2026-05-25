'use client';
import { useEffect, useRef, useState } from 'react';
import type { Entity } from 'contracts/entities';
import { listEntities } from '../../lib/api/entities';

interface Props {
  value: string;
  onChange: (entityId: string, entity: Entity | null) => void;
  disabled?: boolean;
}

export function EntitySearchSelect({ value, onChange, disabled }: Props) {
  const [query, setQuery] = useState('');
  const [selectedName, setSelectedName] = useState('');
  const [results, setResults] = useState<Entity[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!value) {
      setSelectedName('');
      setQuery('');
    }
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        if (selectedName) setQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [selectedName]);

  const search = (q: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await listEntities({ search: q, per_page: 10 });
        setResults(res.data);
        setIsOpen(true);
      } finally {
        setIsLoading(false);
      }
    }, 300);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setQuery(q);
    setSelectedName('');
    onChange('', null);
    if (q.trim().length > 0) {
      search(q.trim());
    } else {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      setResults([]);
      setIsOpen(false);
    }
  };

  const handleFocus = () => {
    if (!value && query === '' && results.length === 0) {
      search('');
    } else if (results.length > 0) {
      setIsOpen(true);
    }
  };

  const handleSelect = (entity: Entity) => {
    onChange(entity.id, entity);
    setSelectedName(entity.name);
    setQuery('');
    setIsOpen(false);
    setResults([]);
  };

  const displayValue = selectedName || query;

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <input
        type="text"
        className="field-input"
        value={displayValue}
        onChange={handleInputChange}
        onFocus={handleFocus}
        placeholder="Buscar entidade…"
        disabled={disabled}
        autoComplete="off"
      />
      {isLoading && (
        <span style={{
          position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)',
          fontSize: '0.7rem', color: 'var(--txt-3)', fontFamily: 'var(--font-display)',
          letterSpacing: '0.06em',
        }}>
          …
        </span>
      )}
      {isOpen && results.length > 0 && (
        <ul style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 50,
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: '2px', margin: 0, padding: 0, listStyle: 'none',
          maxHeight: '220px', overflowY: 'auto',
        }}>
          {results.map((entity) => (
            <li
              key={entity.id}
              onMouseDown={() => handleSelect(entity)}
              style={{
                padding: '0.5rem 0.75rem',
                cursor: 'pointer',
                fontSize: '0.82rem',
                fontFamily: 'var(--font-data)',
                color: 'var(--txt-1)',
                borderBottom: '1px solid var(--border)',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--raised)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              {entity.name}
            </li>
          ))}
        </ul>
      )}
      {isOpen && !isLoading && results.length === 0 && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 50,
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: '2px', padding: '0.5rem 0.75rem',
          fontSize: '0.78rem', color: 'var(--txt-3)',
          fontFamily: 'var(--font-display)', letterSpacing: '0.06em',
        }}>
          Nenhuma entidade encontrada
        </div>
      )}
    </div>
  );
}
