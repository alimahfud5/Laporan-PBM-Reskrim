export interface LocationValue {
  label: string;
  address: string;
  lat: number | null;
  lng: number | null;
  placeId?: string;
}

export type FeedbackType = 'Saran' | 'Keluhan' | 'Apresiasi';

export interface FeedbackDetails {
  jenis: FeedbackType;
  kategoriMasalah: string;
  sumberMasukan: string;
  uraian: string;
  lokasi: LocationValue;
}

export interface ReportFormData {
  kepada: string;
  dari: string;
  hal: string;
  tanggalIso: string;
  hariTanggalCustom: string;
  pukulMulai: string;
  pukulSelesai: string;

  // 1. Patroli siaga reserse (Pagar)
  pagarRute: string[];
  pagarRuteLainnyaAktif: boolean;
  pagarRuteLainnyaTeks: string;
  pagarRuteJalurId: string;
  pagarJamMulai: string;
  pagarJamSelesai: string;
  pagarMasukan: FeedbackDetails;

  // 2. QW3.1 Penegakan hukum judi dan penipuan di ruang digital -> A. Kegiatan judi daring
  judiLokasi: LocationValue;
  judiJamMulai: string;
  judiJamSelesai: string;
  judiAlasanLokasi: string;

  // 3. Kegiatan penipuan digital
  penipuanLokasi: LocationValue;
  penipuanJamMulai: string;
  penipuanJamSelesai: string;
  penipuanAlasanLokasi: string;
  penipuanMasukan: FeedbackDetails;

  // Penutup / Hormat Kami
  penandaTangan: string;
}

export const RUTE_PATROLI_OPTIONS = [
  'Permukiman',
  'Jalan umum',
  'Pertokoan',
  'Perkantoran',
  'Perkebunan',
  'Pasar',
  'Terminal',
] as const;

export interface PatroliRuteJalurOption {
  id: string;
  label: string;
  jalur: string;
}

export const PATROLI_RUTE_JALUR_OPTIONS: PatroliRuteJalurOption[] = [
  {
    id: 'Rute 1',
    label: 'Rute 1',
    jalur:
      'Mapolsek - Jl. Lamper Tengah Raya - Jl. Tentara Pelajar - Jl. Mt Haryono - Jl. Sriwijaya - Jl. Pahlawan - Jl. Menteri Supeno - Jl. Pandanaran 2 - Jl. Pandanaran - Jl. A. Yani - Jl. Sudiarso - Jl. Lamper Tengah Raya - Mapolsek',
  },
  {
    id: 'Rute 2',
    label: 'Rute 2',
    jalur:
      'Mapolsek - Jl. Lamper Tengah Raya - Jl. Lamper Mijen - Jl. Sompok - Jl. Bajir Kanal Timur - Jl. Kompol Maksum - Jl. Mt. Haryono - Jl. Katamso - Jl. Sudiarto - Jl. Lamper Tengah Raya - Mapolsek',
  },
  {
    id: 'Rute 3',
    label: 'Rute 3',
    jalur:
      'Mapolsek - Jl. Lamper Tengah Raya - Jl. Brigjend Sudiarto - Jl. Katamso - Jl. A. Yani - Jl. Pahlawan - Jl. Menteri Supeno - Jl. Pandanaran - Jl. A. Yani - Jl. Sudiarto - Jl. Lamper Tengah Raya - Mapolsek',
  },
  {
    id: 'Rute 4',
    label: 'Rute 4',
    jalur:
      'Mapolsek - Jl. Lamper Tengah Raya - Jl. Brigjend Sudiarto - Jl. Katamso - Jl. A. Yani - Jl. Pahlawan - Jl. Menteri Supeno - Jl. Pandanaran - Jl. A. Yani - Jl. Kompol Maksum - Jl. Sompok Lama - Jl. Taman Sompok - Jl. Lamper Mijen - Jl. Lamper Tengah Raya - Mapolsek',
  },
  {
    id: 'Rute 5',
    label: 'Rute 5',
    jalur:
      'Mapolsek - Lamper Tengah - Tentara pelajar - MT Haryono - Sriwijaya - Pahlawan - Ahmad Yani - Kompol maksum - Pasar Peterongan - Sompok baru - Sompok lama - Lamper mijen - Lamper tengah - SPBU Jalan Lamper Tengah - SPBU jalan Ahmad Yani - SPBU jalan Veteran - Mapolsek',
  },
];

export const FEEDBACK_TYPES: FeedbackType[] = ['Saran', 'Keluhan', 'Apresiasi'];

export const URAIAN_MASUKAN_OPTIONS: string[] = [
  'Masyarakat mengapresiasi patroli malam Unit Reskrim karena memberikan rasa aman dan nyaman.',
  'Meminta patroli malam lebih rutin, khususnya pada pukul 00.00–04.00 WIB.',
  'Meminta peningkatan patroli antisipasi pencurian kendaraan bermotor (curanmor).',
  'Mengeluhkan maraknya pencurian kendaraan di lingkungan permukiman dan tempat parkir.',
  'Meminta patroli menyasar gang-gang kecil dan jalan lingkungan yang sepi.',
  'Meminta pengawasan terhadap anak muda yang nongkrong hingga larut malam.',
  'Mengeluhkan aksi balap liar dan penggunaan knalpot bising.',
  'Meminta penindakan terhadap aksi premanisme, pemalakan, dan pemerasan.',
  'Meminta patroli rutin di kawasan kos-kosan dan kontrakan.',
  'Mengapresiasi sikap humanis petugas saat melaksanakan patroli dan berdialog dengan warga.',
  'Meminta patroli ditingkatkan di kawasan pertokoan dan minimarket pada malam hari.',
  'Mengeluhkan potensi tawuran dan perkelahian antarkelompok pemuda.',
  'Meminta pengawasan terhadap dugaan peredaran narkoba dan aktivitas perjudian.',
  'Berharap laporan tindak pidana ditangani secara cepat, profesional, dan transparan.',
  'Meminta patroli di tempat parkir untuk mencegah pencurian kendaraan dan barang berharga.',
  'Mengapresiasi kehadiran polisi yang memberikan imbauan kamtibmas kepada masyarakat.',
  'Meminta patroli ditingkatkan di jalan-jalan rawan kejahatan dan minim penerangan.',
  'Meminta koordinasi antara Unit Reskrim, Bhabinkamtibmas, ketua RT/RW, dan keamanan lingkungan.',
  'Meminta kepolisian menindaklanjuti laporan penipuan online dan kejahatan melalui media sosial.',
  'Berharap patroli malam terus ditingkatkan agar wilayah hukum Polsek Semarang Selatan tetap aman dan kondusif.',
];

export const DEFAULT_LOCATION_LABEL = 'Kantor Polsek Semarang Selatan';

export function createDefaultLocation(): LocationValue {
  return {
    label: DEFAULT_LOCATION_LABEL,
    address: '',
    lat: null,
    lng: null,
  };
}

export function getTodayJakartaIso(): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function createInitialReportData(
  defaultLoc: LocationValue = createDefaultLocation()
): ReportFormData {
  const cloneLoc = (): LocationValue => ({...defaultLoc});
  return {
    kepada: 'KAPOSKO PBM POLRESTABES SEMARANG',
    dari: 'UNIT RESKRIM POLSEK SMG SELATAN',
    hal: 'REKAPITULASI KEGIATAN UNIT RESKRIM POLSEK SMG SELATAN.',
    tanggalIso: getTodayJakartaIso(),
    hariTanggalCustom: '',
    pukulMulai: '08:00',
    pukulSelesai: '08:00',

    pagarRute: ['Permukiman', 'Jalan umum', 'Pertokoan'],
    pagarRuteLainnyaAktif: false,
    pagarRuteLainnyaTeks: '',
    pagarRuteJalurId: 'Rute 1',
    pagarJamMulai: '22:00',
    pagarJamSelesai: '00:30',
    pagarMasukan: {
      jenis: 'Saran',
      kategoriMasalah: 'Kamtibmas',
      sumberMasukan: 'Langsung saat kegiatan',
      uraian: URAIAN_MASUKAN_OPTIONS[0],
      lokasi: cloneLoc(),
    },

    judiLokasi: cloneLoc(),
    judiJamMulai: '21:00',
    judiJamSelesai: '22:00',
    judiAlasanLokasi: 'Jadwal rutin satuan.',

    penipuanLokasi: cloneLoc(),
    penipuanJamMulai: '21:00',
    penipuanJamSelesai: '22:00',
    penipuanAlasanLokasi: 'Jadwal rutin',
    penipuanMasukan: {
      jenis: 'Saran',
      kategoriMasalah: 'Kamtibmas',
      sumberMasukan: 'Langsung saat kegiatan',
      uraian: URAIAN_MASUKAN_OPTIONS[0],
      lokasi: cloneLoc(),
    },
    penandaTangan: 'IPTU DR.TRI SUTRISNO, S.H.,M.H.',
  };
}
