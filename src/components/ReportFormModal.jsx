import { useEffect, useRef, useState } from 'react';
import { Camera, Image as ImageIcon, Trash2, X, AlertTriangle } from 'lucide-react';
import { compressImageFile } from '../utils/imageCompress';

const URGENCY_OPTIONS = [
  { id: 'low', label: 'Ringan', hint: 'Tidak mengganggu KBM' },
  { id: 'medium', label: 'Sedang', hint: 'Perlu segera dicek' },
  { id: 'high', label: 'Kritis', hint: 'Menghambat praktik / bahaya' },
];

export default function ReportFormModal({
  isOpen,
  onClose,
  onSubmit,
  editingTicket = null,
  initialFacilityId = 'pc-lab',
  initialUrgency = 'medium',
  facilities = [],
  extraCategory = {
    id: 'lainnya',
    code: '06',
    name: 'Fasilitas Lainnya',
    category: 'Umum',
  },
}) {
  const dialogRef = useRef(null);
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const titleInputRef = useRef(null);

  const [facilityId, setFacilityId] = useState(initialFacilityId || 'pc-lab');
  const [title, setTitle] = useState('');
  const [room, setRoom] = useState('');
  const [reporter, setReporter] = useState('');
  const [urgency, setUrgency] = useState(initialUrgency || 'medium');
  const [description, setDescription] = useState('');
  const [photoBefore, setPhotoBefore] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [errors, setErrors] = useState({});

  const allCategories = [...facilities, extraCategory];
  const selectedFacility =
    allCategories.find((item) => item.id === facilityId) || allCategories[0];

  // Sync defaults whenever modal opens
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (editingTicket) {
        setFacilityId(editingTicket.facilityId || facilities[0]?.id || 'pc-lab');
        setTitle(editingTicket.title || '');
        setRoom(editingTicket.room || '');
        setReporter(editingTicket.reporter || '');
        setUrgency(editingTicket.urgency || 'medium');
        setDescription(editingTicket.description || '');
        setPhotoBefore(editingTicket.photoBefore || '');
      } else {
        setFacilityId(initialFacilityId || facilities[0]?.id || 'pc-lab');
        setTitle('');
        setRoom('');
        setReporter('');
        setUrgency(initialUrgency || 'medium');
        setDescription('');
        setPhotoBefore('');
      }
      setErrors({});
      setPhotoError('');

      if (!dialog.open) {
        dialog.showModal();
      }
      const raf = requestAnimationFrame(() => {
        titleInputRef.current?.focus();
      });
      return () => cancelAnimationFrame(raf);
    }

    if (dialog.open) {
      dialog.close();
    }
  }, [isOpen, editingTicket, initialFacilityId, initialUrgency, facilities]);

  const handleClose = () => {
    setErrors({});
    setPhotoError('');
    onClose();
  };

  const handleBackdropClick = (event) => {
    if (event.target === dialogRef.current) {
      handleClose();
    }
  };

  const handleCancel = (event) => {
    event.preventDefault();
    handleClose();
  };

  const handleFilePicked = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setPhotoError('');
    setPhotoBusy(true);
    try {
      const compressed = await compressImageFile(file, 900, 0.75);
      setPhotoBefore(compressed);
    } catch (err) {
      setPhotoError(
        err?.message || 'Gagal memproses foto. Pastikan file berupa gambar.'
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};

    if (!title.trim()) {
      nextErrors.title = 'Judul kerusakan wajib diisi.';
    }
    if (!room.trim()) {
      nextErrors.room = 'Lokasi ruangan wajib diisi.';
    }
    if (!reporter.trim()) {
      nextErrors.reporter = 'Nama & kelas pelapor wajib diisi.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSubmit({
      facilityId,
      title: title.trim(),
      room: room.trim(),
      reporter: reporter.trim(),
      urgency,
      description: description.trim(),
      photoBefore: photoBefore || null,
    });

    // Reset form fields after successful submission
    setTitle('');
    setRoom('');
    setReporter('');
    setDescription('');
    setPhotoBefore('');
    setErrors({});
    setPhotoError('');
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      aria-labelledby="report-modal-title"
      className="m-auto w-[min(680px,96vw)] max-w-none max-h-[92dvh] overflow-hidden border border-[#14171c]/20 bg-[#f7f8fa] p-0 text-[#14171c] shadow-[0_40px_80px_-34px_rgba(10,12,16,0.55)] backdrop:bg-[#14171c]/45 backdrop:backdrop-blur-[6px]"
    >
      <div className="flex max-h-[92dvh] flex-col">
        {/* Sticky Editorial Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#14171c]/12 bg-[#f7f8fa] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]">
              {editingTicket
                ? `Sunting Laporan · ${editingTicket.code}`
                : 'Formulir Pengaduan Baru · Sarpras'}
            </p>
            <h2
              id="report-modal-title"
              className="mt-1 font-['Archivo',system-ui,sans-serif] text-[22px] font-medium leading-[1.1] tracking-[-0.02em] text-[#14171c] sm:text-[26px]"
              style={{ fontStretch: '114%' }}
            >
              {editingTicket ? `Edit Tiket ${editingTicket.code}` : 'Buat Tiket Kerusakan'}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup formulir laporan"
            className="grid h-11 w-11 shrink-0 place-items-center border border-[#14171c] text-[#14171c] transition-colors hover:bg-[#14171c] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          id="sarpras-report-form"
          onSubmit={handleSubmit}
          noValidate
          className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6"
        >
          {/* Facility Dropdown */}
          <div>
            <label
              htmlFor="report-facility"
              className="block font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]"
            >
              01 · Kategori Fasilitas
            </label>
            <select
              id="report-facility"
              name="facilityId"
              value={facilityId}
              onChange={(e) => setFacilityId(e.target.value)}
              className="mt-2 min-h-[44px] w-full border border-[#14171c]/25 bg-white px-3.5 py-2.5 text-[16px] text-[#14171c] focus:border-[#14171c] focus:outline-none sm:text-[14px]"
            >
              {allCategories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.code} — {item.name} ({item.category})
                </option>
              ))}
            </select>
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="report-title"
              className="block font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]"
            >
              02 · Judul Kerusakan <span className="text-[#e0322b]">*</span>
            </label>
            <input
              ref={titleInputRef}
              id="report-title"
              name="title"
              type="text"
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
              }}
              placeholder="Contoh: Monitor PC 04 blank tidak ada sinyal HDMI"
              className={`mt-2 min-h-[44px] w-full border bg-white px-3.5 py-2.5 text-[16px] text-[#14171c] placeholder:text-[#4f5762]/60 focus:outline-none sm:text-[14px] ${
                errors.title
                  ? 'border-[#e0322b]'
                  : 'border-[#14171c]/25 focus:border-[#14171c]'
              }`}
            />
            {errors.title && (
              <p className="mt-1.5 font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.06em] text-[#e0322b]">
                {errors.title}
              </p>
            )}
          </div>

          {/* Room Location + Quick Room Suggestions */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="report-location"
                className="block font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]"
              >
                03 · Lokasi Ruangan <span className="text-[#e0322b]">*</span>
              </label>
              <input
                id="report-location"
                name="room"
                type="text"
                required
                value={room}
                onChange={(e) => {
                  setRoom(e.target.value);
                  if (errors.room)
                    setErrors((prev) => ({ ...prev, room: '' }));
                }}
                placeholder="Lab RPL 1 · Meja 04"
                className={`mt-2 min-h-[44px] w-full border bg-white px-3.5 py-2.5 text-[16px] text-[#14171c] placeholder:text-[#4f5762]/60 focus:outline-none sm:text-[14px] ${
                  errors.room
                    ? 'border-[#e0322b]'
                    : 'border-[#14171c]/25 focus:border-[#14171c]'
                }`}
              />
              {errors.room && (
                <p className="mt-1.5 font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.06em] text-[#e0322b]">
                  {errors.room}
                </p>
              )}
              {selectedFacility?.commonRooms?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedFacility.commonRooms.slice(0, 3).map((suggestedRoom) => (
                    <button
                      key={suggestedRoom}
                      type="button"
                      onClick={() => {
                        setRoom(suggestedRoom);
                        if (errors.room)
                          setErrors((prev) => ({ ...prev, room: '' }));
                      }}
                      className="border border-[#14171c]/15 bg-[#e6ebef] px-2 py-1 font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.06em] text-[#14171c] transition-colors hover:border-[#14171c] cursor-pointer"
                    >
                      + {suggestedRoom}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Reporter */}
            <div>
              <label
                htmlFor="report-reporter"
                className="block font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]"
              >
                04 · Nama &amp; Kelas Pelapor{' '}
                <span className="text-[#e0322b]">*</span>
              </label>
              <input
                id="report-reporter"
                name="reporter"
                type="text"
                required
                value={reporter}
                onChange={(e) => {
                  setReporter(e.target.value);
                  if (errors.reporter)
                    setErrors((prev) => ({ ...prev, reporter: '' }));
                }}
                placeholder="Nadia Putri · XI RPL 2"
                className={`mt-2 min-h-[44px] w-full border bg-white px-3.5 py-2.5 text-[16px] text-[#14171c] placeholder:text-[#4f5762]/60 focus:outline-none sm:text-[14px] ${
                  errors.reporter
                    ? 'border-[#e0322b]'
                    : 'border-[#14171c]/25 focus:border-[#14171c]'
                }`}
              />
              {errors.reporter && (
                <p className="mt-1.5 font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.06em] text-[#e0322b]">
                  {errors.reporter}
                </p>
              )}
            </div>
          </div>

          {/* Urgency Selector */}
          <div>
            <span className="block font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]">
              05 · Tingkat Urgensi
            </span>
            <div
              role="group"
              aria-label="Tingkat urgensi kerusakan"
              className="mt-2 grid grid-cols-3 gap-2"
            >
              {URGENCY_OPTIONS.map((opt) => {
                const isSelected = urgency === opt.id;
                const isCritical = opt.id === 'high';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setUrgency(opt.id)}
                    className={`flex min-h-[54px] flex-col items-start justify-center border px-3 py-2 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? isCritical
                          ? 'border-[#e0322b] bg-[#e0322b] text-white'
                          : 'border-[#14171c] bg-[#14171c] text-white'
                        : isCritical
                          ? 'border-[#e0322b]/40 bg-[#e0322b]/[0.05] text-[#e0322b] hover:border-[#e0322b]'
                          : 'border-[#14171c]/18 bg-[#14171c]/[0.04] text-[#14171c] hover:border-[#14171c]'
                    }`}
                  >
                    <span className="font-['Martian_Mono',ui-monospace,monospace] text-[11px] font-medium uppercase tracking-[0.08em]">
                      {opt.label}
                    </span>
                    <span
                      className={`mt-0.5 hidden text-[11px] leading-tight sm:block ${
                        isSelected
                          ? 'text-white/80'
                          : isCritical
                            ? 'text-[#e0322b]/80'
                            : 'text-[#4f5762]'
                      }`}
                    >
                      {opt.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="report-description"
              className="block font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]"
            >
              06 · Deskripsi Detail (Opsional)
            </label>
            <textarea
              id="report-description"
              name="description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan kronologi, gejala kerusakan, atau nomor aset jika terlihat..."
              className="mt-2 w-full border border-[#14171c]/25 bg-white px-3.5 py-2.5 text-[16px] text-[#14171c] placeholder:text-[#4f5762]/60 focus:border-[#14171c] focus:outline-none sm:text-[14px]"
            />
          </div>

          {/* Photo Capture / Upload */}
          <div>
            <span className="block font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]">
              07 · Foto Kerusakan (Kamera HP / Galeri)
            </span>

            {/* Hidden file inputs */}
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFilePicked}
              className="sr-only"
              aria-label="Ambil foto kerusakan dari kamera"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleFilePicked}
              className="sr-only"
              aria-label="Pilih foto kerusakan dari galeri"
            />

            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={photoBusy}
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#14171c] bg-[#e6ebef] px-4 py-2.5 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.09em] text-[#14171c] transition-colors hover:bg-[#14171c] hover:text-white disabled:opacity-50 cursor-pointer"
              >
                <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{photoBusy ? 'Mengompresi...' : 'Ambil Foto Kamera'}</span>
              </button>

              <button
                type="button"
                disabled={photoBusy}
                onClick={() => galleryInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#14171c]/25 bg-white px-4 py-2.5 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.09em] text-[#14171c] transition-colors hover:border-[#14171c] disabled:opacity-50 cursor-pointer"
              >
                <ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Pilih dari Galeri</span>
              </button>
            </div>

            {photoError && (
              <div className="mt-2 flex items-center gap-2 border border-[#e0322b] bg-[#e0322b]/[0.06] px-3 py-2 text-[12px] text-[#e0322b]">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{photoError}</span>
              </div>
            )}

            {photoBefore && (
              <div className="mt-3 flex flex-col gap-3 border border-[#14171c]/15 bg-[#e6ebef] p-3 sm:flex-row sm:items-center">
                <div className="h-28 w-28 shrink-0 overflow-hidden border border-[#14171c]/15 bg-[#dfe5ea]">
                  <img
                    src={photoBefore}
                    alt="Pratinjau foto kerusakan"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                  <div>
                    <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.08em] text-[#14171c]">
                      Foto Siap Dilampirkan
                    </p>
                    <p className="mt-1 text-[12px] text-[#4f5762]">
                      Otomatis dikompresi agar hemat ruang penyimpanan perangkat.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPhotoBefore('')}
                    className="inline-flex min-h-[40px] w-fit items-center gap-1.5 border border-[#e0322b]/40 bg-white px-3 py-1.5 font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.08em] text-[#e0322b] transition-colors hover:bg-[#e0322b] hover:text-white cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hapus Foto</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </form>

        {/* Sticky Footer Submit Bar */}
        <div className="flex flex-col-reverse gap-2 border-t border-[#14171c]/12 bg-[#f7f8fa] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <button
            type="button"
            onClick={handleClose}
            className="inline-flex min-h-[44px] items-center justify-center border border-[#14171c]/25 bg-transparent px-4 py-2.5 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.09em] text-[#14171c] transition-colors hover:border-[#14171c] cursor-pointer"
          >
            Batal
          </button>

          <button
            type="submit"
            form="sarpras-report-form"
            disabled={photoBusy}
            className="inline-flex min-h-[44px] items-center justify-center bg-[#14171c] px-6 py-2.5 font-['Martian_Mono',ui-monospace,monospace] text-[11px] font-medium uppercase tracking-[0.09em] text-white transition-colors hover:bg-black disabled:opacity-50 cursor-pointer"
          >
            {editingTicket ? 'Simpan Perubahan' : 'Kirim Laporan Tiket'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
