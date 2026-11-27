import {Check, ChevronDown} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import type {PatroliRuteJalurOption} from '../types/report';

interface RouteDropdownSelectorProps {
  label: string;
  options: PatroliRuteJalurOption[];
  selectedId: string;
  onChange: (id: string) => void;
}

export function RouteDropdownSelector({
  label,
  options,
  selectedId,
  onChange,
}: RouteDropdownSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.id === selectedId);

  useEffect(() => {
    if (!isOpen) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="space-y-2 relative">
      <div className="text-sm font-medium text-slate-800">
        {label}{' '}
        <span className="font-normal text-slate-500">(Pilih salah satu)</span>
      </div>

      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-3 min-h-[44px] rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
          isOpen
            ? 'border-blue-600 bg-blue-50/40 text-slate-900 ring-2 ring-blue-600/15'
            : 'border-slate-300 bg-white text-slate-900 hover:border-slate-400'
        }`}
      >
        <span className="font-medium truncate">
          {selectedOption ? selectedOption.label : 'Pilih rute patroli...'}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-blue-700' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {selectedOption && !isOpen && (
        <p className="text-xs leading-relaxed text-slate-600">
          {selectedOption.jalur}
        </p>
      )}

      {isOpen && (
        <div
          role="listbox"
          aria-label={label}
          className="rounded-lg border border-slate-200 bg-white shadow-lg divide-y divide-slate-100 overflow-hidden"
        >
          {options.map((rute) => {
            const checked = rute.id === selectedId;
            return (
              <button
                key={rute.id}
                type="button"
                role="option"
                aria-selected={checked}
                onClick={() => {
                  onChange(rute.id);
                  setIsOpen(false);
                }}
                className={`flex w-full items-start gap-3 p-3.5 text-left text-sm transition-colors ${
                  checked
                    ? 'bg-blue-50/80 text-slate-900'
                    : 'bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                    checked
                      ? 'border-blue-700 bg-blue-700 text-white'
                      : 'border-slate-400 bg-white'
                  }`}
                >
                  {checked && <Check className="h-3 w-3 stroke-[3]" />}
                </span>
                <div className="min-w-0 space-y-1">
                  <div
                    className={`font-semibold ${
                      checked ? 'text-blue-950' : 'text-slate-900'
                    }`}
                  >
                    {rute.label}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {rute.jalur}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
