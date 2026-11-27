import {Check, ChevronDown} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {
  URAIAN_MASUKAN_OPTIONS,
  type FeedbackDetails,
  type LocationValue,
} from '../types/report';
import {LocationField} from './LocationField';

interface FeedbackSectionProps {
  idPrefix: string;
  sectionHeading: string;
  value: FeedbackDetails;
  defaultLocation: LocationValue;
  onChange: (next: FeedbackDetails) => void;
  onOpenMap: () => void;
}

export function FeedbackSection({
  idPrefix,
  sectionHeading,
  value,
  defaultLocation,
  onChange,
  onOpenMap,
}: FeedbackSectionProps) {
  const matchedIndex = URAIAN_MASUKAN_OPTIONS.indexOf(value.uraian);
  const isPresetMatch = matchedIndex !== -1;
  const [manualMode, setManualMode] = useState(!isPresetMatch);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isManualActive = manualMode || !isPresetMatch;

  useEffect(() => {
    if (!isOpen) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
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

  const triggerText = isManualActive
    ? 'Lainnya (tulis manual)'
    : `${matchedIndex + 1}. ${URAIAN_MASUKAN_OPTIONS[matchedIndex]}`;

  return (
    <div className="space-y-4 pt-4 border-t border-slate-200">
      <div className="text-sm font-semibold text-slate-900">
        {sectionHeading}
      </div>

      {/* Uraian saran atau keluhan: Pilih baru tampak pilihannya */}
      <div ref={dropdownRef} className="space-y-2 relative">
        <div className="text-sm font-medium text-slate-800">
          Uraian saran atau keluhan{' '}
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
          <span className="truncate font-medium">{triggerText}</span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 ${
              isOpen ? 'rotate-180 text-blue-700' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {!isOpen && !isManualActive && (
          <p className="text-xs leading-relaxed text-slate-600">
            {value.uraian}
          </p>
        )}

        {isOpen && (
          <div
            role="listbox"
            aria-label="Uraian saran atau keluhan"
            className="max-h-72 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg divide-y divide-slate-100"
          >
            {URAIAN_MASUKAN_OPTIONS.map((option, idx) => {
              const checked = !isManualActive && value.uraian === option;
              return (
                <button
                  key={idx}
                  type="button"
                  role="option"
                  aria-selected={checked}
                  onClick={() => {
                    setManualMode(false);
                    onChange({...value, uraian: option});
                    setIsOpen(false);
                  }}
                  className={`flex w-full items-start gap-3 p-3 text-left text-sm transition-colors ${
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
                  <span className="leading-snug">
                    <span className="font-mono text-xs font-semibold text-slate-500 mr-1.5 tabular-nums">
                      {idx + 1}.
                    </span>
                    <span className={checked ? 'font-medium text-blue-950' : ''}>
                      {option}
                    </span>
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              role="option"
              aria-selected={isManualActive}
              onClick={() => {
                setManualMode(true);
                setIsOpen(false);
              }}
              className={`flex w-full items-start gap-3 p-3 text-left text-sm transition-colors ${
                isManualActive
                  ? 'bg-blue-50/80 text-slate-900'
                  : 'bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span
                aria-hidden="true"
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                  isManualActive
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : 'border-slate-400 bg-white'
                }`}
              >
                {isManualActive && <Check className="h-3 w-3 stroke-[3]" />}
              </span>
              <span className={isManualActive ? 'font-medium text-blue-950' : ''}>
                Lainnya (tulis manual)
              </span>
            </button>
          </div>
        )}

        {isManualActive && (
          <textarea
            id={`${idPrefix}-uraian-manual`}
            rows={2}
            value={value.uraian}
            onChange={(e) => onChange({...value, uraian: e.target.value})}
            placeholder="Tulis uraian saran atau keluhan masyarakat..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
          />
        )}
      </div>

      {/* Lokasi Keluhan */}
      <LocationField
        id={`${idPrefix}-lokasi`}
        label="Lokasi keluhan"
        value={value.lokasi}
        defaultLocation={defaultLocation}
        onChange={(nextLoc) => onChange({...value, lokasi: nextLoc})}
        onOpenMap={onOpenMap}
        readOnly={true}
      />
    </div>
  );
}
