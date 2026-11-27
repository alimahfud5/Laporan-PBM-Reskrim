import {ExternalLink, MapPin, RotateCcw} from 'lucide-react';
import type {LocationValue} from '../types/report';
import {DEFAULT_LOCATION_LABEL} from '../types/report';

interface LocationFieldProps {
  id: string;
  label: string;
  value: LocationValue;
  defaultLocation: LocationValue;
  onChange: (next: LocationValue) => void;
  onOpenMap: () => void;
  placeholder?: string;
}

export function LocationField({
  id,
  label,
  value,
  defaultLocation,
  onChange,
  onOpenMap,
  placeholder = 'Nama tempat, nama jalan...',
}: LocationFieldProps) {
  const isDefault =
    value.label.trim() === defaultLocation.label.trim() &&
    value.lat === defaultLocation.lat &&
    value.lng === defaultLocation.lng;

  const hasCoords = value.lat !== null && value.lng !== null;
  const externalMapUrl = hasCoords
    ? `https://www.google.com/maps?q=${value.lat!.toFixed(6)},${value.lng!.toFixed(6)}`
    : null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-slate-800">
          {label}
        </label>
        {!isDefault && (
          <button
            type="button"
            onClick={() => onChange({...defaultLocation})}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset ke {DEFAULT_LOCATION_LABEL}
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          id={id}
          type="text"
          value={value.label}
          onChange={(e) =>
            onChange({
              ...value,
              label: e.target.value,
            })
          }
          placeholder={placeholder}
          className="flex-1 min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
        />
        <button
          type="button"
          onClick={onOpenMap}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 hover:border-slate-400 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <MapPin className="h-4 w-4 text-blue-700" aria-hidden="true" />
          Buka Map
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
        {value.address ? (
          <span className="truncate max-w-full">{value.address}</span>
        ) : (
          <span>Default: {DEFAULT_LOCATION_LABEL}</span>
        )}
        {hasCoords && (
          <>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {value.lat!.toFixed(5)}, {value.lng!.toFixed(5)}
            </span>
          </>
        )}
        {externalMapUrl && (
          <>
            <span aria-hidden="true">·</span>
            <a
              href={externalMapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-blue-700 hover:underline whitespace-nowrap"
            >
              Lihat Maps
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </>
        )}
      </div>
    </div>
  );
}
