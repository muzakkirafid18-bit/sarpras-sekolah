import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { FACILITIES, EXTRA_CATEGORY } from '../data/facilities.js';
import { createSeedTickets } from '../data/seedTickets.js';
import WorkspaceBar from './WorkspaceBar.jsx';
import TicketList from './TicketList.jsx';
import DispatchRow from './DispatchRow.jsx';
import TicketDossier from './TicketDossier.jsx';

const noop = () => {};

const BASE_STATS = {
  total: 4,
  reported: 2,
  checking: 1,
  resolved: 1,
  active: 3,
  open: 3,
  criticalOpen: 2,
  resolvedRate: 25,
};

const OPEN_BY_FACILITY = {
  'pc-lab': 1,
  'ac-kelas': 1,
  proyektor: 0,
  'router-lab': 1,
  'meja-kursi': 0,
  lainnya: 0,
};

const TICKETS_WITH_PHOTOS = createSeedTickets().map((t, idx) =>
  idx === 0
    ? {
        ...t,
        technicianNote: 'PSU sedang diperiksa teknisi.',
        photoBefore: 'data:image/png;base64,AAAA',
        photoAfter: 'data:image/png;base64,BBBB',
        updatedAt: '2026-12-11T03:00:00.000Z',
        resolvedAt: '2026-12-11T05:00:00.000Z',
      }
    : t
);

describe('WorkspaceBar (SSR)', () => {
  it('renders broadsheet counter, proportion bar, 5 facility PNG thumbnails + lainnya, watched filter, mode switch, and utility actions', () => {
    const html = renderToStaticMarkup(
      <WorkspaceBar
        mode="student"
        onModeChange={noop}
        stats={BASE_STATS}
        activeStatus="all"
        activeFacilityId="all"
        activeUrgency="all"
        watchedOnly={false}
        watchedCount={0}
        openCountByFacility={OPEN_BY_FACILITY}
        facilities={FACILITIES}
        extraCategory={EXTRA_CATEGORY}
        onSelectStatus={noop}
        onSelectFacility={noop}
        onToggleUrgencyHigh={noop}
        onToggleWatchedOnly={noop}
        onOpenReport={noop}
        onOpenBackup={noop}
        onExportCsv={noop}
        isCloudConnected={false}
        adminUser={null}
        onSignOut={noop}
      />
    );

    expect(html).toContain('data-testid="broadsheet-active-count"');
    expect(html).toContain('03');
    expect(html).toContain('Antrean Aktif');
    expect(html).toContain('1/4 Tuntas · 25%');

    expect(html).toContain('data-testid="broadsheet-critical-badge"');
    expect(html).toContain('2 Kritis Terbuka');

    expect(html).toContain('data-testid="broadsheet-proportion-bar"');
    expect(html).toContain('Semua');
    expect(html).toContain('01 Dilaporkan');
    expect(html).toContain('02 Dicek');
    expect(html).toContain('03 Selesai');

    expect(html).toContain('role="tablist"');
    expect(html).toContain('data-testid="mode-switch-student"');
    expect(html).toContain('data-testid="mode-switch-admin"');
    expect(html).toContain('data-testid="btn-open-report"');
    expect(html).toContain('+ Lapor');
    expect(html).toContain('data-testid="btn-export-csv"');
    expect(html).toContain('Export CSV');
    expect(html).toContain('data-testid="btn-open-backup"');
    expect(html).toContain('Backup');

    expect(html).toContain('data-testid="facility-filter-all"');
    for (const fac of FACILITIES) {
      expect(html).toContain(`data-testid="facility-filter-${fac.id}"`);
      expect(html).toContain(fac.image);
    }
    expect(html).toContain('data-testid="facility-filter-lainnya"');

    // Dipantau button always rendered even when watchedCount is 0
    expect(html).toContain('data-testid="watched-filter-btn"');
    expect(html).toContain('Dipantau (0)');
    expect(html).not.toContain('Keluar Admin');
  });

  it('renders Keluar Admin and watched count when adminUser is signed in', () => {
    const html = renderToStaticMarkup(
      <WorkspaceBar
        mode="admin"
        onModeChange={noop}
        stats={{ ...BASE_STATS, criticalOpen: 0 }}
        activeStatus="reported"
        activeFacilityId="pc-lab"
        activeUrgency="all"
        watchedOnly={true}
        watchedCount={2}
        openCountByFacility={OPEN_BY_FACILITY}
        facilities={FACILITIES}
        extraCategory={EXTRA_CATEGORY}
        onSelectStatus={noop}
        onSelectFacility={noop}
        onToggleUrgencyHigh={noop}
        onToggleWatchedOnly={noop}
        onOpenReport={noop}
        onOpenBackup={noop}
        onExportCsv={noop}
        isCloudConnected={true}
        adminUser={{ email: 'admin@sarpras.id' }}
        onSignOut={noop}
      />
    );

    expect(html).not.toContain('data-testid="broadsheet-critical-badge"');
    expect(html).toContain('Dipantau (2)');
    expect(html).toContain('Keluar Admin');
  });
});

describe('TicketList + DispatchRow + TicketDossier (SSR)', () => {
  const defaultFilters = {
    search: '',
    facilityId: 'all',
    status: 'all',
    urgency: 'all',
    watchedOnly: false,
    sortBy: 'newest',
  };

  it('renders master-detail split, sarpras-tickets anchor, dispatch table, dossier inspector, and properly ordered dialogs', () => {
    const html = renderToStaticMarkup(
      <TicketList
        tickets={TICKETS_WITH_PHOTOS}
        totalCount={TICKETS_WITH_PHOTOS.length}
        facilities={FACILITIES}
        extraCategory={EXTRA_CATEGORY}
        mode="student"
        filters={defaultFilters}
        watchedIds={['pc-lab']}
        onFiltersChange={noop}
        onResetFilters={noop}
        onUpdateStatus={noop}
        onUpdateTicket={noop}
        onEditTicket={noop}
        onDeleteTicket={noop}
        onOpenReport={noop}
      />
    );

    expect(html).toContain('id="sarpras-tickets"');
    expect(html).toContain('data-testid="ticket-search-input"');
    expect(html).not.toContain('<select');

    expect(html).toContain('data-testid="dispatch-table"');
    expect(html).toContain('data-testid="dispatch-row-tkt-seed-001"');
    expect(html).toContain('aria-current="true"');
    expect(html).toContain('SRP-001');
    expect(html).toContain('SRP-002');

    expect(html).toContain('data-testid="ticket-dossier"');
    expect(html).toContain('Lapor:');
    expect(html).toContain('Update:');
    expect(html).toContain('Selesai:');
    expect(html).toContain('PSU sedang diperiksa teknisi.');
    expect(html).toContain('data-testid="zoom-photo-before"');
    expect(html).toContain('data-testid="zoom-photo-after"');

    // Student mode must not render admin dossier controls
    expect(html).not.toContain('data-testid="dossier-admin-controls"');

    // Lightbox dialog must appear after mobile dossier dialog in DOM order
    const mobileIdx = html.indexOf('data-testid="mobile-dossier-dialog"');
    const lightboxIdx = html.indexOf('data-testid="photo-lightbox"');
    expect(mobileIdx).toBeGreaterThan(-1);
    expect(lightboxIdx).toBeGreaterThan(mobileIdx);
  });

  it('renders admin controls inside dossier when mode is admin', () => {
    const html = renderToStaticMarkup(
      <TicketList
        tickets={TICKETS_WITH_PHOTOS}
        totalCount={TICKETS_WITH_PHOTOS.length}
        facilities={FACILITIES}
        extraCategory={EXTRA_CATEGORY}
        mode="admin"
        filters={defaultFilters}
        watchedIds={[]}
        onFiltersChange={noop}
        onResetFilters={noop}
        onUpdateStatus={noop}
        onUpdateTicket={noop}
        onEditTicket={noop}
        onDeleteTicket={noop}
        onOpenReport={noop}
      />
    );

    expect(html).toContain('data-testid="dossier-admin-controls"');
    expect(html).toContain('Simpan Catatan');
    expect(html).toContain('Hapus Bukti');
    expect(html).toContain('Edit');
    expect(html).toContain('Hapus');
  });

  it('renders empty state cleanly without dispatch table or dossier when filtered list is empty', () => {
    const html = renderToStaticMarkup(
      <TicketList
        tickets={[]}
        totalCount={4}
        facilities={FACILITIES}
        extraCategory={EXTRA_CATEGORY}
        mode="student"
        filters={{ ...defaultFilters, search: 'tidak-ada' }}
        watchedIds={[]}
        onFiltersChange={noop}
        onResetFilters={noop}
        onUpdateStatus={noop}
        onUpdateTicket={noop}
        onEditTicket={noop}
        onDeleteTicket={noop}
        onOpenReport={noop}
      />
    );

    expect(html).toContain('id="sarpras-tickets"');
    expect(html).not.toContain('data-testid="dispatch-table"');
    expect(html).not.toContain('data-testid="ticket-dossier"');
    expect(html).toContain('Reset Filter');
    expect(html).toContain('Buat Laporan Baru');
  });

  it('renders standalone DispatchRow and TicketDossier cleanly', () => {
    const ticket = TICKETS_WITH_PHOTOS[0];
    const rowHtml = renderToStaticMarkup(
      <DispatchRow
        ticket={ticket}
        facility={FACILITIES[0]}
        isSelected={true}
        onSelect={noop}
      />
    );
    expect(rowHtml).toContain('data-testid="dispatch-row-tkt-seed-001"');
    expect(rowHtml).toContain('aria-current="true"');
    expect(rowHtml).toContain('01');

    const dossierHtml = renderToStaticMarkup(
      <TicketDossier
        ticket={ticket}
        facility={FACILITIES[0]}
        mode="admin"
        onUpdateStatus={noop}
        onUpdateTicket={noop}
        onEditTicket={noop}
        onDeleteTicket={noop}
        onZoomPhoto={noop}
      />
    );
    expect(dossierHtml).toContain('data-testid="ticket-dossier"');
    expect(dossierHtml).toContain('data-testid="dossier-admin-controls"');
    expect(dossierHtml).toContain('data-testid="zoom-photo-before"');
    expect(dossierHtml).toContain('data-testid="zoom-photo-after"');
  });
});
