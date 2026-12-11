export const FACILITIES = [
  {
    id: 'pc-lab',
    code: '01',
    name: 'PC Workstation Lab RPL',
    category: 'Komputer & Lab',
    image: '/facilities/pc-lab.png',
    w: 926,
    h: 615,
    ax: 0.5,
    rel: 0.78,
    desc: 'Unit komputer praktik pemrograman, basis data, dan pengembangan web lengkap dengan monitor widescreen, keyboard, dan UPS di laboratorium RPL.',
    facts: [
      ['Lokasi Utama', 'Lab RPL 1, Lab RPL 2 & Lab Basis Data'],
      ['Kendala Umum', 'No signal, BSOD, PSU, keyboard/mouse'],
      ['SLA Perbaikan', 'Maks. 24 jam kerja'],
    ],
    commonRooms: ['Lab RPL 1', 'Lab RPL 2', 'Lab Basis Data', 'Lab Mobile'],
  },
  {
    id: 'ac-kelas',
    code: '02',
    name: 'AC Split Ruang Kelas',
    category: 'Pendingin & Listrik',
    image: '/facilities/ac-kelas.png',
    w: 872,
    h: 347,
    ax: 0.5,
    rel: 0.62,
    desc: 'Unit pendingin udara ruang kelas teori dan laboratorium praktik untuk menjaga suhu ruangan serta stabilitas perangkat elektronik.',
    facts: [
      ['Lokasi Utama', 'Ruang Kelas X–XII RPL & Lab Praktik'],
      ['Kendala Umum', 'Tidak dingin, bocor air, remote/MCB trip'],
      ['SLA Perbaikan', 'Maks. 1×24 jam (kritis) / 48 jam'],
    ],
    commonRooms: ['X RPL 1', 'XI RPL 1', 'XI RPL 2', 'XII RPL 1', 'Lab RPL 1'],
  },
  {
    id: 'proyektor',
    code: '03',
    name: 'Proyektor LCD Kelas',
    category: 'Audio Visual',
    image: '/facilities/proyektor.png',
    w: 771,
    h: 407,
    ax: 0.5,
    rel: 0.64,
    desc: 'Proyektor plafon kelas dan aula beserta kabel HDMI/VGA serta layar proyeksi untuk presentasi materi dan demo proyek siswa.',
    facts: [
      ['Lokasi Utama', 'Ruang Teori 01–08 & Aula Mini'],
      ['Kendala Umum', 'Warna pudar/kuning, kabel HDMI, lampu redup'],
      ['SLA Perbaikan', 'Maks. 24 jam kerja'],
    ],
    commonRooms: ['Ruang Teori 01', 'Ruang Teori 04', 'Lab RPL 2', 'Aula Mini'],
  },
  {
    id: 'router-lab',
    code: '04',
    name: 'Switch & Router Jaringan',
    category: 'Jaringan & Server',
    image: '/facilities/router-lab.png',
    w: 920,
    h: 601,
    ax: 0.5,
    rel: 0.64,
    desc: 'Perangkat switch 24-port, router utama, dan access point Wi-Fi yang menghubungkan jaringan lokal lab, server ujian, dan koneksi internet sekolah.',
    facts: [
      ['Lokasi Utama', 'Lab Jaringan, Ruang Server & Koridor'],
      ['Kendala Umum', 'Port LAN mati, Wi-Fi RTO, kabel patch rusak'],
      ['SLA Perbaikan', 'Maks. 6 jam kerja (prioritas KBM)'],
    ],
    commonRooms: ['Lab Jaringan', 'Ruang Server', 'Lab RPL 1', 'Koridor Lt. 2'],
  },
  {
    id: 'meja-kursi',
    code: '05',
    name: 'Meja & Kursi Praktik',
    category: 'Furnitur & Ruang',
    image: '/facilities/meja-kursi.png',
    w: 920,
    h: 822,
    ax: 0.5,
    rel: 0.84,
    desc: 'Set meja komputer rangka baja, kursi ergonomis siswa, serta saluran kabel meja yang digunakan setiap hari di ruang praktik dan kelas.',
    facts: [
      ['Lokasi Utama', 'Seluruh Lab RPL & Ruang Kelas'],
      ['Kendala Umum', 'Kaki goyang, baut lepas, dudukan retak'],
      ['SLA Perbaikan', 'Maks. 2×24 jam kerja'],
    ],
    commonRooms: ['Lab RPL 1', 'Lab RPL 2', 'X RPL 2', 'Ruang Teori 03'],
  },
];

export const EXTRA_CATEGORY = {
  id: 'lainnya',
  code: '06',
  name: 'Fasilitas Lainnya',
  category: 'Umum',
  commonRooms: ['Koridor Utama', 'Perpustakaan', 'Toilet Siswa', 'Ruang Guru'],
};

export const ALL_FACILITY_OPTIONS = [...FACILITIES, EXTRA_CATEGORY];

export const STATUS_CONFIG = {
  reported: {
    id: 'reported',
    code: '01',
    label: '01 Dilaporkan',
    shortLabel: 'Dilaporkan',
    step: 1,
  },
  checking: {
    id: 'checking',
    code: '02',
    label: '02 Dicek',
    shortLabel: 'Dicek',
    step: 2,
  },
  resolved: {
    id: 'resolved',
    code: '03',
    label: '03 Selesai',
    shortLabel: 'Selesai',
    step: 3,
  },
};

export const STATUS_ORDER = ['reported', 'checking', 'resolved'];

export const URGENCY_CONFIG = {
  low: {
    id: 'low',
    label: 'Ringan',
    rank: 1,
    description: 'Tidak menghambat KBM secara langsung',
  },
  medium: {
    id: 'medium',
    label: 'Sedang',
    rank: 2,
    description: 'Mengganggu kenyamanan atau sebagian aktivitas praktik',
  },
  high: {
    id: 'high',
    label: 'Kritis',
    rank: 3,
    description: 'Menghentikan KBM atau berisiko keselamatan',
  },
};

export const URGENCY_ORDER = ['low', 'medium', 'high'];

export function getFacilityById(facilityId) {
  return (
    FACILITIES.find((item) => item.id === facilityId) ||
    (facilityId === EXTRA_CATEGORY.id ? EXTRA_CATEGORY : EXTRA_CATEGORY)
  );
}
