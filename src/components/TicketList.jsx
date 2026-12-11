import React, { useEffect, useRef, useState } from 'react';
import { Search, X, RotateCcw, Plus } from 'lucide-react';
import DispatchRow from './DispatchRow';
import TicketDossier from './TicketDossier';
import { resolveSelectedTicketId } from '../utils/ticketUtils';

const URGENCY_FILTER_OPTIONS = [
  { value: 'all', label: 'Semua' },
  { value: 'high', label: 'Kritis' },
  { value: 'medium', label: 'Sedang' },
  { value: 'low', label: 'Ringan' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Terbaru' },
  { value: 'urgency', label: 'Urgensi' },
  { value: 'status', label: 'Status' },
];

export default function TicketList({
  tickets = [],
  totalCount,
  facilities = [],
  extraCategory = {
    id: 'lainnya',
    code: '06',
    name: 'Fasilitas Lainnya',
    category: 'Umum',
  },
  mode = 'student',
  filters = {},
  selectedTicketId,
  onSelectTicket,
  onFiltersChange,
  onResetFilters,
  onUpdateStatus,
  onUpdateTicket,
  onEditTicket,
  onDeleteTicket,
  onOpenReport,
}) {
  const safeTickets = Array.isArray(tickets) ? tickets : [];
  const safeTotalCount =
    typeof totalCount === 'number' ? totalCount : safeTickets.length;
  const safeFilters = {
    search: filters?.search ?? '',
    facilityId: filters?.facilityId ?? 'all',
    status: filters?.status ?? 'all',
    urgency: filters?.urgency ?? 'all',
    watchedOnly: Boolean(filters?.watchedOnly),
    sortBy: filters?.sortBy ?? 'newest',
  };

  const [internalSelectedId, setInternalSelectedId] = useState(null);
  const [mobileDossierOpen, setMobileDossierOpen] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);

  const mobileDialogRef = useRef(null);
  const lightboxRef = useRef(null);

  const isControlledSelection = selectedTicketId !== undefined;
  const currentSelectedId = isControlledSelection
    ? selectedTicketId
    : internalSelectedId;

  const effectiveSelectedId = resolveSelectedTicketId(
    safeTickets,
    currentSelectedId
  );
  const selectedTicket =
    safeTickets.find((item) => item && item.id === effectiveSelectedId) || null;

  const allCategories = [
    ...(Array.isArray(facilities) ? facilities : []),
    extraCategory,
  ];
  const facilityMap = Object.fromEntries(
    allCategories.map((item) => [item.id, item])
  );

  const hasActiveFilters =
    Boolean(safeFilters.search.trim()) ||
    safeFilters.facilityId !== 'all' ||
    safeFilters.status !== 'all' ||
    safeFilters.urgency !== 'all' ||
    Boolean(safeFilters.watchedOnly) ||
    safeFilters.sortBy !== 'newest';

  // Sync mobile dossier <dialog> state
  useEffect(() => {
    const dialog = mobileDialogRef.current;
    if (!dialog) return;
    if (mobileDossierOpen && selectedTicket) {
      if (!dialog.open && typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
    } else if (dialog.open && typeof dialog.close === 'function') {
      dialog.close();
    }
  }, [mobileDossierOpen, selectedTicket]);

  // Close mobile dossier dialog if selectedTicket disappears
  useEffect(() => {
    if (mobileDossierOpen && !selectedTicket) {
      setMobileDossierOpen(false);
    }
  }, [mobileDossierOpen, selectedTicket]);

  // Auto-close mobile dossier dialog when viewport widens to lg+ (1024px+)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mql = window.matchMedia('(min-width: 1024px)');
    const handleViewportChange = (event) => {
      if (event.matches) {
        setMobileDossierOpen(false);
      }
    };
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', handleViewportChange);
      return () => mql.removeEventListener('change', handleViewportChange);
    }
    mql.addListener(handleViewportChange);
    return () => mql.removeListener(handleViewportChange);
  }, []);

  // Sync photo lightbox <dialog> state
  useEffect(() => {
    const dialog = lightboxRef.current;
    if (!dialog) return;
    if (lightboxPhoto) {
      if (!dialog.open && typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
    } else if (dialog.open && typeof dialog.close === 'function') {
      dialog.close();
    }
  }, [lightboxPhoto]);

  const updateFilter = (key, value) => {
    onFiltersChange?.({ ...safeFilters, [key]: value });
  };

  const handleSelectRow = (ticketId) => {
    if (onSelectTicket) {
      onSelectTicket(ticketId);
    } else {
      setInternalSelectedId(ticketId);
    }

    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      !window.matchMedia('(min-width: 1024px)').matches
    ) {
      setMobileDossierOpen(true);
    }
  };

  const handleDeleteTicket = (ticket) => {
    setMobileDossierOpen(false);
    return onDeleteTicket?.(ticket);
  };

  return (
    <section
      id="sarpras-tickets"
      aria-label="Daftar Tiket Pengaduan Sarpras"
      className="space-y-4 sm:space-y-5"
    >
      {/* Micro Search, Urgency & Sort Strip (Replaces 4-<select> Dropdown Toolbar) */}
      <div className="border border-[#14171c]/15 bg-[#f9fafb]/84 p-3.5 backdrop-blur-[14px] sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Input */}
          <div className="relative min-w-0 flex-1 lg:max-w-[420px]">
            <label htmlFor="ticket-search" className="sr-only">
              Cari tiket berdasarkan kode, judul, ruangan, atau pelapor
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#4f5762]"
              aria-hidden="true"
            />
            <input
              id="ticket-search"
              data-testid="ticket-search-input"
              type="search"
              value={safeFilters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              placeholder="Cari kode SRP-001, judul, ruangan, pelapor..."
              className="min-h-[44px] w-full border border-[#14171c]/20 bg-white pr-11 pl-10 text-[16px] text-[#14171c] placeholder:text-[#4f5762]/70 focus:border-[#14171c] focus:outline-none sm:text-[13.5px]"
            />
            {safeFilters.search && (
              <button
                type="button"
                onClick={() => updateFilter('search', '')}
                aria-label="Hapus kata kunci pencarian"
                className="absolute top-1/2 right-0 grid h-11 w-11 -translate-y-1/2 place-items-center text-[#4f5762] hover:text-[#14171c] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Urgency Pills & Sort Buttons */}
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center lg:justify-end">
            <div
              role="group"
              aria-label="Filter tingkat urgensi"
              className="grid grid-cols-4 border border-[#14171c]/18 bg-white sm:inline-flex"
            >
              {URGENCY_FILTER_OPTIONS.map((opt, idx) => {
                const isActive = safeFilters.urgency === opt.value;
                const isHigh = opt.value === 'high';
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => updateFilter('urgency', opt.value)}
                    className={`min-h-[44px] px-2.5 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[9.5px] font-medium uppercase tracking-[0.06em] transition-colors cursor-pointer sm:px-3 ${
                      idx > 0 ? 'border-l border-[#14171c]/12' : ''
                    } ${
                      isActive
                        ? isHigh
                          ? 'bg-[#e0322b] text-white'
                          : 'bg-[#14171c] text-white'
                        : isHigh
                          ? 'text-[#e0322b] hover:bg-[#e0322b]/[0.08]'
                          : 'text-[#14171c] hover:bg-[#14171c]/[0.05]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Urutkan tiket"
              className="grid grid-cols-3 border border-[#14171c]/18 bg-white sm:inline-flex"
            >
              {SORT_OPTIONS.map((opt, idx) => {
                const isActive = safeFilters.sortBy === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => updateFilter('sortBy', opt.value)}
                    className={`min-h-[44px] px-2.5 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[9.5px] font-medium uppercase tracking-[0.06em] transition-colors cursor-pointer sm:px-3 ${
                      idx > 0 ? 'border-l border-[#14171c]/12' : ''
                    } ${
                      isActive
                        ? 'bg-[#14171c] text-white'
                        : 'text-[#4f5762] hover:bg-[#14171c]/[0.05] hover:text-[#14171c]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Result Count & Reset Bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#14171c]/10 pt-2.5">
          <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]">
            Menampilkan{' '}
            <strong className="font-semibold text-[#14171c]">
              {safeTickets.length}
            </strong>{' '}
            dari {safeTotalCount} tiket
          </p>

          {hasActiveFilters && onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex min-h-[44px] items-center gap-1.5 border border-[#14171c]/25 bg-white px-3.5 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.08em] text-[#14171c] transition-colors hover:border-[#14171c] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>
      </div>

      {/* Empty State vs 56/44 Master-Detail Dispatch Split */}
      {safeTickets.length === 0 ? (
        <div className="flex flex-col items-center justify-center border border-[#14171c]/15 bg-[#f9fafb]/84 px-6 py-14 text-center backdrop-blur-[14px]">
          <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]">
            {safeTotalCount === 0
              ? '00 / Belum Ada Laporan'
              : '00 / Tidak Ada Hasil Cocok'}
          </p>
          <h3
            className="mt-2 font-['Archivo',system-ui,sans-serif] text-[22px] font-medium tracking-[-0.02em] text-[#14171c]"
            style={{ fontStretch: '112%' }}
          >
            {safeTotalCount === 0
              ? 'Belum ada tiket kerusakan tercatat'
              : 'Tidak ada tiket sesuai filter saat ini'}
          </h3>
          <p className="mt-2 max-w-[44ch] text-[14px] leading-[1.5] text-[#4f5762]">
            {safeTotalCount === 0
              ? 'Mulai laporkan kerusakan komputer, AC, proyektor, jaringan, atau furnitur ruang belajar agar segera ditangani.'
              : 'Coba ubah kata kunci pencarian atau reset filter untuk melihat seluruh tiket pengaduan.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {hasActiveFilters && onResetFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex min-h-[44px] items-center gap-2 border border-[#14171c] bg-transparent px-4 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.09em] text-[#14171c] hover:bg-[#14171c] hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Filter</span>
              </button>
            )}
            {onOpenReport && (
              <button
                type="button"
                onClick={onOpenReport}
                className="inline-flex min-h-[44px] items-center gap-2 bg-[#14171c] px-5 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.09em] text-white hover:bg-black cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Buat Laporan Baru</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,56fr)_minmax(0,44fr)]">
          {/* Left (~56%): Swiss Industrial Dispatch Index Table */}
          <div
            data-testid="dispatch-table"
            className="min-w-0 border border-[#14171c]/18 bg-[#f9fafb]/84 backdrop-blur-[14px]"
          >
            {/* Table Column Header (sm+) */}
            <div className="hidden border-b border-[#14171c]/15 bg-[#e6ebef]/65 px-4 py-2.5 font-['Martian_Mono',ui-monospace,monospace] text-[9.5px] font-semibold uppercase tracking-[0.09em] text-[#4f5762] sm:grid sm:grid-cols-[84px_minmax(0,1fr)_118px_126px] sm:items-center sm:gap-3">
              <span>Kode</span>
              <span>Laporan &amp; Lokasi</span>
              <span>Status</span>
              <span className="text-right">Waktu</span>
            </div>

            <div role="list" aria-label="Indeks tiket dispatch">
              {safeTickets.map((ticket) => (
                <div key={ticket.id} role="listitem">
                  <DispatchRow
                    ticket={ticket}
                    facility={facilityMap[ticket.facilityId] || extraCategory}
                    isSelected={ticket.id === effectiveSelectedId}
                    onSelect={handleSelectRow}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Right (~44%): Sticky Work-Order Dossier Inspector (Desktop lg+) */}
          <div className="hidden min-w-0 lg:block lg:sticky lg:top-6">
            {selectedTicket && (
              <TicketDossier
                ticket={selectedTicket}
                facility={
                  facilityMap[selectedTicket.facilityId] || extraCategory
                }
                mode={mode}
                idPrefix="desktop-dossier"
                onUpdateStatus={onUpdateStatus}
                onUpdateTicket={onUpdateTicket}
                onEditTicket={onEditTicket}
                onDeleteTicket={handleDeleteTicket}
                onZoomPhoto={setLightboxPhoto}
              />
            )}
          </div>
        </div>
      )}

      {/* Mobile Dossier Sheet/Dialog (< lg) */}
      <dialog
        ref={mobileDialogRef}
        data-testid="mobile-dossier-dialog"
        onCancel={(e) => {
          e.preventDefault();
          setMobileDossierOpen(false);
        }}
        onClick={(e) => {
          if (e.target === mobileDialogRef.current) {
            setMobileDossierOpen(false);
          }
        }}
        aria-label={
          selectedTicket
            ? `Detail Tiket ${selectedTicket.code}`
            : 'Detail Tiket Sarpras'
        }
        className="m-auto w-[min(640px,96vw)] max-w-none max-h-[92dvh] overflow-hidden border border-[#14171c]/25 bg-[#f7f8fa] p-0 text-[#14171c] shadow-[0_40px_80px_-34px_rgba(10,12,16,0.65)] backdrop:bg-[#14171c]/65 backdrop:backdrop-blur-[6px]"
      >
        {mobileDossierOpen && selectedTicket && (
          <div className="flex max-h-[92dvh] flex-col">
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#14171c]/15 bg-[#f7f8fa] px-4 py-3">
              <div className="min-w-0">
                <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-semibold uppercase tracking-[0.09em] text-[#4f5762]">
                  Work-Order Dossier · {selectedTicket.code}
                </p>
                <p className="truncate font-['Archivo',system-ui,sans-serif] text-[15px] font-semibold text-[#14171c]">
                  {selectedTicket.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileDossierOpen(false)}
                aria-label="Tutup detail tiket"
                className="grid h-11 w-11 shrink-0 place-items-center border border-[#14171c] text-[#14171c] transition-colors hover:bg-[#14171c] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 sm:p-4">
              <TicketDossier
                ticket={selectedTicket}
                facility={
                  facilityMap[selectedTicket.facilityId] || extraCategory
                }
                mode={mode}
                idPrefix="mobile-dossier"
                onUpdateStatus={onUpdateStatus}
                onUpdateTicket={onUpdateTicket}
                onEditTicket={(t) => {
                  setMobileDossierOpen(false);
                  onEditTicket?.(t);
                }}
                onDeleteTicket={handleDeleteTicket}
                onZoomPhoto={setLightboxPhoto}
              />
            </div>
          </div>
        )}
      </dialog>

      {/* Photo Lightbox Dialog (Rendered AFTER mobile-dossier-dialog in DOM order) */}
      <dialog
        ref={lightboxRef}
        data-testid="photo-lightbox"
        onCancel={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setLightboxPhoto(null);
        }}
        onClick={(e) => {
          if (e.target === lightboxRef.current) {
            setLightboxPhoto(null);
          }
        }}
        aria-label={
          lightboxPhoto
            ? `${lightboxPhoto.code} ${lightboxPhoto.label}`
            : 'Pratinjau foto'
        }
        className="m-auto w-[min(860px,96vw)] max-w-none max-h-[92dvh] overflow-hidden border border-[#14171c]/25 bg-[#f7f8fa] p-0 text-[#14171c] shadow-[0_40px_80px_-34px_rgba(10,12,16,0.65)] backdrop:bg-[#14171c]/65 backdrop:backdrop-blur-[6px]"
      >
        {lightboxPhoto && (
          <div className="flex max-h-[92dvh] flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-[#14171c]/12 px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]">
                  {lightboxPhoto.code} · {lightboxPhoto.label}
                </p>
                <p className="truncate font-['Archivo',system-ui,sans-serif] text-[15px] font-medium text-[#14171c]">
                  {lightboxPhoto.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Tutup pratinjau foto"
                className="grid h-11 w-11 shrink-0 place-items-center border border-[#14171c] text-[#14171c] transition-colors hover:bg-[#14171c] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto bg-[#e6ebef] p-3 sm:p-5">
              <img
                src={lightboxPhoto.src}
                alt={`${lightboxPhoto.label} - ${lightboxPhoto.title}`}
                className="max-h-[74dvh] w-auto max-w-full object-contain"
              />
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
