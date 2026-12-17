import React from 'react';
import {
  Plus,
  Database,
  GraduationCap,
  Wrench,
  Download,
  LogOut,
  Cloud,
  HardDrive,
  Heart,
  Layers,
} from 'lucide-react';
import { computeQueueProportions } from '../utils/ticketUtils';

const SHORT_FACILITY_LABELS = {
  'pc-lab': 'PC Lab RPL',
  'ac-kelas': 'AC Kelas',
  proyektor: 'Proyektor',
  'router-lab': 'Router & LAN',
  'meja-kursi': 'Meja & Kursi',
};

export default function WorkspaceBar({
  mode = 'student',
  onModeChange,
  stats,
  activeStatus = 'all',
  activeFacilityId = 'all',
  activeUrgency = 'all',
  watchedOnly = false,
  watchedCount = 0,
  openCountByFacility = {},
  facilities = [],
  extraCategory,
  onSelectStatus,
  onSelectFacility,
  onToggleUrgencyHigh,
  onToggleWatchedOnly,
  onOpenReport,
  onOpenBackup,
  onExportCsv,
  isCloudConnected = false,
  adminUser = null,
  onSignOut,
}) {
  const safeStats = {
    total: stats?.total ?? 0,
    reported: stats?.reported ?? 0,
    checking: stats?.checking ?? 0,
    resolved: stats?.resolved ?? 0,
    active:
      stats?.active ?? (stats?.reported ?? 0) + (stats?.checking ?? 0),
    criticalOpen: stats?.criticalOpen ?? stats?.highOpen ?? 0,
    resolvedRate: stats?.resolvedRate ?? 0,
  };

  const proportions = computeQueueProportions(safeStats);
  const extraId = extraCategory?.id || 'lainnya';
  const extraCode = extraCategory?.code || '06';
  const safeFacilities = Array.isArray(facilities) ? facilities : [];

  const statusLegend = [
    {
      key: 'all',
      label: 'Semua',
      count: safeStats.total,
      pct: null,
      swatchClass: 'border border-[#14171c]/40 bg-white',
    },
    {
      key: 'reported',
      label: '01 Dilaporkan',
      count: safeStats.reported,
      pct: proportions.reportedPct,
      swatchClass: 'bg-[#14171c]/25 border border-[#14171c]/25',
    },
    {
      key: 'checking',
      label: '02 Dicek',
      count: safeStats.checking,
      pct: proportions.checkingPct,
      swatchClass: 'status-checking-surface status-checking-hatch border border-[#14171c]/35',
    },
    {
      key: 'resolved',
      label: '03 Selesai',
      count: safeStats.resolved,
      pct: proportions.resolvedPct,
      swatchClass: 'bg-[#14171c]',
    },
  ];

  return (
    <section
      aria-label="Kontrol Ruang Kerja Sarpras"
      className="space-y-4 sm:space-y-5"
    >
      {/* Top Editorial Broadsheet Header + Compact Mode Switch & Utilities */}
      <div className="flex flex-col gap-4 border-b border-[#14171c]/15 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]">
              02 / Dispatch Pengaduan Sarpras
            </p>
            <span
              className={`inline-flex items-center gap-1.5 border px-2 py-0.5 font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.08em] ${
                isCloudConnected
                  ? 'border-[#14171c] bg-[#14171c] text-white'
                  : 'border-[#14171c]/25 bg-white/70 text-[#4f5762]'
              }`}
            >
              {isCloudConnected ? (
                <>
                  <Cloud className="h-3 w-3" aria-hidden="true" />
                  <span>Supabase Cloud Live</span>
                </>
              ) : (
                <>
                  <HardDrive className="h-3 w-3" aria-hidden="true" />
                  <span>Mode Lokal</span>
                </>
              )}
            </span>
          </div>

          <h2
            className="mt-2 font-['Archivo',system-ui,sans-serif] text-[clamp(26px,3.6vw,40px)] font-medium leading-[1.04] tracking-[-0.025em] text-[#14171c]"
            style={{ fontStretch: '115%' }}
          >
            Tiket &amp; Pemantauan Fasilitas
          </h2>
          <p className="mt-1.5 max-w-[60ch] text-[13.5px] leading-[1.5] text-[#4f5762]">
            {mode === 'admin'
              ? 'Mode Admin Sarpras aktif — pilih tiket di daftar kiri untuk verifikasi status, catatan teknisi, dan bukti perbaikan.'
              : 'Mode Siswa aktif — kirim laporan kerusakan dari HP dan klik baris tiket untuk meninjau progres perbaikan.'}
          </p>
        </div>

        {/* Compact Mode Switch + Utility Actions */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center lg:justify-end">
          <div
            role="tablist"
            aria-label="Pilih mode tampilan"
            className="inline-grid grid-cols-2 border border-[#14171c]/25 bg-[#f9fafb]/90"
          >
            <button
              type="button"
              role="tab"
              data-testid="mode-switch-student"
              aria-selected={mode === 'student'}
              onClick={() => onModeChange?.('student')}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 border-r border-[#14171c]/15 px-3.5 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.08em] transition-colors cursor-pointer ${
                mode === 'student'
                  ? 'bg-[#14171c] text-white'
                  : 'bg-transparent text-[#14171c] hover:bg-[#14171c]/[0.06]'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Siswa</span>
            </button>
            <button
              type="button"
              role="tab"
              data-testid="mode-switch-admin"
              aria-selected={mode === 'admin'}
              onClick={() => onModeChange?.('admin')}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3.5 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.08em] transition-colors cursor-pointer ${
                mode === 'admin'
                  ? 'bg-[#14171c] text-white'
                  : 'bg-transparent text-[#14171c] hover:bg-[#14171c]/[0.06]'
              }`}
            >
              <Wrench className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Admin</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="btn-open-report"
              onClick={onOpenReport}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 bg-[#14171c] px-4 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10.5px] font-medium uppercase tracking-[0.09em] text-white transition-colors hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#14171c] sm:flex-none cursor-pointer"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Lapor</span>
            </button>

            {onExportCsv && (
              <button
                type="button"
                data-testid="btn-export-csv"
                onClick={onExportCsv}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 border border-[#14171c] bg-transparent px-3.5 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.08em] text-[#14171c] transition-colors hover:bg-[#14171c] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#14171c] sm:flex-none cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Export CSV</span>
              </button>
            )}

            <button
              type="button"
              data-testid="btn-open-backup"
              onClick={onOpenBackup}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 border border-[#14171c]/35 bg-transparent px-3.5 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.08em] text-[#14171c] transition-colors hover:border-[#14171c] hover:bg-[#14171c] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#14171c] sm:flex-none cursor-pointer"
            >
              <Database className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Backup</span>
            </button>

            {adminUser && onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                title={`Keluar dari akun ${adminUser.email}`}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 border border-[#e0322b] bg-[#e0322b]/[0.06] px-3 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.08em] text-[#e0322b] transition-colors hover:bg-[#e0322b] hover:text-white cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Keluar Admin</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Broadsheet Queue Telemetry Strip (Replaces 4 KPI Square Boxes) */}
      <div className="border border-[#14171c]/18 bg-[#f9fafb]/86 backdrop-blur-[14px]">
        <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center lg:gap-8">
          {/* Oversized Active Queue Readout + Critical Indicator */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#14171c]/12 pb-4 lg:border-r lg:border-b-0 lg:pr-8 lg:pb-0">
            <div className="flex items-end gap-3.5">
              <span
                data-testid="broadsheet-active-count"
                className="font-['Archivo',system-ui,sans-serif] text-[clamp(40px,5vw,66px)] font-semibold leading-[0.86] tracking-[-0.04em] text-[#14171c]"
                style={{ fontStretch: '112%' }}
              >
                {String(safeStats.active).padStart(2, '0')}
              </span>
              <div className="min-w-0 pb-0.5">
                <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-semibold uppercase tracking-[0.09em] text-[#14171c]">
                  Antrean Aktif
                </p>
                <p className="mt-1 font-['Martian_Mono',ui-monospace,monospace] text-[10.5px] tracking-[0.02em] text-[#4f5762]">
                  {safeStats.resolved}/{safeStats.total} Tuntas · {safeStats.resolvedRate}%
                </p>
              </div>
            </div>

            {safeStats.criticalOpen > 0 && (
              <button
                type="button"
                data-testid="broadsheet-critical-badge"
                aria-pressed={activeUrgency === 'high'}
                onClick={onToggleUrgencyHigh}
                className={`inline-flex min-h-[44px] items-center gap-2 border px-3 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-semibold uppercase tracking-[0.08em] transition-colors cursor-pointer ${
                  activeUrgency === 'high'
                    ? 'border-[#e0322b] bg-[#e0322b] text-white'
                    : 'border-[#e0322b] bg-[#e0322b]/[0.07] text-[#e0322b] hover:bg-[#e0322b] hover:text-white'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 ${
                    activeUrgency === 'high' ? 'bg-white' : 'bg-[#e0322b]'
                  }`}
                />
                <span>{safeStats.criticalOpen} Kritis Terbuka</span>
              </button>
            )}
          </div>

          {/* Architectural Segmented Proportion Bar + Status Quick-Filter Legend */}
          <div className="min-w-0 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-['Martian_Mono',ui-monospace,monospace] text-[9.5px] uppercase tracking-[0.09em] text-[#4f5762]">
                Proporsi Status Antrean
              </span>
              <span className="font-['Martian_Mono',ui-monospace,monospace] text-[9.5px] uppercase tracking-[0.08em] text-[#14171c]">
                {safeStats.total} Total Tiket
              </span>
            </div>

            <div
              data-testid="broadsheet-proportion-bar"
              role="img"
              aria-label={`Proporsi status: ${safeStats.reported} dilaporkan (${proportions.reportedPct}%), ${safeStats.checking} dicek (${proportions.checkingPct}%), ${safeStats.resolved} selesai (${proportions.resolvedPct}%)`}
              className="flex h-3.5 w-full overflow-hidden border border-[#14171c]/25 bg-[#e6ebef]"
            >
              {proportions.reportedPct > 0 && (
                <div
                  style={{ width: `${proportions.reportedPct}%` }}
                  className="h-full bg-[#14171c]/25 transition-[width] duration-300"
                  title={`01 Dilaporkan: ${safeStats.reported} (${proportions.reportedPct}%)`}
                />
              )}
              {proportions.checkingPct > 0 && (
                <div
                  style={{ width: `${proportions.checkingPct}%` }}
                  className="status-checking-surface status-checking-hatch h-full border-x border-[#14171c]/25 transition-[width] duration-300"
                  title={`02 Dicek: ${safeStats.checking} (${proportions.checkingPct}%)`}
                />
              )}
              {proportions.resolvedPct > 0 && (
                <div
                  style={{ width: `${proportions.resolvedPct}%` }}
                  className="h-full bg-[#14171c] transition-[width] duration-300"
                  title={`03 Selesai: ${safeStats.resolved} (${proportions.resolvedPct}%)`}
                />
              )}
            </div>

            <div
              role="group"
              aria-label="Filter status broadsheet"
              className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap"
            >
              {statusLegend.map((item) => {
                const isSelected = activeStatus === item.key;
                const nextStatus =
                  isSelected && item.key !== 'all' ? 'all' : item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectStatus?.(nextStatus)}
                    className={`inline-flex min-h-[44px] items-center justify-between gap-1.5 border px-2 py-1.5 text-left font-['Martian_Mono',ui-monospace,monospace] text-[9.5px] uppercase tracking-[0.04em] transition-colors cursor-pointer sm:justify-start sm:gap-2 sm:px-2.5 sm:text-[10px] sm:tracking-[0.06em] ${
                      isSelected
                        ? 'border-[#14171c] bg-[#14171c] text-white'
                        : 'border-[#14171c]/18 bg-white/80 text-[#14171c] hover:border-[#14171c]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className={`h-2.5 w-2.5 shrink-0 ${item.swatchClass} ${
                          isSelected && item.key === 'resolved'
                            ? 'border border-white/60'
                            : ''
                        }`}
                      />
                      <span className="whitespace-nowrap">{item.label}</span>
                    </span>
                    <span
                      className={`shrink-0 font-semibold ${
                        isSelected ? 'text-white' : 'text-[#4f5762]'
                      }`}
                    >
                      {item.count}
                      {item.pct !== null && safeStats.total > 0 && (
                        <span className="hidden sm:inline">·{item.pct}%</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Clickable Visual 5-Facility Thumbnail Filter Strip + Lainnya + Dipantau */}
        <div
          role="group"
          aria-label="Filter visual berdasarkan fasilitas sekolah"
          className="border-t border-[#14171c]/12 bg-[#e6ebef]/45 p-2.5 sm:p-3"
        >
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {/* 00 Semua */}
            <button
              type="button"
              data-testid="facility-filter-all"
              aria-pressed={activeFacilityId === 'all'}
              onClick={() => onSelectFacility?.('all')}
              className={`flex min-h-[44px] items-center gap-2 border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                activeFacilityId === 'all'
                  ? 'border-[#14171c] bg-[#14171c] text-white'
                  : 'border-[#14171c]/18 bg-white/85 text-[#14171c] hover:border-[#14171c]'
              }`}
            >
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center border font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-semibold ${
                  activeFacilityId === 'all'
                    ? 'border-white/25 bg-white/10 text-white'
                    : 'border-[#14171c]/12 bg-[#e6ebef] text-[#14171c]'
                }`}
              >
                <Layers className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-['Archivo',system-ui,sans-serif] text-[12px] font-semibold leading-tight">
                  Semua
                </span>
                <span
                  className={`mt-0.5 block font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.06em] ${
                    activeFacilityId === 'all' ? 'text-white/75' : 'text-[#4f5762]'
                  }`}
                >
                  {safeStats.active} Aktif
                </span>
              </span>
            </button>

            {/* 5 Facilities with Real Cutout Thumbnails */}
            {safeFacilities.map((fac) => {
              const isSelected = activeFacilityId === fac.id;
              const openCount = openCountByFacility[fac.id] || 0;
              const shortName = SHORT_FACILITY_LABELS[fac.id] || fac.name;
              return (
                <button
                  key={fac.id}
                  type="button"
                  data-testid={`facility-filter-${fac.id}`}
                  aria-pressed={isSelected}
                  onClick={() =>
                    onSelectFacility?.(isSelected ? 'all' : fac.id)
                  }
                  className={`flex min-h-[44px] items-center gap-2 border px-2 py-1.5 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#14171c] bg-[#14171c] text-white'
                      : 'border-[#14171c]/18 bg-white/85 text-[#14171c] hover:border-[#14171c]'
                  }`}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden border border-[#14171c]/12 bg-[#e6ebef] p-1">
                    <img
                      src={fac.image}
                      alt={fac.name}
                      className="h-full w-full object-contain"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-['Archivo',system-ui,sans-serif] text-[12px] font-semibold leading-tight">
                      {shortName}
                    </span>
                    <span
                      className={`mt-0.5 block font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.06em] ${
                        isSelected ? 'text-white/75' : 'text-[#4f5762]'
                      }`}
                    >
                      {fac.code} · {openCount} Open
                    </span>
                  </span>
                </button>
              );
            })}

            {/* 06 Lainnya */}
            <button
              type="button"
              data-testid="facility-filter-lainnya"
              aria-pressed={activeFacilityId === extraId}
              onClick={() =>
                onSelectFacility?.(
                  activeFacilityId === extraId ? 'all' : extraId
                )
              }
              className={`flex min-h-[44px] items-center gap-2 border px-2 py-1.5 text-left transition-colors cursor-pointer ${
                activeFacilityId === extraId
                  ? 'border-[#14171c] bg-[#14171c] text-white'
                  : 'border-[#14171c]/18 bg-white/85 text-[#14171c] hover:border-[#14171c]'
              }`}
            >
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center border ${
                  activeFacilityId === extraId
                    ? 'border-white/25 bg-white/10 text-white'
                    : 'border-[#14171c]/12 bg-[#e6ebef] text-[#14171c]'
                }`}
              >
                <Wrench className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-['Archivo',system-ui,sans-serif] text-[12px] font-semibold leading-tight">
                  Lainnya
                </span>
                <span
                  className={`mt-0.5 block font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.06em] ${
                    activeFacilityId === extraId ? 'text-white/75' : 'text-[#4f5762]'
                  }`}
                >
                  {extraCode} · {openCountByFacility[extraId] || 0} Open
                </span>
              </span>
            </button>

            {/* Dipantau Heart Filter Button (always rendered even when watchedCount === 0) */}
            <button
              type="button"
              data-testid="watched-filter-btn"
              aria-pressed={Boolean(watchedOnly)}
              onClick={onToggleWatchedOnly}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 border px-2.5 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-semibold uppercase tracking-[0.07em] transition-colors cursor-pointer ${
                watchedOnly
                  ? 'border-[#e0322b] bg-[#e0322b] text-white'
                  : 'border-[#e0322b]/45 bg-[#e0322b]/[0.06] text-[#e0322b] hover:bg-[#e0322b] hover:text-white'
              }`}
            >
              <Heart className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
              <span className="truncate">Dipantau ({watchedCount})</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
