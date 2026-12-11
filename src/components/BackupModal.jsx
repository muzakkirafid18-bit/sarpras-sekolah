import { useEffect, useRef, useState } from 'react';
import {
  Download,
  Upload,
  Smartphone,
  RotateCcw,
  X,
  Check,
  AlertTriangle,
} from 'lucide-react';

export default function BackupModal({
  isOpen,
  onClose,
  ticketCount = 0,
  onExportBackup,
  onImportBackup,
  onResetDemo,
}) {
  const dialogRef = useRef(null);
  const importInputRef = useRef(null);

  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      setConfirmReset(false);
      setFeedback(null);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleClose = () => {
    setConfirmReset(false);
    setFeedback(null);
    onClose();
  };

  const handleCancel = (event) => {
    event.preventDefault();
    handleClose();
  };

  const handleBackdropClick = (event) => {
    if (event.target === dialogRef.current) {
      handleClose();
    }
  };

  const handleExport = () => {
    try {
      const payload = onExportBackup();
      const jsonText =
        typeof payload === 'string'
          ? payload
          : JSON.stringify(payload, null, 2);

      const blob = new Blob([jsonText], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `sarpras-backup-${dateStr}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      setFeedback({
        type: 'success',
        text: `Berhasil mengekspor ${ticketCount} tiket ke file JSON.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Gagal membuat file backup JSON.',
      });
    }
  };

  const handleImportFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = onImportBackup(text);

      if (result && result.ok === false) {
        setFeedback({
          type: 'error',
          text: result.error || 'Format file backup JSON tidak valid.',
        });
        return;
      }

      setFeedback({
        type: 'success',
        text: `Data backup berhasil diimpor (${result?.count ?? 'semua'} tiket dimuat).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err?.message ||
          'File tidak dapat dibaca. Pastikan memilih file backup JSON Sarpras yang valid.',
      });
    }
  };

  const handleConfirmReset = () => {
    onResetDemo();
    setConfirmReset(false);
    setFeedback({
      type: 'success',
      text: 'Data demo awal berhasil dipulihkan.',
    });
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      aria-labelledby="backup-modal-title"
      className="m-auto w-[min(600px,96vw)] max-w-none max-h-[90dvh] overflow-hidden border border-[#14171c]/20 bg-[#f7f8fa] p-0 text-[#14171c] shadow-[0_40px_80px_-34px_rgba(10,12,16,0.55)] backdrop:bg-[#14171c]/45 backdrop:backdrop-blur-[6px]"
    >
      <div className="flex max-h-[90dvh] flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#14171c]/12 px-5 py-4 sm:px-6">
          <div>
            <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]">
              Utilitas Data &amp; Perangkat
            </p>
            <h2
              id="backup-modal-title"
              className="mt-1 font-['Archivo',system-ui,sans-serif] text-[22px] font-medium leading-[1.1] tracking-[-0.02em] text-[#14171c]"
              style={{ fontStretch: '114%' }}
            >
              Backup JSON &amp; Panduan HP
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup panel backup"
            className="grid h-11 w-11 shrink-0 place-items-center border border-[#14171c] text-[#14171c] transition-colors hover:bg-[#14171c] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          {feedback && (
            <div
              role="status"
              className={`flex items-start gap-2.5 border px-3.5 py-3 text-[13px] ${
                feedback.type === 'error'
                  ? 'border-[#e0322b] bg-[#e0322b]/[0.06] text-[#e0322b]'
                  : 'border-[#14171c] bg-[#14171c]/[0.05] text-[#14171c]'
              }`}
            >
              {feedback.type === 'error' ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <Check className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* 01 Export / Import JSON */}
          <div className="border border-[#14171c]/15 bg-white p-4">
            <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]">
              01 · Cadangkan &amp; Pulihkan Data ({ticketCount} Tiket)
            </p>
            <p className="mt-1.5 text-[13px] leading-[1.5] text-[#4f5762]">
              Simpan seluruh tiket beserta foto terkompresi ke file{' '}
              <code className="font-['Martian_Mono',ui-monospace,monospace] text-[11px] text-[#14171c]">
                .json
              </code>{' '}
              untuk arsip bulanan atau dipindahkan ke perangkat admin lain.
            </p>

            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="sr-only"
              aria-label="Pilih file JSON untuk diimpor"
            />

            <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 bg-[#14171c] px-4 py-2.5 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.09em] text-white transition-colors hover:bg-black cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Ekspor JSON</span>
              </button>

              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#14171c] bg-transparent px-4 py-2.5 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.09em] text-[#14171c] transition-colors hover:bg-[#14171c] hover:text-white cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Impor JSON</span>
              </button>
            </div>
          </div>

          {/* 02 PWA Install Tip */}
          <div className="border border-[#14171c]/15 bg-[#e6ebef]/70 p-4">
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-[#14171c]" aria-hidden="true" />
              <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#14171c]">
                02 · Pasang di HP (Mode Aplikasi PWA)
              </p>
            </div>
            <ul className="mt-2.5 space-y-2 text-[13px] leading-[1.45] text-[#4f5762]">
              <li className="border-t border-[#14171c]/10 pt-2">
                <strong className="font-medium text-[#14171c]">
                  Android (Chrome):
                </strong>{' '}
                Buka menu <b>⋮</b> di pojok kanan atas → pilih{' '}
                <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.
              </li>
              <li className="border-t border-[#14171c]/10 pt-2">
                <strong className="font-medium text-[#14171c]">
                  iPhone (Safari):
                </strong>{' '}
                Ketuk tombol <b>Bagikan (↑)</b> di bawah → pilih{' '}
                <b>Tambahkan ke Layar Utama</b>.
              </li>
            </ul>
          </div>

          {/* 03 Reset Demo Data with Confirmation */}
          <div className="border border-[#14171c]/15 bg-white p-4">
            <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]">
              03 · Reset Data Demo
            </p>
            <p className="mt-1.5 text-[13px] leading-[1.5] text-[#4f5762]">
              Kembalikan daftar tiket ke 4 contoh pengaduan bawaan sekolah untuk
              keperluan simulasi atau presentasi.
            </p>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="mt-3 inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#e0322b]/45 bg-transparent px-4 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.09em] text-[#e0322b] transition-colors hover:bg-[#e0322b] hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Reset Data Demo</span>
              </button>
            ) : (
              <div className="mt-3 border border-[#e0322b] bg-[#e0322b]/[0.05] p-3">
                <p className="text-[13px] font-medium text-[#14171c]">
                  Yakin ingin mereset seluruh tiket ke data demo awal?
                </p>
                <p className="mt-0.5 text-[12px] text-[#4f5762]">
                  Perubahan yang belum diekspor ke JSON akan digantikan.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmReset}
                    className="inline-flex min-h-[44px] items-center justify-center bg-[#e0322b] px-4 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.09em] text-white transition-opacity hover:opacity-90 cursor-pointer"
                  >
                    Ya, Reset Sekarang
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="inline-flex min-h-[44px] items-center justify-center border border-[#14171c]/25 bg-white px-4 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.09em] text-[#14171c] hover:border-[#14171c] cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
