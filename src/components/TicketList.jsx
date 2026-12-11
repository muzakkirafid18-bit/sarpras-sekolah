import { useEffect, useRef, useState } from 'react';
import { Search, X, RotateCcw, Plus, Heart } from 'lucide-react';
import TicketCard from './TicketCard';

export default function TicketList({
  tickets,
  totalCount,
  facilities,
  extraCategory,
  mode,
  filters,
  watchedIds = [],
  onFiltersChange,
  onResetFilters,
  onUpdateStatus,
  onUpdateTicket,
  onEditTicket,
  onDeleteTicket,
  onOpenReport,
}) {
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const lightboxRef = useRef(null);

  const allCategories = [...facilities, extraCategory];
  const facilityMap = Object.fromEntries(
    allCategories.map((item) => [item.id, item])
  );

  const hasActiveFilters =
    Boolean(filters.search?.trim()) ||
    filters.facilityId !== 'all' ||
    filters.status !== 'all' ||
    filters.urgency !== 'all' ||
    Boolean(filters.watchedOnly) ||
    filters.sortBy !== 'newest';

  useEffect(() => {
    const dialog = lightboxRef.current;
    if (!dialog) return;
    if (lightboxPhoto) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [lightboxPhoto]);

  const updateFilter = (key, value) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  return (
    <section
      id="sarpras-tickets"
      aria-label="Daftar Tiket Pengaduan Sarpras"
      className="space-y-5"
    >
      {/* Search & Filter Architectural Toolbar */}
      <div className="border border-[#14171c]/15 bg-[#f9fafb]/84 p-3.5 backdrop-blur-[14px] sm:p-4">
        <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-12">
          {/* Search Input */}
          <div className="relative lg:col-span-4">
            <label htmlFor="ticket-search" className="sr-only">
              Cari tiket berdasarkan kode, judul, ruangan, atau pelapor
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#4f5762]"
              aria-hidden="true"
            />
            <input
              id="ticket-search"
              type="search"
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              placeholder="Cari kode SRP-001, judul, ruangan, pelapor..."
              className="min-h-[44px] w-full border border-[#14171c]/20 bg-white pr-10 pl-10 text-[16px] text-[#14171c] placeholder:text-[#4f5762]/70 focus:border-[#14171c] focus:outline-none sm:text-[13.5px]"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => updateFilter('search', '')}
                aria-label="Hapus kata kunci pencarian"
                className="absolute top-1/2 right-1.5 grid h-8 w-8 -translate-y-1/2 place-items-center text-[#4f5762] hover:text-[#14171c] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Filter: Facility */}
          <div className="lg:col-span-2">
            <label htmlFor="filter-facility" className="sr-only">
              Filter fasilitas
            </label>
            <select
              id="filter-facility"
              value={filters.facilityId}
              onChange={(e) => updateFilter('facilityId', e.target.value)}
              className="min-h-[44px] w-full border border-[#14171c]/20 bg-white px-3 text-[16px] text-[#14171c] focus:border-[#14171c] focus:outline-none sm:text-[13px]"
            >
              <option value="all">Semua Fasilitas</option>
              {allCategories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.code} · {item.name}
                </option>
              ))}
            </select>
          </div>

          {/* Filter: Status */}
          <div className="lg:col-span-2">
            <label htmlFor="filter-status" className="sr-only">
              Filter status
            </label>
            <select
              id="filter-status"
              value={filters.status}
              onChange={(e) => updateFilter('status', e.target.value)}
              className="min-h-[44px] w-full border border-[#14171c]/20 bg-white px-3 text-[16px] text-[#14171c] focus:border-[#14171c] focus:outline-none sm:text-[13px]"
            >
              <option value="all">Semua Status</option>
              <option value="reported">01 Dilaporkan</option>
              <option value="checking">02 Dicek</option>
              <option value="resolved">03 Selesai</option>
            </select>
          </div>

          {/* Filter: Urgency */}
          <div className="lg:col-span-2">
            <label htmlFor="filter-urgency" className="sr-only">
              Filter urgensi
            </label>
            <select
              id="filter-urgency"
              value={filters.urgency}
              onChange={(e) => updateFilter('urgency', e.target.value)}
              className="min-h-[44px] w-full border border-[#14171c]/20 bg-white px-3 text-[16px] text-[#14171c] focus:border-[#14171c] focus:outline-none sm:text-[13px]"
            >
              <option value="all">Semua Urgensi</option>
              <option value="high">Kritis</option>
              <option value="medium">Sedang</option>
              <option value="low">Ringan</option>
            </select>
          </div>

          {/* Sort */}
          <div className="lg:col-span-2">
            <label htmlFor="filter-sort" className="sr-only">
              Urutkan tiket
            </label>
            <select
              id="filter-sort"
              value={filters.sortBy}
              onChange={(e) => updateFilter('sortBy', e.target.value)}
              className="min-h-[44px] w-full border border-[#14171c]/20 bg-white px-3 text-[16px] text-[#14171c] focus:border-[#14171c] focus:outline-none sm:text-[13px]"
            >
              <option value="newest">Urut: Terbaru</option>
              <option value="urgency">Urut: Urgensi Tertinggi</option>
            </select>
          </div>
        </div>

        {/* Result Count, Watched Filter & Reset Row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#14171c]/10 pt-3">
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]">
              Menampilkan{' '}
              <strong className="font-semibold text-[#14171c]">
                {tickets.length}
              </strong>{' '}
              dari {totalCount} tiket
            </p>

            {watchedIds.length > 0 && (
              <button
                type="button"
                aria-pressed={Boolean(filters.watchedOnly)}
                onClick={() => updateFilter('watchedOnly', !filters.watchedOnly)}
                className={`inline-flex min-h-[34px] items-center gap-1.5 border px-2.5 py-1 font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.08em] transition-colors cursor-pointer ${
                  filters.watchedOnly
                    ? 'border-[#e0322b] bg-[#e0322b] text-white'
                    : 'border-[#e0322b]/45 bg-[#e0322b]/[0.06] text-[#e0322b] hover:bg-[#e0322b] hover:text-white'
                }`}
              >
                <Heart className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>Dipantau ({watchedIds.length})</span>
              </button>
            )}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#14171c]/25 bg-white px-3 py-1 font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.08em] text-[#14171c] transition-colors hover:border-[#14171c] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>
      </div>

      {/* Ticket Grid or Empty State */}
      {tickets.length === 0 ? (
        <div className="flex flex-col items-center justify-center border border-[#14171c]/15 bg-[#f9fafb]/84 px-6 py-14 text-center backdrop-blur-[14px]">
          <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]">
            {totalCount === 0
              ? '00 / Belum Ada Laporan'
              : '00 / Tidak Ada Hasil Cocok'}
          </p>
          <h3
            className="mt-2 font-['Archivo',system-ui,sans-serif] text-[22px] font-medium tracking-[-0.02em] text-[#14171c]"
            style={{ fontStretch: '112%' }}
          >
            {totalCount === 0
              ? 'Belum ada tiket kerusakan tercatat'
              : 'Tidak ada tiket sesuai filter saat ini'}
          </h3>
          <p className="mt-2 max-w-[44ch] text-[14px] leading-[1.5] text-[#4f5762]">
            {totalCount === 0
              ? 'Mulai laporkan kerusakan komputer, AC, proyektor, jaringan, atau furnitur ruang belajar agar segera ditangani.'
              : 'Coba ubah kata kunci pencarian atau reset filter untuk melihat seluruh tiket pengaduan.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex min-h-[44px] items-center gap-2 border border-[#14171c] bg-transparent px-4 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.09em] text-[#14171c] hover:bg-[#14171c] hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Filter</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenReport}
              className="inline-flex min-h-[44px] items-center gap-2 bg-[#14171c] px-5 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.09em] text-white hover:bg-black cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Buat Laporan Baru</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-2">
          {tickets.map((ticket) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              facility={facilityMap[ticket.facilityId] || extraCategory}
              mode={mode}
              onUpdateStatus={onUpdateStatus}
              onUpdateTicket={onUpdateTicket}
              onEditTicket={onEditTicket}
              onDeleteTicket={onDeleteTicket}
              onZoomPhoto={setLightboxPhoto}
            />
          ))}
        </div>
      )}

      {/* Photo Lightbox Dialog */}
      <dialog
        ref={lightboxRef}
        onCancel={(e) => {
          e.preventDefault();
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
