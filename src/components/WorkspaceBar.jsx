import { Plus, Database, GraduationCap, Wrench, Download, LogOut, Cloud, HardDrive } from 'lucide-react';

const KPI_ITEMS = [
  {
    key: 'all',
    code: '00',
    label: 'Total Tiket',
    statKey: 'total',
    sublabel: 'Semua laporan tercatat',
  },
  {
    key: 'reported',
    code: '01',
    label: 'Dilaporkan',
    statKey: 'reported',
    sublabel: 'Menunggu verifikasi',
  },
  {
    key: 'checking',
    code: '02',
    label: 'Dicek',
    statKey: 'checking',
    sublabel: 'Sedang ditangani teknisi',
  },
  {
    key: 'resolved',
    code: '03',
    label: 'Selesai',
    statKey: 'resolved',
    sublabel: 'Perbaikan tuntas',
  },
];

export default function WorkspaceBar({
  mode,
  onModeChange,
  stats,
  activeStatus,
  onSelectStatus,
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
    criticalOpen: stats?.criticalOpen ?? stats?.highOpen ?? 0,
  };

  return (
    <section
      aria-label="Kontrol Ruang Kerja Sarpras"
      className="space-y-5 sm:space-y-6"
    >
      {/* Editorial Section Header + Primary Actions */}
      <div className="flex flex-col gap-5 border-b border-[#14171c]/12 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]">
              02 / Ruang Kerja Pengaduan Sarpras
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
          <p className="mt-2 max-w-[60ch] text-[14px] leading-[1.55] text-[#4f5762]">
            {mode === 'admin'
              ? 'Mode Admin Sarpras aktif — verifikasi laporan masuk, perbarui progres perbaikan, catat tindakan teknisi, dan unggah foto bukti perbaikan.'
              : 'Mode Siswa aktif — kirim laporan kerusakan fasilitas sekolah lengkap dengan foto dari HP dan pantau progres perbaikan secara transparan.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onOpenReport}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 bg-[#14171c] px-5 py-2.5 font-['Martian_Mono',ui-monospace,monospace] text-[11px] font-medium uppercase tracking-[0.09em] text-white transition-colors hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#14171c] sm:flex-none cursor-pointer"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Buat Laporan</span>
          </button>

          {onExportCsv && (
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 border border-[#14171c] bg-transparent px-4 py-2.5 font-['Martian_Mono',ui-monospace,monospace] text-[11px] font-medium uppercase tracking-[0.09em] text-[#14171c] transition-colors hover:bg-[#14171c] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#14171c] sm:flex-none cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenBackup}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 border border-[#14171c]/35 bg-transparent px-4 py-2.5 font-['Martian_Mono',ui-monospace,monospace] text-[11px] font-medium uppercase tracking-[0.09em] text-[#14171c] transition-colors hover:border-[#14171c] hover:bg-[#14171c] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#14171c] sm:flex-none cursor-pointer"
          >
            <Database className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Backup JSON</span>
          </button>

          {adminUser && onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              title={`Keluar dari akun ${adminUser.email}`}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#e0322b] bg-[#e0322b]/[0.06] px-3.5 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.08em] text-[#e0322b] transition-colors hover:bg-[#e0322b] hover:text-white cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Keluar Admin</span>
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher: Siswa vs Admin Sarpras */}
      <div
        role="tablist"
        aria-label="Pilih mode tampilan"
        className="grid grid-cols-1 border border-[#14171c]/15 bg-[#f9fafb]/84 backdrop-blur-[14px] sm:grid-cols-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'student'}
          onClick={() => onModeChange('student')}
          className={`group flex min-h-[56px] items-center justify-between gap-3 border-b border-[#14171c]/12 px-4 py-3 text-left transition-colors sm:border-r sm:border-b-0 cursor-pointer ${
            mode === 'student'
              ? 'bg-[#14171c] text-white'
              : 'bg-transparent text-[#14171c] hover:bg-[#14171c]/[0.05]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`grid h-9 w-9 shrink-0 place-items-center border ${
                mode === 'student'
                  ? 'border-white/25 bg-white/10 text-white'
                  : 'border-[#14171c]/15 bg-[#e6ebef] text-[#14171c]'
              }`}
            >
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={`font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] ${
                    mode === 'student' ? 'text-white/70' : 'text-[#4f5762]'
                  }`}
                >
                  01
                </span>
                <span
                  className="truncate font-['Archivo',system-ui,sans-serif] text-[15px] font-semibold tracking-[-0.01em]"
                  style={{ fontStretch: '108%' }}
                >
                  Mode Siswa
                </span>
              </div>
              <p
                className={`mt-0.5 truncate text-[12px] ${
                  mode === 'student' ? 'text-white/75' : 'text-[#4f5762]'
                }`}
              >
                Lapor &amp; Pantau Tiket
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.09em] px-2 py-1 ${
              mode === 'student'
                ? 'bg-white text-[#14171c] font-medium'
                : 'border border-[#14171c]/18 text-[#4f5762]'
            }`}
          >
            {mode === 'student' ? 'Aktif' : 'Pilih'}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === 'admin'}
          onClick={() => onModeChange('admin')}
          className={`group flex min-h-[56px] items-center justify-between gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
            mode === 'admin'
              ? 'bg-[#14171c] text-white'
              : 'bg-transparent text-[#14171c] hover:bg-[#14171c]/[0.05]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`grid h-9 w-9 shrink-0 place-items-center border ${
                mode === 'admin'
                  ? 'border-white/25 bg-white/10 text-white'
                  : 'border-[#14171c]/15 bg-[#e6ebef] text-[#14171c]'
              }`}
            >
              <Wrench className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={`font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] ${
                    mode === 'admin' ? 'text-white/70' : 'text-[#4f5762]'
                  }`}
                >
                  02
                </span>
                <span
                  className="truncate font-['Archivo',system-ui,sans-serif] text-[15px] font-semibold tracking-[-0.01em]"
                  style={{ fontStretch: '108%' }}
                >
                  Mode Admin Sarpras
                </span>
              </div>
              <p
                className={`mt-0.5 truncate text-[12px] ${
                  mode === 'admin' ? 'text-white/75' : 'text-[#4f5762]'
                }`}
              >
                Verifikasi, Update Status &amp; Bukti Perbaikan
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.09em] px-2 py-1 ${
              mode === 'admin'
                ? 'bg-white text-[#14171c] font-medium'
                : 'border border-[#14171c]/18 text-[#4f5762]'
            }`}
          >
            {mode === 'admin' ? 'Aktif' : 'Pilih'}
          </span>
        </button>
      </div>

      {/* 4 Architectural Square-Grid KPI Filter Cells */}
      <div
        role="group"
        aria-label="Filter cepat berdasarkan status tiket"
        className="grid grid-cols-2 border border-[#14171c]/15 bg-[#f9fafb]/84 backdrop-blur-[14px] lg:grid-cols-4"
      >
        {KPI_ITEMS.map((item, idx) => {
          const isSelected = activeStatus === item.key;
          const count = safeStats[item.statKey];
          const borderClasses = [
            idx % 2 === 0 ? 'border-r border-[#14171c]/12' : '',
            idx < 2 ? 'border-b border-[#14171c]/12 lg:border-b-0' : '',
            idx < 3 ? 'lg:border-r lg:border-[#14171c]/12' : '',
          ].join(' ');

          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={isSelected}
              onClick={() =>
                onSelectStatus(
                  isSelected && item.key !== 'all' ? 'all' : item.key
                )
              }
              className={`relative flex min-h-[104px] flex-col justify-between p-4 text-left transition-colors sm:p-5 cursor-pointer ${borderClasses} ${
                isSelected
                  ? 'bg-[#14171c]/[0.06]'
                  : 'hover:bg-[#14171c]/[0.03]'
              }`}
            >
              {/* Active top indicator bar */}
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[3px] bg-[#14171c]"
                />
              )}

              <div className="flex items-center justify-between gap-2">
                <span className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]">
                  {item.code} {item.label}
                </span>
                {item.key === 'all' && safeStats.criticalOpen > 0 && (
                  <span className="inline-flex items-center gap-1 border border-[#e0322b] bg-[#e0322b]/[0.06] px-1.5 py-0.5 font-['Martian_Mono',ui-monospace,monospace] text-[9px] font-medium uppercase tracking-[0.06em] text-[#e0322b]">
                    <span className="h-1.5 w-1.5 bg-[#e0322b]" />
                    {safeStats.criticalOpen} Kritis
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span
                  className="font-['Archivo',system-ui,sans-serif] text-[34px] font-semibold leading-none tracking-[-0.03em] text-[#14171c] sm:text-[38px]"
                  style={{ fontStretch: '112%' }}
                >
                  {String(count).padStart(2, '0')}
                </span>
                <span className="hidden font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.08em] text-[#4f5762] sm:inline">
                  {isSelected ? 'Filter Aktif' : 'Klik Filter'}
                </span>
              </div>

              <p className="mt-2 truncate text-[12px] text-[#4f5762]">
                {item.sublabel}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
