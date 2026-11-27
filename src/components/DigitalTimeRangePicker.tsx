import {Clock} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {formatWibTime} from '../utils/whatsappFormatter';

interface DigitalTimeRangePickerProps {
  label: string;
  startTime: string;
  endTime: string;
  onChangeStart: (value: string) => void;
  onChangeEnd: (value: string) => void;
  presets?: Array<{label: string; start: string; end: string}>;
  hint?: string;
}

const HOURS = Array.from({length: 24}, (_, i) => String(i).padStart(2, '0'));
const MINUTES_STEP_5 = [
  '00',
  '05',
  '10',
  '15',
  '20',
  '25',
  '30',
  '35',
  '40',
  '45',
  '50',
  '55',
];

function parseTime(value: string): {hh: string; mm: string} {
  const [rawH = '00', rawM = '00'] = (value || '00:00').split(':');
  const h = Math.min(23, Math.max(0, Number.parseInt(rawH, 10) || 0));
  const m = Math.min(59, Math.max(0, Number.parseInt(rawM, 10) || 0));
  return {
    hh: String(h).padStart(2, '0'),
    mm: String(m).padStart(2, '0'),
  };
}

export function DigitalTimeRangePicker({
  label,
  startTime,
  endTime,
  onChangeStart,
  onChangeEnd,
  presets,
  hint,
}: DigitalTimeRangePickerProps) {
  const [activeSlot, setActiveSlot] = useState<'start' | 'end' | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeSlot) return;
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setActiveSlot(null);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [activeSlot]);

  const currentVal = activeSlot === 'start' ? startTime : endTime;
  const {hh, mm} = parseTime(currentVal);

  const updateCurrent = (newH: string, newM: string) => {
    const next = `${newH}:${newM}`;
    if (activeSlot === 'start') {
      onChangeStart(next);
    } else if (activeSlot === 'end') {
      onChangeEnd(next);
    }
  };

  const adjustMinute = (delta: number) => {
    const curMin = Number.parseInt(mm, 10);
    const nextMin = (curMin + delta + 60) % 60;
    updateCurrent(hh, String(nextMin).padStart(2, '0'));
  };

  return (
    <div ref={containerRef} className="space-y-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label className="text-sm font-medium text-slate-800">{label}</label>
        <span className="font-mono text-xs text-slate-500 tabular-nums">
          {formatWibTime(startTime)} s.d {formatWibTime(endTime)} Wib
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2.5">
        <button
          type="button"
          onClick={() =>
            setActiveSlot(activeSlot === 'start' ? null : 'start')
          }
          className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 min-h-[44px] text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
            activeSlot === 'start'
              ? 'border-blue-600 bg-blue-50/60 text-slate-900'
              : 'border-slate-300 bg-white text-slate-900 hover:border-slate-400'
          }`}
        >
          <span className="text-xs text-slate-500">Mulai</span>
          <span className="flex items-center gap-2 font-mono text-base font-semibold tracking-tight tabular-nums">
            {formatWibTime(startTime)}
            <span className="text-xs font-normal text-slate-500">WIB</span>
            <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </span>
        </button>

        <span className="text-center text-xs font-medium text-slate-500 px-1">
          s.d
        </span>

        <button
          type="button"
          onClick={() => setActiveSlot(activeSlot === 'end' ? null : 'end')}
          className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 min-h-[44px] text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
            activeSlot === 'end'
              ? 'border-blue-600 bg-blue-50/60 text-slate-900'
              : 'border-slate-300 bg-white text-slate-900 hover:border-slate-400'
          }`}
        >
          <span className="text-xs text-slate-500">Selesai</span>
          <span className="flex items-center gap-2 font-mono text-base font-semibold tracking-tight tabular-nums">
            {formatWibTime(endTime)}
            <span className="text-xs font-normal text-slate-500">WIB</span>
            <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </span>
        </button>
      </div>

      {presets && presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-600">
          <span className="text-slate-400">Jam cepat:</span>
          {presets.map((preset) => {
            const isSelected =
              startTime === preset.start && endTime === preset.end;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  onChangeStart(preset.start);
                  onChangeEnd(preset.end);
                }}
                className={`font-mono tabular-nums underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1 ${
                  isSelected
                    ? 'font-semibold text-blue-700 underline'
                    : 'text-slate-600 hover:text-slate-900 hover:underline'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      )}

      {activeSlot && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-700">
                {activeSlot === 'start'
                  ? 'Pilih Jam Mulai (24 Jam)'
                  : 'Pilih Jam Selesai (24 Jam)'}
              </span>
              <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
                {hh}.{mm} WIB
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="time"
                aria-label="Input jam manual"
                value={currentVal}
                onChange={(e) => {
                  if (e.target.value) {
                    const parsed = parseTime(e.target.value);
                    updateCurrent(parsed.hh, parsed.mm);
                  }
                }}
                className="rounded border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setActiveSlot(null)}
                className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Selesai
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="mb-2 text-xs font-medium text-slate-500">
                Jam (00 – 23)
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {HOURS.map((hourOption) => {
                  const selected = hourOption === hh;
                  return (
                    <button
                      key={hourOption}
                      type="button"
                      onClick={() => updateCurrent(hourOption, mm)}
                      className={`min-h-[36px] rounded font-mono text-xs font-medium tabular-nums transition-colors ${
                        selected
                          ? 'bg-blue-700 text-white'
                          : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-400 hover:bg-slate-100'
                      }`}
                    >
                      {hourOption}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Menit (00 – 59)
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => adjustMinute(-1)}
                    className="rounded border border-slate-300 bg-white px-2 py-0.5 font-mono text-xs text-slate-700 hover:bg-slate-100"
                    title="Kurangi 1 menit"
                  >
                    -1m
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustMinute(1)}
                    className="rounded border border-slate-300 bg-white px-2 py-0.5 font-mono text-xs text-slate-700 hover:bg-slate-100"
                    title="Tambah 1 menit"
                  >
                    +1m
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {MINUTES_STEP_5.map((minOption) => {
                  const selected = minOption === mm;
                  return (
                    <button
                      key={minOption}
                      type="button"
                      onClick={() => updateCurrent(hh, minOption)}
                      className={`min-h-[36px] rounded font-mono text-xs font-medium tabular-nums transition-colors ${
                        selected
                          ? 'bg-blue-700 text-white'
                          : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-400 hover:bg-slate-100'
                      }`}
                    >
                      :{minOption}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
