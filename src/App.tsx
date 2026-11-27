import {APIProvider, useMapsLibrary} from '@vis.gl/react-google-maps';
import {
  Check,
  Copy,
  RotateCcw,
  Send,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {DigitalTimeRangePicker} from './components/DigitalTimeRangePicker';
import {FeedbackSection} from './components/FeedbackSection';
import {LocationField} from './components/LocationField';
import {MapPickerModal} from './components/MapPickerModal';
import {RouteDropdownSelector} from './components/RouteDropdownSelector';
import {
  createDefaultLocation,
  createInitialReportData,
  DEFAULT_LOCATION_LABEL,
  PATROLI_RUTE_JALUR_OPTIONS,
  URAIAN_MASUKAN_OPTIONS,
  type LocationValue,
  type ReportFormData,
} from './types/report';
import {checkAndNotifyMapsQuotaError} from './utils/mapsQuota';
import {
  buildWhatsAppUrl,
  formatIndonesianDate,
  formatWhatsAppReport,
} from './utils/whatsappFormatter';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) || '';
const STORAGE_KEY = 'posko_pbm_reskrim_smg_selatan_v1';

type MapTargetKey =
  | 'pagarMasukan'
  | 'judiLokasi'
  | 'penipuanLokasi'
  | 'penipuanMasukan';

const MAP_TARGET_TITLES: Record<MapTargetKey, string> = {
  pagarMasukan: 'Pilih Lokasi Keluhan — 1.c Patroli Pagar',
  judiLokasi: 'Pilih Lokasi Kegiatan — 2.a Judi Daring',
  penipuanLokasi: 'Pilih Lokasi Kegiatan — 3.a Penipuan Digital',
  penipuanMasukan: 'Pilih Lokasi Keluhan — 3.c Penipuan Digital',
};

function DefaultLocationResolver({
  onResolved,
}: {
  onResolved: (loc: LocationValue) => void;
}) {
  const placesLib = useMapsLibrary('places');
  const resolvedOnceRef = useRef(false);

  useEffect(() => {
    if (!placesLib || resolvedOnceRef.current) return;
    resolvedOnceRef.current = true;

    let cancelled = false;
    async function lookupDefaultOffice() {
      try {
        const {places} = await placesLib!.Place.searchByText({
          textQuery: 'Polsek Semarang Selatan, Kota Semarang',
          fields: ['displayName', 'formattedAddress', 'location', 'id'],
          language: 'id',
          region: 'ID',
          maxResultCount: 1,
        });

        if (cancelled || !places || places.length === 0) return;
        const place = places[0];
        if (!place.location) return;

        onResolved({
          label: DEFAULT_LOCATION_LABEL,
          address: place.formattedAddress || '',
          lat: place.location.lat(),
          lng: place.location.lng(),
          placeId: place.id,
        });
      } catch (err) {
        checkAndNotifyMapsQuotaError(err);
      }
    }

    void lookupDefaultOffice();
    return () => {
      cancelled = true;
    };
  }, [placesLib, onResolved]);

  return null;
}

function normalizeSavedLocation(
  baseLoc: LocationValue,
  savedLoc?: Partial<LocationValue>
): LocationValue {
  const merged: LocationValue = {
    ...baseLoc,
    ...savedLoc,
  };
  if (
    !merged.label.trim() ||
    merged.label.trim() === 'Polsek Semarang Selatan'
  ) {
    merged.label = DEFAULT_LOCATION_LABEL;
  }
  return merged;
}

function loadSavedForm(): ReportFormData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialReportData();
    const parsed = JSON.parse(raw) as Partial<ReportFormData>;
    const base = createInitialReportData();
    const migratedDari =
      parsed.dari === 'KAPOLSEK SMG SELATAN' ||
      parsed.dari === 'KANIT RESKIM' ||
      parsed.dari === 'KANIT RESKRIM'
        ? 'UNIT RESKRIM POLSEK SMG SELATAN'
        : parsed.dari;
    return {
      ...base,
      ...parsed,
      dari: migratedDari ?? base.dari,
      pagarMasukan: {
        ...base.pagarMasukan,
        ...parsed.pagarMasukan,
        uraian:
          parsed.pagarMasukan?.uraian === 'Warga umum.'
            ? URAIAN_MASUKAN_OPTIONS[0]
            : (parsed.pagarMasukan?.uraian ?? base.pagarMasukan.uraian),
        lokasi: normalizeSavedLocation(
          base.pagarMasukan.lokasi,
          parsed.pagarMasukan?.lokasi
        ),
      },
      judiLokasi: normalizeSavedLocation(base.judiLokasi, parsed.judiLokasi),
      penipuanLokasi: normalizeSavedLocation(
        base.penipuanLokasi,
        parsed.penipuanLokasi
      ),
      penipuanMasukan: {
        ...base.penipuanMasukan,
        ...parsed.penipuanMasukan,
        uraian:
          parsed.penipuanMasukan?.uraian === 'Warga umum.'
            ? URAIAN_MASUKAN_OPTIONS[0]
            : (parsed.penipuanMasukan?.uraian ?? base.penipuanMasukan.uraian),
        lokasi: normalizeSavedLocation(
          base.penipuanMasukan.lokasi,
          parsed.penipuanMasukan?.lokasi
        ),
      },
    };
  } catch {
    return createInitialReportData();
  }
}

export default function App() {
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [defaultLocation, setDefaultLocation] = useState<LocationValue>(
    createDefaultLocation
  );
  const [formData, setFormData] = useState<ReportFormData>(loadSavedForm);
  const [includeMapsLink, setIncludeMapsLink] = useState<boolean>(true);
  const [activeMapTarget, setActiveMapTarget] = useState<MapTargetKey | null>(
    null
  );
  const [copied, setCopied] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  // Listen to Tier 1 and Tier 2 quota events
  useEffect(() => {
    const handler = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  // Persist form draft to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(formData));
    } catch {
      // Ignore storage quota errors
    }
  }, [formData]);

  // Apply resolved Google Places coordinates & address to default location slots that haven't been customized yet
  const handleDefaultResolved = useCallback((resolved: LocationValue) => {
    setDefaultLocation(resolved);

    const shouldSyncDefault = (loc: LocationValue) =>
      loc.lat === null &&
      (loc.label.trim() === DEFAULT_LOCATION_LABEL || !loc.label.trim());

    setFormData((prev) => ({
      ...prev,
      pagarMasukan: {
        ...prev.pagarMasukan,
        lokasi: shouldSyncDefault(prev.pagarMasukan.lokasi)
          ? {...resolved}
          : prev.pagarMasukan.lokasi,
      },
      judiLokasi: shouldSyncDefault(prev.judiLokasi)
        ? {...resolved}
        : prev.judiLokasi,
      penipuanLokasi: shouldSyncDefault(prev.penipuanLokasi)
        ? {...resolved}
        : prev.penipuanLokasi,
      penipuanMasukan: {
        ...prev.penipuanMasukan,
        lokasi: shouldSyncDefault(prev.penipuanMasukan.lokasi)
          ? {...resolved}
          : prev.penipuanMasukan.lokasi,
      },
    }));
  }, []);

  const reportText = useMemo(
    () => formatWhatsAppReport(formData, includeMapsLink),
    [formData, includeMapsLink]
  );

  const whatsappUrl = useMemo(
    () => buildWhatsAppUrl(reportText, ''),
    [reportText]
  );

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback
      const textarea = document.createElement('textarea');
      textarea.value = reportText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleResetDefault = () => {
    setFormData(createInitialReportData(defaultLocation));
    setResetDone(true);
    window.setTimeout(() => setResetDone(false), 2000);
  };

  const getActiveModalLocation = (): LocationValue => {
    if (!activeMapTarget) return defaultLocation;
    switch (activeMapTarget) {
      case 'pagarMasukan':
        return formData.pagarMasukan.lokasi;
      case 'judiLokasi':
        return formData.judiLokasi;
      case 'penipuanLokasi':
        return formData.penipuanLokasi;
      case 'penipuanMasukan':
        return formData.penipuanMasukan.lokasi;
    }
  };

  const handleConfirmMapLocation = (selected: LocationValue) => {
    if (!activeMapTarget) return;
    setFormData((prev) => {
      switch (activeMapTarget) {
        case 'pagarMasukan':
          return {
            ...prev,
            pagarMasukan: {...prev.pagarMasukan, lokasi: selected},
          };
        case 'judiLokasi':
          return {...prev, judiLokasi: selected};
        case 'penipuanLokasi':
          return {...prev, penipuanLokasi: selected};
        case 'penipuanMasukan':
          return {
            ...prev,
            penipuanMasukan: {...prev.penipuanMasukan, lokasi: selected},
          };
      }
    });
    setActiveMapTarget(null);
  };

  const content = (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Required Demo Key Quota Notification Banner */}
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Three-Zone Top Navigation Bar */}
      <header
        className={`sticky ${quotaExceeded ? 'top-[40px]' : 'top-0'} z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8 h-14 sm:h-16">
          <a
            href="#header-laporan"
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Posko PBM Reskrim
          </a>

          <nav
            aria-label="Navigasi Bagian Formulir"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#header-laporan"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Header
            </a>
            <a
              href="#bagian-pagar"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              1. Patroli Pagar
            </a>
            <a
              href="#bagian-judi"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              2. Judi Daring
            </a>
            <a
              href="#bagian-penipuan"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              3. Penipuan Digital
            </a>
            <a
              href="#pratinjau-wa"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Pratinjau WA
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              Kirim ke WhatsApp
            </a>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Google Form Style Sections */}
          <div className="lg:col-span-7 space-y-5">
            {/* Title & Header Card */}
            <section
              id="header-laporan"
              className="scroll-mt-20 rounded-xl border border-slate-200 border-t-4 border-t-blue-800 bg-white p-5 sm:p-6 space-y-5"
            >
              <div className="space-y-1.5 border-b border-slate-200 pb-4">
                <div className="text-xs font-medium text-slate-500">
                  Polrestabes Semarang · Polsek Semarang Selatan · Unit Reskrim
                </div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                  Posko PBM Polsek Semarang Selatan
                </h1>
                <p className="text-sm text-slate-600">
                  Formulir isian laporan harian Unit Reskrim. Hasil isian tersusun otomatis untuk dikirim ke WhatsApp.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="field-kepada"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Kepada
                  </label>
                  <input
                    id="field-kepada"
                    type="text"
                    value={formData.kepada}
                    onChange={(e) =>
                      setFormData({...formData, kepada: e.target.value})
                    }
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="field-dari"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Dari
                  </label>
                  <input
                    id="field-dari"
                    type="text"
                    value={formData.dari}
                    onChange={(e) =>
                      setFormData({...formData, dari: e.target.value})
                    }
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="field-hal"
                  className="block text-sm font-medium text-slate-800"
                >
                  Hal
                </label>
                <input
                  id="field-hal"
                  type="text"
                  value={formData.hal}
                  onChange={(e) =>
                    setFormData({...formData, hal: e.target.value})
                  }
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="field-tanggal"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Tanggal Laporan{' '}
                    <span className="font-normal text-slate-400">
                      (Hari otomatis menyesuaikan)
                    </span>
                  </label>
                  <input
                    id="field-tanggal"
                    type="date"
                    value={formData.tanggalIso}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        tanggalIso: e.target.value,
                        hariTanggalCustom: '',
                      })
                    }
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                  />
                  <div className="text-xs text-slate-500">
                    Hari/Tanggal:{' '}
                    <span className="font-semibold text-slate-800">
                      {formatIndonesianDate(formData.tanggalIso)}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-sm font-medium text-slate-800">
                    Pukul
                  </span>
                  <div className="flex items-center min-h-[44px] rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    08.00 s.d 08.00 Wib
                  </div>
                </div>
              </div>
            </section>

            {/* Section 1: Patroli siaga reserse (Pagar) */}
            <section
              id="bagian-pagar"
              className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5"
            >
              <div className="border-b border-slate-200 pb-3">
                <h2 className="text-lg font-semibold text-slate-900">
                  1. Patroli siaga reserse (Pagar)
                </h2>
              </div>

              {/* 1.a Rute patroli dan titik rawan yang dilalui (Pilih baru tampak pilihannya) */}
              <RouteDropdownSelector
                label="a. Rute patroli dan titik rawan yang dilalui"
                options={PATROLI_RUTE_JALUR_OPTIONS}
                selectedId={formData.pagarRuteJalurId}
                onChange={(id) =>
                  setFormData({...formData, pagarRuteJalurId: id})
                }
              />

              {/* 1.b Jam pelaksanaan */}
              <DigitalTimeRangePicker
                label="b. Jam pelaksanaan kegiatan"
                startTime={formData.pagarJamMulai}
                endTime={formData.pagarJamSelesai}
                onChangeStart={(val) =>
                  setFormData({...formData, pagarJamMulai: val})
                }
                onChangeEnd={(val) =>
                  setFormData({...formData, pagarJamSelesai: val})
                }
                presets={[
                  {label: '22.00 - 00.30', start: '22:00', end: '00:30'},
                  {label: '21.00 - 23.30', start: '21:00', end: '23:30'},
                  {label: '00.30 - 03.00', start: '00:30', end: '03:00'},
                ]}
              />

              {/* 1.c Saran masukan */}
              <FeedbackSection
                idPrefix="pagar-masukan"
                sectionHeading="c. Saran masukan dan problem, masalah, keluhan, kegelisahan, atau komplain dari masyarakat"
                value={formData.pagarMasukan}
                defaultLocation={defaultLocation}
                onChange={(next) =>
                  setFormData({...formData, pagarMasukan: next})
                }
                onOpenMap={() => setActiveMapTarget('pagarMasukan')}
              />
            </section>

            {/* Section 2: QW3.1 Judi Daring */}
            <section
              id="bagian-judi"
              className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5"
            >
              <div className="border-b border-slate-200 pb-3">
                <h2 className="text-lg font-semibold text-slate-900">
                  2. QW3.1 Penegakan hukum judi dan penipuan di ruang digital
                </h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  a. Kegiatan judi daring
                </p>
              </div>

              <LocationField
                id="judi-lokasi"
                label="a. Lokasi kegiatan (nama tempat, jalan)"
                value={formData.judiLokasi}
                defaultLocation={defaultLocation}
                onChange={(next) =>
                  setFormData({...formData, judiLokasi: next})
                }
                onOpenMap={() => setActiveMapTarget('judiLokasi')}
                readOnly={true}
              />

              <DigitalTimeRangePicker
                label="b. Jam pelaksanaan kegiatan"
                startTime={formData.judiJamMulai}
                endTime={formData.judiJamSelesai}
                onChangeStart={(val) =>
                  setFormData({...formData, judiJamMulai: val})
                }
                onChangeEnd={(val) =>
                  setFormData({...formData, judiJamSelesai: val})
                }
                presets={[
                  {label: '21.00 - 22.00', start: '21:00', end: '22:00'},
                  {label: '20.00 - 21.00', start: '20:00', end: '21:00'},
                  {label: '22.00 - 23.00', start: '22:00', end: '23:00'},
                ]}
              />
            </section>

            {/* Section 3: Kegiatan penipuan digital */}
            <section
              id="bagian-penipuan"
              className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5"
            >
              <div className="border-b border-slate-200 pb-3">
                <h2 className="text-lg font-semibold text-slate-900">
                  3. Kegiatan penipuan digital
                </h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  a. Kegiatan penipuan digital
                </p>
              </div>

              <LocationField
                id="penipuan-lokasi"
                label="a. Lokasi kegiatan (nama tempat, jalan)"
                value={formData.penipuanLokasi}
                defaultLocation={defaultLocation}
                onChange={(next) =>
                  setFormData({...formData, penipuanLokasi: next})
                }
                onOpenMap={() => setActiveMapTarget('penipuanLokasi')}
                readOnly={true}
              />

              <DigitalTimeRangePicker
                label="b. Jam pelaksanaan kegiatan"
                startTime={formData.penipuanJamMulai}
                endTime={formData.penipuanJamSelesai}
                onChangeStart={(val) =>
                  setFormData({...formData, penipuanJamMulai: val})
                }
                onChangeEnd={(val) =>
                  setFormData({...formData, penipuanJamSelesai: val})
                }
                presets={[
                  {label: '21.00 - 22.00', start: '21:00', end: '22:00'},
                  {label: '20.00 - 21.00', start: '20:00', end: '21:00'},
                  {label: '22.00 - 23.00', start: '22:00', end: '23:00'},
                ]}
              />

              <FeedbackSection
                idPrefix="penipuan-masukan"
                sectionHeading="c. Saran masukan dan problem, masalah, keluhan, kegelisahan, atau komplain dari masyarakat"
                value={formData.penipuanMasukan}
                defaultLocation={defaultLocation}
                onChange={(next) =>
                  setFormData({...formData, penipuanMasukan: next})
                }
                onOpenMap={() => setActiveMapTarget('penipuanMasukan')}
              />
            </section>

            {/* Penutup & Hormat Kami */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3">
              <div className="space-y-1">
                <div className="text-sm font-semibold text-slate-900">
                  Penutup Laporan
                </div>
                <p className="text-xs text-slate-500">
                  Demikian yang dapat kami laporkan. DUMM.
                </p>
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="penanda-tangan"
                  className="block text-sm font-medium text-slate-800"
                >
                  Hormat Kami
                </label>
                <input
                  id="penanda-tangan"
                  type="text"
                  value={formData.penandaTangan}
                  onChange={(e) =>
                    setFormData({...formData, penandaTangan: e.target.value})
                  }
                  placeholder="IPTU DR.TRI SUTRISNO, S.H.,M.H."
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
              </div>
            </section>
          </div>

          {/* Right Column: Live WhatsApp Preview & Send */}
          <aside
            id="pratinjau-wa"
            className="lg:col-span-5 lg:sticky lg:top-20 scroll-mt-20 space-y-4"
          >
            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Pratinjau Laporan WhatsApp
                  </h2>
                  <p className="text-xs text-slate-500">
                    Otomatis diperbarui sesuai isian formulir.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetDefault}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  {resetDone ? 'Direset' : 'Reset Default'}
                </button>
              </div>

              {/* Include Maps Link Toggle */}
              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={includeMapsLink}
                  onChange={(e) => setIncludeMapsLink(e.target.checked)}
                  className="h-4 w-4 rounded accent-blue-700"
                />
                <span>Sertakan tautan titik Google Maps pada teks laporan WA</span>
              </label>

              {/* Monospace Message Preview */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 max-h-[380px] overflow-y-auto">
                <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-slate-800">
                  {reportText}
                </pre>
              </div>

              {/* Primary & Secondary Actions */}
              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 min-h-[46px] rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Kirim Lewat WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyReport()}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                >
                  {copied ? (
                    <>
                      <Check
                        className="h-4 w-4 text-emerald-700"
                        aria-hidden="true"
                      />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-slate-500" aria-hidden="true" />
                      Salin Teks
                    </>
                  )}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Map Picker Modal */}
      {activeMapTarget && (
        <MapPickerModal
          isOpen={true}
          title={MAP_TARGET_TITLES[activeMapTarget]}
          initialLocation={getActiveModalLocation()}
          defaultLocation={defaultLocation}
          onClose={() => setActiveMapTarget(null)}
          onConfirm={handleConfirmMapLocation}
        />
      )}
    </div>
  );

  return (
    <APIProvider
      apiKey={MAPS_API_KEY}
      libraries={['places', 'marker', 'geocoding']}
      language="id"
      region="ID"
    >
      <DefaultLocationResolver onResolved={handleDefaultResolved} />
      {content}
    </APIProvider>
  );
}
