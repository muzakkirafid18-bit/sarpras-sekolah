import {
  EXTRA_CATEGORY,
  FACILITIES,
  STATUS_CONFIG,
  STATUS_ORDER,
  URGENCY_CONFIG,
  getFacilityById,
} from '../data/facilities.js';

const MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const VALID_STATUSES = new Set(Object.keys(STATUS_CONFIG));
const VALID_URGENCIES = new Set(Object.keys(URGENCY_CONFIG));

function parseCodeNumber(code) {
  if (typeof code !== 'string') return 0;
  const match = code.trim().match(/^SRP-(\d+)$/i);
  if (!match) return 0;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/**
 * Generate next sequential Sarpras ticket code (e.g. SRP-001, SRP-005).
 */
export function generateTicketCode(tickets = []) {
  const list = Array.isArray(tickets) ? tickets : [];
  let maxNumber = 0;
  for (const ticket of list) {
    const num = parseCodeNumber(ticket?.code);
    if (num > maxNumber) {
      maxNumber = num;
    }
  }
  const next = maxNumber + 1;
  return `SRP-${String(next).padStart(3, '0')}`;
}

function getTimeMs(iso) {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Filter and sort tickets without mutating the source array.
 */
export function filterAndSortTickets(tickets = [], filters = {}) {
  const list = Array.isArray(tickets) ? tickets : [];
  const rawQuery = (filters.query ?? filters.search ?? '').trim().toLowerCase();
  const facilityFilter = filters.facilityId ?? filters.facility ?? 'all';
  const statusFilter = filters.status ?? 'all';
  const urgencyFilter = filters.urgency ?? 'all';
  const sortBy = filters.sortBy ?? filters.sort ?? 'newest';
  const watchedOnly = Boolean(filters.watchedOnly);
  const watchedSet = watchedOnly
    ? new Set(Array.isArray(filters.watchedIds) ? filters.watchedIds : [])
    : null;

  const filtered = list.filter((ticket) => {
    if (!ticket) return false;

    if (watchedSet && !watchedSet.has(ticket.facilityId)) {
      return false;
    }

    if (facilityFilter && facilityFilter !== 'all') {
      if (ticket.facilityId !== facilityFilter) return false;
    }

    if (statusFilter && statusFilter !== 'all') {
      if (statusFilter === 'active' || statusFilter === 'open') {
        if (ticket.status === 'resolved') return false;
      } else if (ticket.status !== statusFilter) {
        return false;
      }
    }

    if (urgencyFilter && urgencyFilter !== 'all') {
      if (ticket.urgency !== urgencyFilter) return false;
    }

    if (rawQuery) {
      const facility = getFacilityById(ticket.facilityId);
      const haystack = [
        ticket.code,
        ticket.title,
        ticket.room,
        ticket.reporter,
        ticket.description,
        ticket.technicianNote,
        facility?.name,
        facility?.category,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(rawQuery)) return false;
    }

    return true;
  });

  const sorted = [...filtered];

  sorted.sort((a, b) => {
    if (sortBy === 'oldest') {
      const diff = getTimeMs(a.createdAt) - getTimeMs(b.createdAt);
      if (diff !== 0) return diff;
      return parseCodeNumber(a.code) - parseCodeNumber(b.code);
    }

    if (sortBy === 'urgency') {
      const rankA = URGENCY_CONFIG[a.urgency]?.rank ?? 0;
      const rankB = URGENCY_CONFIG[b.urgency]?.rank ?? 0;
      if (rankB !== rankA) return rankB - rankA;

      const doneA = a.status === 'resolved' ? 1 : 0;
      const doneB = b.status === 'resolved' ? 1 : 0;
      if (doneA !== doneB) return doneA - doneB;

      return getTimeMs(b.createdAt) - getTimeMs(a.createdAt);
    }

    if (sortBy === 'status') {
      const stepA = STATUS_ORDER.indexOf(a.status);
      const stepB = STATUS_ORDER.indexOf(b.status);
      if (stepA !== stepB) return stepA - stepB;

      const rankA = URGENCY_CONFIG[a.urgency]?.rank ?? 0;
      const rankB = URGENCY_CONFIG[b.urgency]?.rank ?? 0;
      if (rankB !== rankA) return rankB - rankA;

      return getTimeMs(b.createdAt) - getTimeMs(a.createdAt);
    }

    // Default: 'newest'
    const diff = getTimeMs(b.createdAt) - getTimeMs(a.createdAt);
    if (diff !== 0) return diff;
    return parseCodeNumber(b.code) - parseCodeNumber(a.code);
  });

  return sorted;
}

/**
 * Compute aggregate KPI metrics across tickets.
 */
export function calculateTicketStats(tickets = []) {
  const list = Array.isArray(tickets) ? tickets : [];
  let reported = 0;
  let checking = 0;
  let resolved = 0;
  let criticalOpen = 0;

  for (const ticket of list) {
    if (!ticket) continue;
    if (ticket.status === 'reported') reported += 1;
    else if (ticket.status === 'checking') checking += 1;
    else if (ticket.status === 'resolved') resolved += 1;

    if (ticket.status !== 'resolved' && ticket.urgency === 'high') {
      criticalOpen += 1;
    }
  }

  const total = list.length;
  const active = reported + checking;
  const resolvedRate = total === 0 ? 0 : Math.round((resolved / total) * 100);

  return {
    total,
    reported,
    checking,
    resolved,
    active,
    open: active,
    criticalOpen,
    resolvedRate,
  };
}

/**
 * Count non-resolved tickets grouped by facilityId.
 * Always initializes every configured facility + EXTRA_CATEGORY to 0.
 */
export function countOpenByFacility(tickets = []) {
  const counts = {};
  for (const facility of FACILITIES) {
    counts[facility.id] = 0;
  }
  counts[EXTRA_CATEGORY.id] = 0;

  const list = Array.isArray(tickets) ? tickets : [];
  for (const ticket of list) {
    if (!ticket || ticket.status === 'resolved') continue;
    const key = ticket.facilityId || EXTRA_CATEGORY.id;
    counts[key] = (counts[key] || 0) + 1;
  }

  return counts;
}

/**
 * Validate and normalize a JSON string or parsed backup payload.
 */
export function validateBackupPayload(payload) {
  let parsed = payload;

  if (typeof payload === 'string') {
    try {
      parsed = JSON.parse(payload);
    } catch {
      return {
        valid: false,
        error: 'File backup bukan format JSON yang valid.',
        errors: ['File backup bukan format JSON yang valid.'],
      };
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      valid: false,
      error: 'Struktur backup tidak valid: harus berupa objek JSON.',
      errors: ['Struktur backup tidak valid: harus berupa objek JSON.'],
    };
  }

  if (!Array.isArray(parsed.tickets)) {
    return {
      valid: false,
      error: 'Struktur backup tidak valid: properti "tickets" harus berupa array.',
      errors: ['Struktur backup tidak valid: properti "tickets" harus berupa array.'],
    };
  }

  const errors = [];
  const normalizedTickets = [];
  const seenIds = new Set();
  const fallbackNow = new Date().toISOString();

  parsed.tickets.forEach((raw, index) => {
    const label = `Tiket #${index + 1}`;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      errors.push(`${label} bukan objek tiket yang valid.`);
      return;
    }

    const title = typeof raw.title === 'string' ? raw.title.trim() : '';
    const room = typeof raw.room === 'string' ? raw.room.trim() : '';
    const reporter = typeof raw.reporter === 'string' ? raw.reporter.trim() : '';

    if (!title) errors.push(`${label} tidak memiliki judul kerusakan.`);
    if (!room) errors.push(`${label} tidak memiliki lokasi ruangan.`);
    if (!reporter) errors.push(`${label} tidak memiliki nama pelapor.`);

    const status = raw.status ?? 'reported';
    if (!VALID_STATUSES.has(status)) {
      errors.push(`${label} memiliki status tidak valid ("${String(status)}").`);
    }

    const urgency = raw.urgency ?? 'medium';
    if (!VALID_URGENCIES.has(urgency)) {
      errors.push(`${label} memiliki urgensi tidak valid ("${String(urgency)}").`);
    }

    if (title && room && reporter && VALID_STATUSES.has(status) && VALID_URGENCIES.has(urgency)) {
      let id =
        typeof raw.id === 'string' && raw.id.trim()
          ? raw.id.trim()
          : `tkt-imp-${index + 1}-${Date.now()}`;
      if (seenIds.has(id)) {
        id = `${id}-${index + 1}`;
      }
      seenIds.add(id);

      const code =
        typeof raw.code === 'string' && /^SRP-\d+$/i.test(raw.code.trim())
          ? raw.code.trim().toUpperCase()
          : `SRP-${String(index + 1).padStart(3, '0')}`;

      const createdAt =
        typeof raw.createdAt === 'string' && Number.isFinite(Date.parse(raw.createdAt))
          ? raw.createdAt
          : fallbackNow;

      const updatedAt =
        typeof raw.updatedAt === 'string' && Number.isFinite(Date.parse(raw.updatedAt))
          ? raw.updatedAt
          : createdAt;

      const resolvedAt =
        status === 'resolved'
          ? typeof raw.resolvedAt === 'string' && Number.isFinite(Date.parse(raw.resolvedAt))
            ? raw.resolvedAt
            : updatedAt
          : null;

      normalizedTickets.push({
        id,
        code,
        facilityId:
          typeof raw.facilityId === 'string' && raw.facilityId.trim()
            ? raw.facilityId.trim()
            : EXTRA_CATEGORY.id,
        title,
        room,
        reporter,
        urgency,
        status,
        description: typeof raw.description === 'string' ? raw.description.trim() : '',
        photoBefore: typeof raw.photoBefore === 'string' && raw.photoBefore ? raw.photoBefore : null,
        photoAfter: typeof raw.photoAfter === 'string' && raw.photoAfter ? raw.photoAfter : null,
        technicianNote: typeof raw.technicianNote === 'string' ? raw.technicianNote.trim() : '',
        createdAt,
        updatedAt,
        resolvedAt,
      });
    }
  });

  if (errors.length > 0) {
    return {
      valid: false,
      error: errors[0],
      errors,
    };
  }

  let watchedFacilities = [];
  if (parsed.watchedFacilities !== undefined) {
    if (!Array.isArray(parsed.watchedFacilities)) {
      return {
        valid: false,
        error: 'Properti "watchedFacilities" harus berupa array ID fasilitas.',
        errors: ['Properti "watchedFacilities" harus berupa array ID fasilitas.'],
      };
    }
    watchedFacilities = [
      ...new Set(
        parsed.watchedFacilities.filter(
          (item) => typeof item === 'string' && item.trim().length > 0
        )
      ),
    ];
  }

  return {
    valid: true,
    tickets: normalizedTickets,
    watchedFacilities,
    errors: [],
  };
}

/**
 * Format an ISO timestamp string into crisp Indonesian editorial display
 * (e.g. "11 Des 2026 · 08:15").
 */
export function formatTimestampID(iso) {
  if (!iso || typeof iso !== 'string') return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';

  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS_ID[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');

  return `${day} ${month} ${year} · ${hours}:${minutes}`;
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Converts Sarpras tickets to a UTF-8 BOM CSV string ready for Excel / Google Sheets.
 */
export function ticketsToCsv(tickets = []) {
  const headers = [
    'Kode Tiket',
    'Fasilitas',
    'Judul Kerusakan',
    'Lokasi Ruangan',
    'Pelapor',
    'Urgensi',
    'Status',
    'Catatan Teknisi',
    'Waktu Lapor',
    'Waktu Selesai',
  ];

  const rows = (Array.isArray(tickets) ? tickets : []).map((t) => {
    const fac = getFacilityById(t.facilityId);
    const statusLabel = STATUS_CONFIG[t.status]?.label || t.status;
    const urgencyLabel = URGENCY_CONFIG[t.urgency]?.label || t.urgency;
    return [
      t.code,
      fac?.name || t.facilityId,
      t.title,
      t.room,
      t.reporter,
      urgencyLabel,
      statusLabel,
      t.technicianNote || '',
      formatTimestampID(t.createdAt),
      t.resolvedAt ? formatTimestampID(t.resolvedAt) : '-',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return `\uFEFF${headers.map(escapeCsvCell).join(',')}\r\n${rows.join('\r\n')}`;
}

/**
 * Compute integer percentages for Dilaporkan / Dicek / Selesai segments
 * using largest-remainder rounding so non-zero buckets always sum to 100
 * when total > 0 and 0-count buckets always remain 0%.
 */
export function computeQueueProportions(stats = {}) {
  const reported = Math.max(0, Number(stats?.reported) || 0);
  const checking = Math.max(0, Number(stats?.checking) || 0);
  const resolved = Math.max(0, Number(stats?.resolved) || 0);
  const bucketSum = reported + checking + resolved;
  const rawTotal = stats?.total !== undefined ? Math.max(0, Number(stats.total) || 0) : bucketSum;

  if (rawTotal <= 0 || bucketSum <= 0) {
    return {
      total: rawTotal,
      reportedPct: 0,
      checkingPct: 0,
      resolvedPct: 0,
    };
  }

  const buckets = [
    { key: 'reportedPct', count: reported, index: 0 },
    { key: 'checkingPct', count: checking, index: 1 },
    { key: 'resolvedPct', count: resolved, index: 2 },
  ];

  let floorSum = 0;
  const entries = buckets.map((b) => {
    if (b.count === 0) {
      return { ...b, pct: 0, remainder: -1 };
    }
    const exact = (b.count / bucketSum) * 100;
    const floored = Math.floor(exact);
    floorSum += floored;
    return { ...b, pct: floored, remainder: exact - floored };
  });

  let remaining = 100 - floorSum;
  if (remaining > 0) {
    const candidates = entries
      .filter((e) => e.count > 0)
      .sort((a, b) => {
        if (b.remainder !== a.remainder) return b.remainder - a.remainder;
        return a.index - b.index;
      });
    for (let i = 0; i < remaining && candidates.length > 0; i += 1) {
      candidates[i % candidates.length].pct += 1;
    }
  }

  return {
    total: rawTotal,
    reportedPct: entries[0].pct,
    checkingPct: entries[1].pct,
    resolvedPct: entries[2].pct,
  };
}

/**
 * Resolve the currently selected ticket ID synchronously against the visible list.
 * Keeps currentSelectedId if still present; otherwise falls back to the first ticket or null.
 */
export function resolveSelectedTicketId(tickets = [], currentSelectedId = null) {
  if (!Array.isArray(tickets) || tickets.length === 0) {
    return null;
  }
  if (
    currentSelectedId !== null &&
    currentSelectedId !== undefined &&
    tickets.some((ticket) => ticket && ticket.id === currentSelectedId)
  ) {
    return currentSelectedId;
  }
  return tickets[0]?.id ?? null;
}
