import { describe, expect, it } from 'vitest';
import { EXTRA_CATEGORY, FACILITIES } from '../data/facilities.js';
import { createSeedTickets } from '../data/seedTickets.js';
import {
  calculateTicketStats,
  computeQueueProportions,
  countOpenByFacility,
  filterAndSortTickets,
  formatTimestampID,
  generateTicketCode,
  resolveSelectedTicketId,
  ticketsToCsv,
  validateBackupPayload,
} from './ticketUtils.js';

describe('createSeedTickets', () => {
  it('returns 4 realistic school tickets spanning all 3 workflow statuses', () => {
    const seeds = createSeedTickets();
    expect(seeds).toHaveLength(4);

    const statuses = new Set(seeds.map((t) => t.status));
    expect(statuses.has('reported')).toBe(true);
    expect(statuses.has('checking')).toBe(true);
    expect(statuses.has('resolved')).toBe(true);

    const codes = new Set(seeds.map((t) => t.code));
    expect(codes.size).toBe(4);
  });
});

describe('generateTicketCode', () => {
  it('returns SRP-001 when ticket list is empty', () => {
    expect(generateTicketCode([])).toBe('SRP-001');
    expect(generateTicketCode()).toBe('SRP-001');
  });

  it('increments based on highest existing numeric code even with gaps', () => {
    const tickets = [
      { code: 'SRP-001' },
      { code: 'SRP-007' },
      { code: 'SRP-003' },
    ];
    expect(generateTicketCode(tickets)).toBe('SRP-008');
  });

  it('ignores malformed codes and handles 4-digit codes cleanly', () => {
    const tickets = [
      { code: 'INVALID' },
      { code: null },
      { code: 'SRP-999' },
    ];
    expect(generateTicketCode(tickets)).toBe('SRP-1000');
  });
});

describe('filterAndSortTickets', () => {
  const sample = createSeedTickets();

  it('does not mutate the input array and sorts newest first by default', () => {
    const copy = [...sample];
    const result = filterAndSortTickets(sample, {});
    expect(sample).toEqual(copy);
    expect(result[0].code).toBe('SRP-001');
    expect(result[result.length - 1].code).toBe('SRP-004');
  });

  it('filters by free-text query across code, room, reporter, title, and technician note', () => {
    expect(filterAndSortTickets(sample, { query: 'SRP-002' }).map((t) => t.code)).toEqual([
      'SRP-002',
    ]);
    expect(filterAndSortTickets(sample, { query: 'lab jaringan' }).map((t) => t.code)).toEqual([
      'SRP-003',
    ]);
    expect(filterAndSortTickets(sample, { query: 'siti rahmawati' }).map((t) => t.code)).toEqual([
      'SRP-004',
    ]);
    expect(filterAndSortTickets(sample, { query: 'drainase' }).map((t) => t.code)).toEqual([
      'SRP-002',
    ]);
  });

  it('filters by facilityId, status, active shorthand, and urgency', () => {
    expect(
      filterAndSortTickets(sample, { facilityId: 'pc-lab' }).map((t) => t.code)
    ).toEqual(['SRP-001']);

    expect(
      filterAndSortTickets(sample, { status: 'resolved' }).map((t) => t.code)
    ).toEqual(['SRP-004']);

    expect(
      filterAndSortTickets(sample, { status: 'active' }).map((t) => t.code)
    ).toEqual(['SRP-001', 'SRP-002', 'SRP-003']);

    expect(
      filterAndSortTickets(sample, { urgency: 'high', status: 'checking' }).map((t) => t.code)
    ).toEqual(['SRP-002']);
  });

  it('sorts by oldest, urgency (highest first), and status progression', () => {
    const oldest = filterAndSortTickets(sample, { sortBy: 'oldest' });
    expect(oldest[0].code).toBe('SRP-004');
    expect(oldest[oldest.length - 1].code).toBe('SRP-001');

    const byUrgency = filterAndSortTickets(sample, { sortBy: 'urgency' });
    expect(byUrgency[0].urgency).toBe('high');
    expect(byUrgency[1].urgency).toBe('high');
    expect(byUrgency[2].urgency).toBe('medium');
    expect(byUrgency[3].urgency).toBe('low');

    const byStatus = filterAndSortTickets(sample, { sortBy: 'status' });
    expect(byStatus.map((t) => t.status)).toEqual([
      'reported',
      'reported',
      'checking',
      'resolved',
    ]);
  });
});

describe('calculateTicketStats', () => {
  it('handles empty list cleanly', () => {
    expect(calculateTicketStats([])).toEqual({
      total: 0,
      reported: 0,
      checking: 0,
      resolved: 0,
      active: 0,
      open: 0,
      criticalOpen: 0,
      resolvedRate: 0,
    });
  });

  it('computes accurate totals, active count, critical open count, and resolved rate', () => {
    const stats = calculateTicketStats(createSeedTickets());
    expect(stats).toEqual({
      total: 4,
      reported: 2,
      checking: 1,
      resolved: 1,
      active: 3,
      open: 3,
      criticalOpen: 2,
      resolvedRate: 25,
    });
  });
});

describe('countOpenByFacility', () => {
  it('initializes all configured facilities and excludes resolved tickets', () => {
    const counts = countOpenByFacility(createSeedTickets());

    for (const facility of FACILITIES) {
      expect(typeof counts[facility.id]).toBe('number');
    }
    expect(counts[EXTRA_CATEGORY.id]).toBe(0);

    expect(counts['pc-lab']).toBe(1);
    expect(counts['ac-kelas']).toBe(1);
    expect(counts['router-lab']).toBe(1);
    expect(counts['proyektor']).toBe(0); // SRP-004 is resolved
    expect(counts['meja-kursi']).toBe(0);
  });
});

describe('validateBackupPayload', () => {
  it('accepts a valid object payload and normalizes tickets & watchedFacilities', () => {
    const payload = {
      app: 'sarpras-sekolah',
      version: 1,
      tickets: createSeedTickets(),
      watchedFacilities: ['pc-lab', 'pc-lab', 'ac-kelas'],
    };

    const result = validateBackupPayload(payload);
    expect(result.valid).toBe(true);
    expect(result.tickets).toHaveLength(4);
    expect(result.watchedFacilities).toEqual(['pc-lab', 'ac-kelas']);
  });

  it('accepts a valid JSON string payload', () => {
    const json = JSON.stringify({
      tickets: [
        {
          title: 'Kabel LAN Putus',
          room: 'Lab RPL 2',
          reporter: 'Budi (XI RPL 1)',
          status: 'reported',
          urgency: 'medium',
        },
      ],
    });

    const result = validateBackupPayload(json);
    expect(result.valid).toBe(true);
    expect(result.tickets).toHaveLength(1);
    expect(result.tickets[0].code).toBe('SRP-001');
    expect(result.tickets[0].facilityId).toBe('lainnya');
  });

  it('rejects malformed JSON, non-object payloads, or missing tickets array', () => {
    expect(validateBackupPayload('{not-json').valid).toBe(false);
    expect(validateBackupPayload([]).valid).toBe(false);
    expect(validateBackupPayload({ foo: 'bar' }).valid).toBe(false);
  });

  it('rejects tickets with missing required fields or invalid enums', () => {
    const missingFields = validateBackupPayload({
      tickets: [{ title: 'Tanpa Ruangan', room: '', reporter: 'Andi' }],
    });
    expect(missingFields.valid).toBe(false);

    const invalidStatus = validateBackupPayload({
      tickets: [
        {
          title: 'Monitor Mati',
          room: 'Lab RPL 1',
          reporter: 'Andi',
          status: 'archived',
          urgency: 'high',
        },
      ],
    });
    expect(invalidStatus.valid).toBe(false);

    const invalidUrgency = validateBackupPayload({
      tickets: [
        {
          title: 'Monitor Mati',
          room: 'Lab RPL 1',
          reporter: 'Andi',
          status: 'reported',
          urgency: 'extreme',
        },
      ],
    });
    expect(invalidUrgency.valid).toBe(false);
  });
});

describe('formatTimestampID', () => {
  it('formats valid ISO strings and handles invalid input gracefully', () => {
    const formatted = formatTimestampID('2026-12-11T08:15:00');
    expect(formatted).toBe('11 Des 2026 · 08:15');
    expect(formatTimestampID('')).toBe('-');
    expect(formatTimestampID('not-a-date')).toBe('-');
  });
});

describe('watchedOnly filter & ticketsToCsv', () => {
  it('filters tickets to watched facilities when watchedOnly is enabled', () => {
    const seed = createSeedTickets();
    const res = filterAndSortTickets(seed, {
      watchedOnly: true,
      watchedIds: ['pc-lab'],
    });
    expect(res.length).toBeGreaterThan(0);
    expect(res.every((t) => t.facilityId === 'pc-lab')).toBe(true);
  });

  it('exports UTF-8 BOM CSV with properly escaped cells', () => {
    const csv = ticketsToCsv([
      {
        code: 'SRP-001',
        facilityId: 'pc-lab',
        title: 'Monitor "No Signal", PSU berisik',
        room: 'Lab RPL 1',
        reporter: 'Raka',
        urgency: 'high',
        status: 'reported',
        technicianNote: 'Cek kabel',
        createdAt: '2026-12-11T08:15:00',
        resolvedAt: null,
      },
    ]);
    expect(csv.startsWith('\uFEFFKode Tiket,')).toBe(true);
    expect(csv).toContain('"Monitor ""No Signal"", PSU berisik"');
    expect(csv).toContain('PC Workstation Lab RPL');
  });

  it('returns empty array when watchedOnly is enabled with empty watchedIds and combines with other filters', () => {
    const seed = createSeedTickets();
    expect(
      filterAndSortTickets(seed, { watchedOnly: true, watchedIds: [] })
    ).toEqual([]);

    const combined = filterAndSortTickets(seed, {
      watchedOnly: true,
      watchedIds: ['pc-lab', 'ac-kelas'],
      status: 'checking',
    });
    expect(combined.map((t) => t.code)).toEqual(['SRP-002']);
  });
});

describe('computeQueueProportions', () => {
  it('returns all zeros when total is zero or stats is missing', () => {
    expect(computeQueueProportions()).toEqual({
      total: 0,
      reportedPct: 0,
      checkingPct: 0,
      resolvedPct: 0,
    });
    expect(
      computeQueueProportions({ total: 0, reported: 0, checking: 0, resolved: 0 })
    ).toEqual({
      total: 0,
      reportedPct: 0,
      checkingPct: 0,
      resolvedPct: 0,
    });
  });

  it('keeps zero-count buckets at 0% and sums non-zero buckets to 100 via largest-remainder rounding', () => {
    const twoBuckets = computeQueueProportions({
      total: 3,
      reported: 2,
      checking: 1,
      resolved: 0,
    });
    expect(twoBuckets.resolvedPct).toBe(0);
    expect(twoBuckets.reportedPct).toBe(67);
    expect(twoBuckets.checkingPct).toBe(33);
    expect(
      twoBuckets.reportedPct + twoBuckets.checkingPct + twoBuckets.resolvedPct
    ).toBe(100);

    const equalThree = computeQueueProportions({
      total: 3,
      reported: 1,
      checking: 1,
      resolved: 1,
    });
    expect(equalThree.reportedPct + equalThree.checkingPct + equalThree.resolvedPct).toBe(
      100
    );
    expect([equalThree.reportedPct, equalThree.checkingPct, equalThree.resolvedPct].sort()).toEqual([
      33, 33, 34,
    ]);

    const seedStats = computeQueueProportions({
      total: 4,
      reported: 2,
      checking: 1,
      resolved: 1,
    });
    expect(seedStats).toEqual({
      total: 4,
      reportedPct: 50,
      checkingPct: 25,
      resolvedPct: 25,
    });

    const sixTotal = computeQueueProportions({
      total: 6,
      reported: 1,
      checking: 2,
      resolved: 3,
    });
    expect(sixTotal).toEqual({
      total: 6,
      reportedPct: 17,
      checkingPct: 33,
      resolvedPct: 50,
    });
  });
});

describe('resolveSelectedTicketId', () => {
  const sample = createSeedTickets();

  it('preserves currentSelectedId when present in filtered tickets', () => {
    expect(resolveSelectedTicketId(sample, 'tkt-seed-003')).toBe('tkt-seed-003');
  });

  it('falls back to first ticket id when currentSelectedId is missing, null, or filtered out', () => {
    expect(resolveSelectedTicketId(sample, null)).toBe('tkt-seed-001');
    expect(resolveSelectedTicketId(sample, 'tkt-deleted')).toBe('tkt-seed-001');
  });

  it('returns null when ticket list is empty or non-array', () => {
    expect(resolveSelectedTicketId([], 'tkt-seed-001')).toBeNull();
    expect(resolveSelectedTicketId(null, 'tkt-seed-001')).toBeNull();
  });
});
