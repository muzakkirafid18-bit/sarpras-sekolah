import { useEffect, useRef, useState } from 'react';
import { Lock, X, LogIn, AlertTriangle } from 'lucide-react';

export default function AdminLoginModal({ open, onClose, onLogin }) {
  const dialogRef = useRef(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      setError('');
      setPassword('');
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Email dan password Admin wajib diisi.');
      return;
    }
    setSubmitting(true);
    setError('');
    const result = await onLogin(email.trim(), password);
    setSubmitting(false);
    if (result?.ok) {
      onClose();
    } else {
      setError(result?.error || 'Login gagal. Periksa email dan password.');
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="admin-login-title"
      className="m-auto w-[min(460px,94vw)] max-w-none overflow-hidden border border-[#14171c]/25 bg-[#f7f8fa] p-0 text-[#14171c] shadow-[0_40px_80px_-34px_rgba(10,12,16,0.6)] backdrop:bg-[#14171c]/45 backdrop:backdrop-blur-[6px]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#14171c]/12 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center bg-[#14171c] text-white">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.09em] text-[#4f5762]">
              Supabase Auth · Akses Terproteksi
            </p>
            <h2
              id="admin-login-title"
              className="font-['Archivo',system-ui,sans-serif] text-[18px] font-semibold tracking-[-0.015em] text-[#14171c]"
              style={{ fontStretch: '110%' }}
            >
              Login Admin Sarpras
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup dialog login admin"
          className="grid h-10 w-10 place-items-center border border-[#14171c] text-[#14171c] transition-colors hover:bg-[#14171c] hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        <p className="text-[13.5px] leading-[1.5] text-[#4f5762]">
          Masuk dengan akun petugas Sarpras yang terdaftar di Supabase Authentication untuk
          mengubah status perbaikan, menulis catatan teknisi, dan mengunggah foto bukti selesai.
        </p>

        {/* Public Demo Credentials Box */}
        <div className="flex flex-wrap items-center justify-between gap-3 border border-[#14171c]/15 bg-[#e6ebef]/80 px-3.5 py-2.5">
          <div className="min-w-0 font-['Martian_Mono',ui-monospace,monospace] text-[10px] leading-[1.55] text-[#14171c]">
            <p className="uppercase tracking-[0.08em] text-[#4f5762]">Akun Demo Penguji</p>
            <p className="truncate">
              Email: <strong>admin@sarpras.id</strong>
            </p>
            <p className="truncate">
              Pass: <strong>admin180820</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEmail('admin@sarpras.id');
              setPassword('admin180820');
              setError('');
            }}
            className="min-h-[38px] shrink-0 border border-[#14171c] bg-white px-3 py-1.5 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.08em] text-[#14171c] transition-colors hover:bg-[#14171c] hover:text-white cursor-pointer"
          >
            Isi Otomatis
          </button>
        </div>

        {error && (
          <div className="flex items-start gap-2 border border-[#e0322b] bg-[#e0322b]/[0.07] px-3 py-2.5 text-[12.5px] text-[#e0322b]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="admin-email"
            className="mb-1.5 block font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]"
          >
            Email Admin
          </label>
          <input
            id="admin-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@sarpras.sch.id"
            className="min-h-[44px] w-full border border-[#14171c]/25 bg-white px-3.5 text-[16px] text-[#14171c] placeholder:text-[#4f5762]/60 focus:border-[#14171c] focus:outline-none sm:text-[14px]"
          />
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="mb-1.5 block font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]"
          >
            Password
          </label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="min-h-[44px] w-full border border-[#14171c]/25 bg-white px-3.5 text-[16px] text-[#14171c] placeholder:text-[#4f5762]/60 focus:border-[#14171c] focus:outline-none sm:text-[14px]"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#14171c]/12 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] border border-[#14171c]/30 px-4 font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762] hover:border-[#14171c] hover:text-[#14171c] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[44px] items-center gap-2 bg-[#14171c] px-5 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.09em] text-white transition-colors hover:bg-black disabled:opacity-50 cursor-pointer"
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{submitting ? 'Memeriksa...' : 'Masuk Admin'}</span>
          </button>
        </div>
      </form>
    </dialog>
  );
}
