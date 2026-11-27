import {
  PATROLI_RUTE_JALUR_OPTIONS,
  type LocationValue,
  type ReportFormData,
} from '../types/report';

const HARI_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatIndonesianDate(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return isoDate;
  }
  const [year, month, day] = parts;
  const dateObj = new Date(Date.UTC(year, month - 1, day));
  const dayName = HARI_ID[dateObj.getUTCDay()];
  const monthName = BULAN_ID[month - 1] ?? '';
  return `${dayName}, ${day} ${monthName} ${year}`;
}

export function formatWibTime(time24: string): string {
  if (!time24 || !time24.includes(':')) return time24 || '00.00';
  const [hh, mm] = time24.split(':');
  return `${hh.padStart(2, '0')}.${mm.padStart(2, '0')}`;
}

export function formatLocationLine(
  loc: LocationValue,
  includeMapsLink: boolean
): string {
  const baseLabel = loc.label.trim() || 'Kantor Polsek Semarang Selatan';
  const addr = loc.address.trim();
  const text =
    addr && !baseLabel.toLowerCase().includes(addr.toLowerCase())
      ? `${baseLabel} (${addr})`
      : baseLabel;

  if (includeMapsLink && loc.lat !== null && loc.lng !== null) {
    const coords = `${loc.lat.toFixed(6)},${loc.lng.toFixed(6)}`;
    return `${text} — https://maps.google.com/?q=${coords}`;
  }
  return text;
}

export function formatWhatsAppReport(
  data: ReportFormData,
  includeMapsLink: boolean
): string {
  const hariTanggal = formatIndonesianDate(data.tanggalIso);

  const selectedJalur = PATROLI_RUTE_JALUR_OPTIONS.find(
    (item) => item.id === data.pagarRuteJalurId
  );
  const pointAText = selectedJalur
    ? `${selectedJalur.label} : ${selectedJalur.jalur}`
    : '-';

  const lines: string[] = [
    '*POSKO PBM POLSEK SMG SELATAN*',
    '==============================',
    `Kepada : ${data.kepada.trim() || '-'}`,
    `Dari : ${data.dari.trim() || '-'}`,
    `HAL : ${data.hal.trim() || '-'}`,
    '',
    `Hari/ tanggal : ${hariTanggal}`,
    'Pukul : 08.00 s.d 08.00 Wib',
    '',
    '*1. Patroli siaga reserse (Pagar)*',
    `A. Rute patroli dan titik rawan yang dilalui : ${pointAText}`,
    `B. Jam pelaksanaan kegiatan : ${formatWibTime(data.pagarJamMulai)} Wib s.d ${formatWibTime(data.pagarJamSelesai)} Wib`,
    `C. Saran masukan dan problem, masalah, keluhan, kegelisahan, atau komplain dari masyarakat :`,
    `- Uraian saran atau keluhan : ${data.pagarMasukan.uraian.trim() || '-'}`,
    `- Lokasi keluhan : ${formatLocationLine(data.pagarMasukan.lokasi, includeMapsLink)}`,
    '',
    '*2. QW3.1 Penegakan hukum judi dan penipuan di ruang digital.*',
    'A. Kegiatan judi daring.',
    `- Lokasi kegiatan : ${formatLocationLine(data.judiLokasi, includeMapsLink)}`,
    `B. Jam pelaksanaan kegiatan : ${formatWibTime(data.judiJamMulai)} s.d ${formatWibTime(data.judiJamSelesai)} Wib`,
    '',
    '*3. Kegiatan penipuan digital.*',
    'A. Kegiatan penipuan digital.',
    `- Lokasi kegiatan : ${formatLocationLine(data.penipuanLokasi, includeMapsLink)}`,
    `B. Jam pelaksanaan kegiatan : ${formatWibTime(data.penipuanJamMulai)} s.d ${formatWibTime(data.penipuanJamSelesai)} Wib`,
    `C. Saran masukan dan problem, masalah, keluhan, kegelisahan, atau komplain dari masyarakat :`,
    `- Uraian saran atau keluhan : ${data.penipuanMasukan.uraian.trim() || '-'}`,
    `- Lokasi keluhan : ${formatLocationLine(data.penipuanMasukan.lokasi, includeMapsLink)}`,
    '',
    'Demikian yang dapat kami laporkan. DUMM.',
    '',
    'Hormat Kami',
    data.penandaTangan.trim() || 'IPTU DR.TRI SUTRISNO, S.H.,M.H.',
  ];

  return lines.join('\n');
}

export function normalizeWhatsAppPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

export function buildWhatsAppUrl(reportText: string, rawPhone: string): string {
  const phone = normalizeWhatsAppPhone(rawPhone);
  const encoded = encodeURIComponent(reportText);
  if (phone) {
    return `https://wa.me/${phone}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}
