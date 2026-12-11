import React, { useEffect, useRef, useState } from 'react';
import {
  MapPin,
  User,
  Clock,
  Wrench,
  Camera,
  Image as ImageIcon,
  Trash2,
  ZoomIn,
  Check,
  AlertTriangle,
  Pencil,
} from 'lucide-react';
import { formatTimestampID } from '../utils/ticketUtils';
import { compressImageFile } from '../utils/imageCompress';

const STEPS = [
  { id: 'reported', code: '01', label: 'Dilaporkan' },
  { id: 'checking', code: '02', label: 'Dicek' },
  { id: 'resolved', code: '03', label: 'Selesai' },
];

const STATUS_INDEX = {
  reported: 0,
  checking: 1,
  resolved: 2,
};

function getStatusBadge(status) {
  if (status === 'resolved') {
    return {
      text: '03 Selesai',
      className: 'border border-[#14171c] bg-[#14171c] text-white',
    };
  }
  if (status === 'checking') {
    return {
      text: '02 Dicek',
      className:
        'status-checking-surface status-checking-hatch border border-[#14171c] text-[#14171c]',
    };
  }
  return {
    text: '01 Dilaporkan',
    className: 'border border-[#14171c]/35 bg-white text-[#14171c]',
  };
}

function getUrgencyBadge(urgency) {
  if (urgency === 'high') {
    return {
      text: 'Kritis',
      className: 'border border-[#e0322b] bg-[#e0322b]/[0.07] text-[#e0322b]',
      dotClass: 'bg-[#e0322b]',
    };
  }
  if (urgency === 'medium') {
    return {
      text: 'Sedang',
      className: 'border border-[#14171c]/20 bg-[#14171c]/[0.07] text-[#14171c]',
      dotClass: 'bg-[#14171c]',
    };
  }
  return {
    text: 'Ringan',
    className: 'border border-[#14171c]/15 bg-transparent text-[#4f5762]',
    dotClass: 'bg-[#4f5762]',
  };
}

export default function TicketDossier({
  ticket,
  facility,
  mode = 'student',
  idPrefix = 'dossier',
  onUpdateStatus,
  onUpdateTicket,
  onEditTicket,
  onDeleteTicket,
  onZoomPhoto,
}) {
  const [noteDraft, setNoteDraft] = useState(ticket?.technicianNote || '');
  const [noteSaved, setNoteSaved] = useState(false);
  const [noteBusy, setNoteBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');

  const repairCameraRef = useRef(null);
  const repairGalleryRef = useRef(null);

  useEffect(() => {
    setNoteDraft(ticket?.technicianNote || '');
    setNoteSaved(false);
    setPhotoError('');
  }, [ticket?.technicianNote, ticket?.id]);

  if (!ticket) return null;

  const statusBadge = getStatusBadge(ticket.status);
  const urgencyBadge = getUrgencyBadge(ticket.urgency);
  const currentStepIdx = STATUS_INDEX[ticket.status] ?? 0;
  const noteChanged =
    noteDraft.trim() !== (ticket.technicianNote || '').trim();

  const hasDamagePhoto = Boolean(ticket.photoBefore);
  const hasRepairPhoto = Boolean(ticket.photoAfter);
  const hasAnyPhoto = hasDamagePhoto || hasRepairPhoto;

  const handleSaveNote = async (event) => {
    event.preventDefault();
    if (!onUpdateTicket || noteBusy) return;
    setNoteBusy(true);
    try {
      await onUpdateTicket(ticket.id, { technicianNote: noteDraft.trim() });
      setNoteSaved(true);
      setTimeout(() => setNoteSaved(false), 1800);
    } finally {
      setNoteBusy(false);
    }
  };

  const handleRepairPhotoPick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setPhotoError('');
    setPhotoBusy(true);
    try {
      const compressed = await compressImageFile(file, 900, 0.75);
      await onUpdateTicket?.(ticket.id, { photoAfter: compressed });
    } catch (err) {
      setPhotoError(
        err?.message || 'Gagal memproses foto bukti perbaikan.'
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemoveRepairPhoto = async () => {
    if (!onUpdateTicket || photoBusy) return;
    setPhotoError('');
    setPhotoBusy(true);
    try {
      await onUpdateTicket(ticket.id, { photoAfter: null });
    } catch (err) {
      setPhotoError(
        err?.message || 'Gagal menghapus foto bukti perbaikan.'
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <article
      data-testid="ticket-dossier"
      aria-label={`Dossier Tiket ${ticket.code}: ${ticket.title}`}
      className="flex min-w-0 flex-col border border-[#14171c]/20 bg-[#f9fafb]/92 backdrop-blur-[14px]"
    >
      {/* Dossier Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171c]/14 bg-[#e6ebef]/45 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-['Martian_Mono',ui-monospace,monospace] text-[12px] font-semibold tracking-[0.06em] text-[#14171c]">
            {ticket.code}
          </span>

          <span
            className={`inline-flex items-center px-2 py-0.5 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.08em] ${statusBadge.className}`}
          >
            {statusBadge.text}
          </span>

          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.08em] ${urgencyBadge.className}`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 shrink-0 ${urgencyBadge.dotClass}`}
            />
            {urgencyBadge.text}
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.06em] text-[#4f5762]">
          <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
          <time dateTime={ticket.createdAt}>
            {formatTimestampID(ticket.createdAt)}
          </time>
        </span>
      </div>

      {/* Main Work-Order Dossier Body */}
      <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
        {/* Facility Eyebrow + Title */}
        <div className="min-w-0">
          <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]">
            {facility?.code || '06'} · {facility?.category || 'Umum'} ·{' '}
            {facility?.name || 'Fasilitas Lainnya'}
          </p>
          <h3
            className="mt-1.5 font-['Archivo',system-ui,sans-serif] text-[20px] font-semibold leading-[1.18] tracking-[-0.015em] text-[#14171c] sm:text-[22px]"
            style={{ fontStretch: '108%' }}
          >
            {ticket.title}
          </h3>
        </div>

        {/* Location & Reporter */}
        <div className="grid grid-cols-1 gap-2 border-y border-[#14171c]/12 py-2.5 text-[13px] text-[#4f5762] sm:grid-cols-2">
          <div className="flex min-w-0 items-center gap-2">
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-[#14171c]"
              aria-hidden="true"
            />
            <span className="truncate font-medium text-[#14171c]">
              {ticket.room}
            </span>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <User
              className="h-3.5 w-3.5 shrink-0 text-[#4f5762]"
              aria-hidden="true"
            />
            <span className="truncate">{ticket.reporter}</span>
          </div>
        </div>

        {/* Description */}
        {ticket.description && (
          <p className="text-[14px] leading-[1.55] text-[#4f5762]">
            {ticket.description}
          </p>
        )}

        {/* 3-Step Visual Progress & Audit Timeline */}
        <div aria-label="Progres penanganan tiket">
          <div className="grid grid-cols-3 gap-1.5">
            {STEPS.map((step, idx) => {
              const reached = idx <= currentStepIdx;
              const isCurrent = idx === currentStepIdx;
              return (
                <div key={step.id} className="min-w-0">
                  <div
                    className={`h-[4px] w-full transition-colors ${
                      reached ? 'bg-[#14171c]' : 'bg-[#14171c]/15'
                    }`}
                  />
                  <div className="mt-1.5 flex items-center gap-1">
                    <span
                      className={`font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.07em] ${
                        isCurrent
                          ? 'font-semibold text-[#14171c]'
                          : reached
                            ? 'text-[#14171c]/80'
                            : 'text-[#4f5762]/70'
                      }`}
                    >
                      {step.code}
                    </span>
                    <span
                      className={`truncate font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.07em] ${
                        isCurrent
                          ? 'font-semibold text-[#14171c]'
                          : reached
                            ? 'text-[#14171c]/80'
                            : 'text-[#4f5762]/70'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#14171c]/10 pt-2 font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.06em] text-[#4f5762]">
            <span>Lapor: {formatTimestampID(ticket.createdAt)}</span>
            {ticket.updatedAt && ticket.updatedAt !== ticket.createdAt && (
              <span>Update: {formatTimestampID(ticket.updatedAt)}</span>
            )}
            {ticket.resolvedAt && (
              <span className="font-semibold text-[#14171c]">
                Selesai: {formatTimestampID(ticket.resolvedAt)}
              </span>
            )}
          </div>
        </div>

        {/* Technician Note Callout */}
        {ticket.technicianNote && (
          <div className="border-l-2 border-[#14171c] bg-[#e6ebef]/80 px-3.5 py-2.5">
            <p className="flex items-center gap-1.5 font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.09em] text-[#4f5762]">
              <Wrench className="h-3 w-3 text-[#14171c]" aria-hidden="true" />
              <span>Catatan Teknisi Sarpras</span>
            </p>
            <p className="mt-1 text-[13px] leading-[1.5] text-[#14171c]">
              {ticket.technicianNote}
            </p>
          </div>
        )}

        {/* Before / After Photo Comparison */}
        {hasAnyPhoto && (
          <div className="space-y-2">
            <p className="font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.09em] text-[#4f5762]">
              {hasDamagePhoto && hasRepairPhoto
                ? 'Perbandingan Foto Sebelum & Sesudah Perbaikan'
                : hasRepairPhoto
                  ? 'Foto Bukti Perbaikan'
                  : 'Lampiran Foto Kerusakan'}
            </p>

            <div
              className={`grid gap-2.5 ${
                hasDamagePhoto && hasRepairPhoto
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-2'
              }`}
            >
              {hasDamagePhoto && (
                <button
                  type="button"
                  data-testid="zoom-photo-before"
                  onClick={() =>
                    onZoomPhoto?.({
                      src: ticket.photoBefore,
                      code: ticket.code,
                      label: 'Sebelum · Foto Kerusakan',
                      title: ticket.title,
                    })
                  }
                  className="group relative block min-h-[44px] overflow-hidden border border-[#14171c]/15 bg-[#e6ebef] text-left cursor-pointer"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden">
                    <img
                      src={ticket.photoBefore}
                      alt={`Foto kerusakan untuk ${ticket.code}`}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex min-h-[44px] items-center justify-between gap-2 border-t border-[#14171c]/12 bg-[#f9fafb]/95 px-2.5 py-2">
                    <span className="truncate font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.08em] text-[#14171c]">
                      Sebelum · Kerusakan
                    </span>
                    <ZoomIn
                      className="h-3.5 w-3.5 shrink-0 text-[#4f5762]"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              )}

              {hasRepairPhoto && (
                <button
                  type="button"
                  data-testid="zoom-photo-after"
                  onClick={() =>
                    onZoomPhoto?.({
                      src: ticket.photoAfter,
                      code: ticket.code,
                      label: 'Sesudah · Bukti Perbaikan',
                      title: ticket.title,
                    })
                  }
                  className="group relative block min-h-[44px] overflow-hidden border border-[#14171c] bg-[#e6ebef] text-left cursor-pointer"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden">
                    <img
                      src={ticket.photoAfter}
                      alt={`Foto bukti perbaikan untuk ${ticket.code}`}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex min-h-[44px] items-center justify-between gap-2 border-t border-[#14171c] bg-[#14171c] px-2.5 py-2 text-white">
                    <span className="truncate font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.08em]">
                      Sesudah · Perbaikan
                    </span>
                    <ZoomIn
                      className="h-3.5 w-3.5 shrink-0 text-white/80"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Mode Admin Sarpras Control Panel */}
      {mode === 'admin' && (
        <div
          data-testid="dossier-admin-controls"
          className="space-y-4 border-t border-[#14171c]/15 bg-[#e6ebef]/60 px-4 py-4 sm:px-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-semibold uppercase tracking-[0.09em] text-[#14171c]">
              Panel Tindak Lanjut Admin
            </span>
            <div className="flex items-center gap-1.5">
              {onEditTicket && (
                <button
                  type="button"
                  onClick={() => onEditTicket(ticket)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 border border-[#14171c]/35 bg-white/90 px-3 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[9.5px] font-medium uppercase tracking-[0.08em] text-[#14171c] transition-colors hover:bg-[#14171c] hover:text-white cursor-pointer"
                >
                  <Pencil className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Edit</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onDeleteTicket?.(ticket)}
                className="inline-flex min-h-[44px] items-center gap-1.5 border border-[#e0322b]/45 bg-white/90 px-3 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[9.5px] font-medium uppercase tracking-[0.08em] text-[#e0322b] transition-colors hover:bg-[#e0322b] hover:text-white cursor-pointer"
              >
                <Trash2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Hapus</span>
              </button>
            </div>
          </div>

          {/* 1-Click Status Switcher */}
          <div>
            <span className="block font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.09em] text-[#4f5762]">
              Ubah Status Tiket
            </span>
            <div
              role="group"
              aria-label={`Ubah status tiket ${ticket.code}`}
              className="mt-1.5 grid grid-cols-3 gap-1.5"
            >
              {STEPS.map((step) => {
                const isActive = ticket.status === step.id;
                return (
                  <button
                    key={step.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onUpdateStatus?.(ticket.id, step.id)}
                    className={`min-h-[44px] border px-2 py-2 text-center font-['Martian_Mono',ui-monospace,monospace] text-[9.5px] font-medium uppercase tracking-[0.06em] transition-colors cursor-pointer ${
                      isActive
                        ? 'border-[#14171c] bg-[#14171c] text-white'
                        : 'border-[#14171c]/20 bg-white text-[#14171c] hover:border-[#14171c]'
                    }`}
                  >
                    <span className="hidden sm:inline">{step.code} </span>
                    {step.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Technician Note Editor */}
          <form onSubmit={handleSaveNote} className="space-y-2">
            <label
              htmlFor={`${idPrefix}-note-${ticket.id}`}
              className="block font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.09em] text-[#4f5762]"
            >
              Catatan Teknisi
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id={`${idPrefix}-note-${ticket.id}`}
                type="text"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Contoh: Kabel HDMI diganti baru, unit normal kembali."
                className="min-h-[44px] min-w-0 flex-1 border border-[#14171c]/25 bg-white px-3 py-2 text-[16px] text-[#14171c] placeholder:text-[#4f5762]/60 focus:border-[#14171c] focus:outline-none sm:text-[13px]"
              />
              <button
                type="submit"
                disabled={noteBusy}
                className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 px-4 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.08em] transition-colors disabled:opacity-50 cursor-pointer ${
                  noteChanged
                    ? 'bg-[#14171c] text-white hover:bg-black'
                    : 'border border-[#14171c]/25 bg-white text-[#14171c] hover:border-[#14171c]'
                }`}
              >
                {noteSaved ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tersimpan</span>
                  </>
                ) : (
                  <span>{noteBusy ? 'Menyimpan...' : 'Simpan Catatan'}</span>
                )}
              </button>
            </div>
          </form>

          {/* Repair Proof Photo Upload */}
          <div>
            <span className="block font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.09em] text-[#4f5762]">
              Foto Bukti Perbaikan
            </span>

            <input
              ref={repairCameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleRepairPhotoPick}
              className="sr-only"
              aria-label={`Ambil foto bukti perbaikan untuk ${ticket.code}`}
            />
            <input
              ref={repairGalleryRef}
              type="file"
              accept="image/*"
              onChange={handleRepairPhotoPick}
              className="sr-only"
              aria-label={`Unggah foto bukti perbaikan dari galeri untuk ${ticket.code}`}
            />

            <div className="mt-1.5 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={photoBusy}
                onClick={() => repairCameraRef.current?.click()}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 border border-[#14171c] bg-white px-3 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.08em] text-[#14171c] transition-colors hover:bg-[#14171c] hover:text-white disabled:opacity-50 cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {photoBusy
                    ? 'Memproses...'
                    : hasRepairPhoto
                      ? 'Ganti Bukti (Kamera)'
                      : 'Foto Bukti (Kamera)'}
                </span>
              </button>

              <button
                type="button"
                disabled={photoBusy}
                onClick={() => repairGalleryRef.current?.click()}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 border border-[#14171c]/25 bg-white px-3 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.08em] text-[#14171c] transition-colors hover:border-[#14171c] disabled:opacity-50 cursor-pointer"
              >
                <ImageIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Galeri</span>
              </button>

              {hasRepairPhoto && (
                <button
                  type="button"
                  disabled={photoBusy}
                  onClick={handleRemoveRepairPhoto}
                  className="inline-flex min-h-[44px] items-center justify-center border border-[#e0322b]/35 bg-white px-3 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.08em] text-[#e0322b] transition-colors hover:bg-[#e0322b] hover:text-white disabled:opacity-50 cursor-pointer"
                >
                  Hapus Bukti
                </button>
              )}
            </div>

            {photoError && (
              <p className="mt-2 flex items-center gap-1.5 text-[12px] text-[#e0322b]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{photoError}</span>
              </p>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
