/// <reference types="google.maps" />
import {
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Check,
  Crosshair,
  Loader2,
  MapPin,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useRef, useState} from 'react';
import type {LocationValue} from '../types/report';
import {DEFAULT_LOCATION_LABEL} from '../types/report';
import {checkAndNotifyMapsQuotaError} from '../utils/mapsQuota';

interface MapPickerModalProps {
  isOpen: boolean;
  title: string;
  initialLocation: LocationValue;
  defaultLocation: LocationValue;
  onClose: () => void;
  onConfirm: (selected: LocationValue) => void;
}

const SEMARANG_FALLBACK_VIEW = {lat: -7.0051, lng: 110.4381};

export function MapPickerModal({
  isOpen,
  title,
  initialLocation,
  defaultLocation,
  onClose,
  onConfirm,
}: MapPickerModalProps) {
  const map = useMap('location-picker-map');
  const placesLib = useMapsLibrary('places');
  const geocodingLib = useMapsLibrary('geocoding');

  const [draft, setDraft] = useState<LocationValue>(initialLocation);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<
    google.maps.places.AutocompleteSuggestion[]
  >([]);
  const [nearbyPlaces, setNearbyPlaces] = useState<google.maps.places.Place[]>(
    []
  );
  const [isSearching, setIsSearching] = useState(false);
  const [isResolvingPin, setIsResolvingPin] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const sessionTokenRef =
    useRef<google.maps.places.AutocompleteSessionToken | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(initialLocation);
    setSearchQuery('');
    setSuggestions([]);
    setNearbyPlaces([]);
    setStatusMessage(null);
  }, [isOpen, initialLocation]);

  useEffect(() => {
    if (!isOpen || !map) return;
    const targetLat = draft.lat ?? defaultLocation.lat;
    const targetLng = draft.lng ?? defaultLocation.lng;
    if (targetLat !== null && targetLng !== null) {
      map.panTo({lat: targetLat, lng: targetLng});
      map.setZoom(16);
    }
  }, [isOpen, map]);

  // Autocomplete search via modern Places API New (AutocompleteSuggestion)
  useEffect(() => {
    if (!isOpen || !placesLib) return;
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSuggestions([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        setIsSearching(true);
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
        }
        const centerRef =
          draft.lat !== null && draft.lng !== null
            ? {lat: draft.lat, lng: draft.lng}
            : defaultLocation.lat !== null && defaultLocation.lng !== null
              ? {lat: defaultLocation.lat, lng: defaultLocation.lng}
              : SEMARANG_FALLBACK_VIEW;

        const res =
          await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: trimmed,
            sessionToken: sessionTokenRef.current,
            includedRegionCodes: ['id'],
            locationBias: {
              center: centerRef,
              radius: 15000,
            },
          });
        setSuggestions(res.suggestions ?? []);
      } catch (err) {
        checkAndNotifyMapsQuotaError(err);
        setSuggestions([]);
      } finally {
        setIsSearching(false);
      }
    }, 280);

    return () => window.clearTimeout(timer);
  }, [
    isOpen,
    placesLib,
    searchQuery,
    draft.lat,
    draft.lng,
    defaultLocation.lat,
    defaultLocation.lng,
  ]);

  const reverseGeocodeCoords = useCallback(
    async (
      lat: number,
      lng: number
    ): Promise<{address: string; placeId?: string} | null> => {
      if (!geocodingLib) return null;
      try {
        const geocoder = new geocodingLib.Geocoder();
        const res = await geocoder.geocode({
          location: {lat, lng},
          language: 'id',
          region: 'ID',
        });
        const first = res.results?.[0];
        if (!first) return null;
        return {
          address: first.formatted_address || '',
          placeId: first.place_id,
        };
      } catch (err) {
        checkAndNotifyMapsQuotaError(err);
        return null;
      }
    },
    [geocodingLib]
  );

  const resolveNearbyPlaceForCoords = useCallback(
    async (lat: number, lng: number, clickedPlaceId?: string) => {
      setDraft((prev) => ({
        ...prev,
        lat,
        lng,
      }));

      if (!placesLib && !geocodingLib) {
        setDraft((prev) => ({
          ...prev,
          label: `Titik Peta (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
          address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
          lat,
          lng,
        }));
        return;
      }

      try {
        setIsResolvingPin(true);
        setStatusMessage('Mengambil alamat lokasi dari peta...');

        // 1. Jika pengguna klik langsung ikon tempat (POI) pada peta
        if (clickedPlaceId && placesLib) {
          try {
            const clickedPlace = new placesLib.Place({id: clickedPlaceId});
            await clickedPlace.fetchFields({
              fields: ['displayName', 'formattedAddress', 'location', 'id'],
            });
            const pName = clickedPlace.displayName || '';
            const pAddr = clickedPlace.formattedAddress || '';
            const combined =
              pName &&
              pAddr &&
              !pAddr.toLowerCase().includes(pName.toLowerCase())
                ? `${pName}, ${pAddr}`
                : pName || pAddr;

            if (combined) {
              setNearbyPlaces([clickedPlace]);
              setDraft({
                label: combined,
                address: pAddr || combined,
                lat,
                lng,
                placeId: clickedPlace.id,
              });
              setStatusMessage('Alamat lokasi terisi otomatis dari peta.');
              return;
            }
          } catch (err) {
            checkAndNotifyMapsQuotaError(err);
          }
        }

        // 2. Cari tempat terdekat + reverse geocoding alamat jalan secara paralel
        const [nearbyResult, geocodeResult] = await Promise.all([
          placesLib
            ? placesLib.Place.searchNearby({
                locationRestriction: {
                  center: {lat, lng},
                  radius: 80,
                },
                maxResultCount: 4,
                fields: ['displayName', 'formattedAddress', 'location', 'id'],
                language: 'id',
                region: 'ID',
              }).catch((err) => {
                checkAndNotifyMapsQuotaError(err);
                return {places: [] as google.maps.places.Place[]};
              })
            : Promise.resolve({places: [] as google.maps.places.Place[]}),
          reverseGeocodeCoords(lat, lng),
        ]);

        const places = nearbyResult.places ?? [];
        setNearbyPlaces(places);

        if (places.length > 0) {
          const primary = places[0];
          const placeName = primary.displayName || '';
          const placeAddr =
            primary.formattedAddress || geocodeResult?.address || '';
          const autoLabel =
            placeName &&
            placeAddr &&
            !placeAddr.toLowerCase().includes(placeName.toLowerCase())
              ? `${placeName}, ${placeAddr}`
              : placeName || placeAddr || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

          setDraft({
            label: autoLabel,
            address: placeAddr,
            lat,
            lng,
            placeId: primary.id,
          });
          setStatusMessage('Alamat lokasi terisi otomatis dari peta.');
        } else if (geocodeResult?.address) {
          setDraft({
            label: geocodeResult.address,
            address: geocodeResult.address,
            lat,
            lng,
            placeId: geocodeResult.placeId,
          });
          setStatusMessage('Alamat jalan terisi otomatis dari titik peta.');
        } else {
          setStatusMessage('Koordinat titik peta berhasil dipilih.');
          setDraft({
            label: `Titik Peta (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
            address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
            lat,
            lng,
          });
        }
      } catch (err) {
        checkAndNotifyMapsQuotaError(err);
        setStatusMessage('Koordinat titik peta berhasil dipilih.');
        setDraft({
          label: `Titik Peta (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
          address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
          lat,
          lng,
        });
      } finally {
        setIsResolvingPin(false);
      }
    },
    [placesLib, geocodingLib, reverseGeocodeCoords]
  );

  const handleSelectSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => {
    if (!placesLib || !suggestion.placePrediction) return;
    try {
      setIsResolvingPin(true);
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({
        fields: [
          'displayName',
          'formattedAddress',
          'location',
          'viewport',
          'id',
        ],
      });

      const loc = place.location;
      const lat = loc ? loc.lat() : null;
      const lng = loc ? loc.lng() : null;

      const name = place.displayName || '';
      const addr = place.formattedAddress || '';
      const fullLabel =
        name && addr && !addr.toLowerCase().includes(name.toLowerCase())
          ? `${name}, ${addr}`
          : name || addr;

      setDraft({
        label: fullLabel,
        address: addr,
        lat,
        lng,
        placeId: place.id,
      });

      setSearchQuery('');
      setSuggestions([]);
      setNearbyPlaces([]);
      setStatusMessage('Nama tempat & alamat otomatis terisi.');

      if (map) {
        if (place.viewport) {
          map.fitBounds(place.viewport);
        } else if (lat !== null && lng !== null) {
          map.panTo({lat, lng});
          map.setZoom(17);
        }
      }

      sessionTokenRef.current = null;
    } catch (err) {
      checkAndNotifyMapsQuotaError(err);
    } finally {
      setIsResolvingPin(false);
    }
  };

  const handleUseDefault = () => {
    setDraft({...defaultLocation});
    setNearbyPlaces([]);
    setStatusMessage(`Kembali ke lokasi default (${DEFAULT_LOCATION_LABEL}).`);
    if (map && defaultLocation.lat !== null && defaultLocation.lng !== null) {
      map.panTo({lat: defaultLocation.lat, lng: defaultLocation.lng});
      map.setZoom(16);
    }
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      setStatusMessage('Browser tidak mendukung akses lokasi GPS.');
      return;
    }
    setIsResolvingPin(true);
    setStatusMessage('Mengambil titik GPS perangkat...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        if (map) {
          map.panTo({lat, lng});
          map.setZoom(17);
        }
        void resolveNearbyPlaceForCoords(lat, lng);
      },
      () => {
        setIsResolvingPin(false);
        setStatusMessage(
          'Izin GPS tidak diberikan. Klik langsung pada peta untuk menandai lokasi.'
        );
      },
      {enableHighAccuracy: true, timeout: 8000}
    );
  };

  if (!isOpen) return null;

  const pinPosition =
    draft.lat !== null && draft.lng !== null
      ? {lat: draft.lat, lng: draft.lng}
      : defaultLocation.lat !== null && defaultLocation.lng !== null
        ? {lat: defaultLocation.lat, lng: defaultLocation.lng}
        : SEMARANG_FALLBACK_VIEW;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-picker-title"
    >
      <div className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2
              id="map-picker-title"
              className="text-base font-semibold text-slate-900 truncate"
            >
              {title}
            </h2>
            <p className="text-xs text-slate-500">
              Cari tempat, klik peta, atau geser pin — nama tempat terisi otomatis.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup peta"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search & Quick Actions */}
        <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3 space-y-2.5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama tempat, jalan, pasar, atau kelurahan di Semarang..."
              className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white pl-9 pr-10 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
            {isSearching && (
              <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" />
            )}

            {suggestions.length > 0 && (
              <ul className="absolute left-0 right-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg divide-y divide-slate-100">
                {suggestions.map((item, idx) => (
                  <li key={item.placePrediction?.placeId ?? idx}>
                    <button
                      type="button"
                      onClick={() => void handleSelectSuggestion(item)}
                      className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left text-sm hover:bg-blue-50/70 transition-colors"
                    >
                      <MapPin
                        className="mt-0.5 h-4 w-4 shrink-0 text-blue-700"
                        aria-hidden="true"
                      />
                      <span className="text-slate-800">
                        {item.placePrediction?.text.text}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleUseDefault}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
              Default: {DEFAULT_LOCATION_LABEL}
            </button>
            <button
              type="button"
              onClick={handleUseCurrentGps}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              <Crosshair className="h-3.5 w-3.5 text-blue-700" />
              Lokasi GPS Saya
            </button>
          </div>
        </div>

        {/* Interactive Google Map */}
        <div className="relative h-[300px] sm:h-[360px] w-full bg-slate-100 shrink-0">
          <GoogleMap
            id="location-picker-map"
            mapId="DEMO_MAP_ID"
            defaultCenter={pinPosition}
            defaultZoom={16}
            gestureHandling="greedy"
            clickableIcons={true}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            onClick={(ev) => {
              if (ev.detail.placeId && ev.stoppable) {
                ev.stop();
              }
              const latLng = ev.detail.latLng;
              if (latLng) {
                void resolveNearbyPlaceForCoords(
                  latLng.lat,
                  latLng.lng,
                  ev.detail.placeId ?? undefined
                );
              }
            }}
            style={{width: '100%', height: '100%'}}
          >
            <AdvancedMarker
              position={pinPosition}
              draggable={true}
              title={draft.label || DEFAULT_LOCATION_LABEL}
              onDragEnd={(ev) => {
                if (ev.latLng) {
                  void resolveNearbyPlaceForCoords(
                    ev.latLng.lat(),
                    ev.latLng.lng()
                  );
                }
              }}
            >
              <Pin
                background="#1d4ed8"
                borderColor="#1e3a8a"
                glyphColor="#ffffff"
              />
            </AdvancedMarker>
          </GoogleMap>

          {isResolvingPin && (
            <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-md bg-slate-900/85 px-3 py-1.5 text-xs font-medium text-white">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Mengambil nama tempat...
            </div>
          )}
        </div>

        {/* Auto-filled Place Details & Nearby Quick Picks */}
        <div className="overflow-y-auto border-t border-slate-200 px-5 py-4 space-y-3">
          {nearbyPlaces.length > 1 && (
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-500">
                Tempat terdekat terdeteksi (klik untuk pilih):
              </span>
              <div className="flex flex-wrap gap-2">
                {nearbyPlaces.map((np) => {
                  const npName = np.displayName || 'Lokasi';
                  const npAddr = np.formattedAddress || '';
                  const combined = npAddr ? `${npName}, ${npAddr}` : npName;
                  const isActive = draft.placeId === np.id;
                  return (
                    <button
                      key={np.id || npName}
                      type="button"
                      onClick={() =>
                        setDraft({
                          label: combined,
                          address: npAddr,
                          lat: np.location ? np.location.lat() : draft.lat,
                          lng: np.location ? np.location.lng() : draft.lng,
                          placeId: np.id,
                        })
                      }
                      className={`rounded-md border px-2.5 py-1 text-xs transition-colors text-left ${
                        isActive
                          ? 'border-blue-600 bg-blue-50 text-blue-900 font-medium'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      {npName}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-700">
              Alamat Lokasi Terpilih (Otomatis dari Peta)
            </span>
            <div
              id="modal-location-label"
              role="textbox"
              aria-readonly="true"
              className="w-full min-h-[42px] flex items-center rounded-lg border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm font-medium text-slate-700 leading-snug select-none"
            >
              {draft.label || DEFAULT_LOCATION_LABEL}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>{statusMessage || draft.address || 'Siap digunakan'}</span>
              {draft.lat !== null && draft.lng !== null && (
                <span className="font-mono tabular-nums">
                  {draft.lat.toFixed(6)}, {draft.lng.toFixed(6)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={isResolvingPin}
            onClick={() => onConfirm(draft)}
            className="inline-flex items-center gap-2 min-h-[42px] rounded-lg bg-green-700 px-5 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60 disabled:cursor-wait transition-colors"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            {isResolvingPin ? 'Mengambil Alamat...' : 'Gunakan Lokasi Ini'}
          </button>
        </div>
      </div>
    </div>
  );
}
