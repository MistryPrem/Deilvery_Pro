import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import type { BaseSelectFieldProps } from '@shared/components/customs/types';

export function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  error,
  helperText,
  required = false,
  disabled = false,
  searchable = false,
}: BaseSelectFieldProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const selected = options.find((o) => o.value === value);
  const filtered = searchable && query.trim()
    ? options.filter((o) =>
        o.label.toLowerCase().includes(query.toLowerCase()) ||
        (o.subtitle?.toLowerCase().includes(query.toLowerCase()) ?? false))
    : options;

  return (
    <div className="dp-field" ref={containerRef} style={{ position: 'relative' }}>
      {label && (
        <label className="dp-field-label" htmlFor={id}>
          {label}
          {required && <span className="dp-required"> *</span>}
        </label>
      )}
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={Boolean(error)}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
        }}
        className={`dp-select-trigger ${error ? 'dp-input-error' : ''} ${disabled ? 'dp-input-disabled' : ''}`}
      >
        <span className={selected ? '' : 'dp-placeholder'}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown size={16} className={`dp-chevron ${open ? 'dp-chevron-open' : ''}`} />
      </button>

      {open && (
        <div className="dp-popover dp-select-menu" role="listbox">
          {searchable && (
            <div className="dp-select-search">
              <Search size={14} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter options..."
                autoFocus
              />
            </div>
          )}
          <div className="dp-select-list">
            {filtered.length === 0 ? (
              <div className="dp-select-empty">No matching options</div>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    className={`dp-select-option ${isSelected ? 'dp-select-option-active' : ''}`}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                      setQuery('');
                    }}
                  >
                    <div className="dp-select-option-text">
                      <span>{opt.label}</span>
                      {opt.subtitle && <small>{opt.subtitle}</small>}
                    </div>
                    {isSelected && <Check size={14} />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {error ? (
        <span className="dp-field-error">{error}</span>
      ) : helperText ? (
        <span className="dp-field-helper">{helperText}</span>
      ) : null}
    </div>
  );
}
