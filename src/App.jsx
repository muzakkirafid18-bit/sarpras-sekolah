import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutGrid,
  ClipboardList,
  Plus,
  Wrench,
  Database,
  RotateCcw,
  X,
} from 'lucide-react';
import FellgateSarprasHero from './components/FellgateSarprasHero';
import WorkspaceBar from './components/WorkspaceBar';
import TicketList from './components/TicketList';
import ReportFormModal from './components/ReportFormModal';
import BackupModal from './components/BackupModal';
import AdminLoginModal from './components/AdminLoginModal';
import { FACILITIES, EXTRA_CATEGORY } from './data/facilities';
import { useTickets } from './hooks/useTickets';
import { useAuth } from './hooks/useAuth';
import {
  calculateTicketStats,
  countOpenByFacility,
  filterAndSortTickets,
  generateTicketCode,
  ticketsToCsv,
} from './utils/ticketUtils';

const INITIAL_FILTERS = {
  search: '',
  facilityId: 'all',
  status: 'all',
  urgency: 'all',
  watchedOnly: false,
  sortBy: 'newest',
};

const STATUS_LABELS = {
  reported: '01 Dilaporkan',
  checking: '02 Dicek',
  resolved: '03 Selesai',
};

export default function App() {
  const {
    tickets,
    watchedFacilities,
    loading: ticketsLoading,
    syncError,
    usingLocalFallback,
    isCloudConnected,
    retryCloudSync,
    addTicket,
    updateTicket,
    updateTicketStatus,
    deleteTicket,
    restoreTicket,
    toggleWatchFacility,
    exportBackup,
    importBackup,
    resetDemo,
  } = useTickets();

  const {
    user: adminUser,
    isAdminAuthenticated,
    signIn,
    signOut,
  } = useAuth();

  const [mode, setMode] = useState('student');
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [reportModal, setReportModal] = useState({
    open: false,
    facilityId: FACILITIES[0]?.id || 'pc-lab',
    urgency: 'medium',
    editingTicket: null,
  });
  const [backupOpen, setBackupOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [showMobileBar, setShowMobileBar] = useState(false);

  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, options = {}) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    const id = Date.now();
    setToast({
      id,
      message,
      undoTicket: options.undoTicket || null,
      tone: options.tone || 'default',
    });
    const duration = options.undoTicket ? 8000 : 4500;
    toastTimerRef.current = setTimeout(() => {
      setToast((curr) => (curr && curr.id === id ? null : curr));
    }, duration);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast(null);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Show mobile bottom bar cleanly once user scrolls below the hero top area
  useEffect(() => {
    const onScroll = () => {
      const threshold = Math.min(280, window.innerHeight * 0.42);
      setShowMobileBar(window.scrollY > threshold);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const stats = useMemo(() => calculateTicketStats(tickets), [tickets]);
  const openCountByFacility = useMemo(
    () => countOpenByFacility(tickets),
    [tickets]
  );
  const totalActiveTickets = (stats?.reported ?? 0) + (stats?.checking ?? 0);

  const filteredTickets = useMemo(
    () =>
      filterAndSortTickets(tickets, {
        ...filters,
        watchedIds: watchedFacilities,
      }),
    [tickets, filters, watchedFacilities]
  );

  const handleRequestModeChange = useCallback(
    (nextMode) => {
      if (nextMode === 'admin' && isCloudConnected && !isAdminAuthenticated) {
        setAdminLoginOpen(true);
        return;
      }
      setMode(nextMode);
    },
    [isCloudConnected, isAdminAuthenticated]
  );

  const handleAdminSignIn = useCallback(
    async (email, password) => {
      const res = await signIn(email, password);
      if (res.ok) {
        setMode('admin');
        showToast(`Login Admin berhasil (${email}).`);
      }
      return res;
    },
    [signIn, showToast]
  );

  const handleAdminSignOut = useCallback(async () => {
    await signOut();
    setMode('student');
    showToast('Sesi Admin Sarpras telah keluar.');
  }, [signOut, showToast]);

  const handleExportCsv = useCallback(() => {
    const csv = ticketsToCsv(filteredTickets);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-sarpras-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Rekap ${filteredTickets.length} tiket diunduh sebagai CSV.`);
  }, [filteredTickets, showToast]);

  const scrollToElement = useCallback((id) => {
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleOpenReport = useCallback(
    (facilityId, urgency = 'medium') => {
      setReportModal({
        open: true,
        facilityId: facilityId || FACILITIES[0]?.id || 'pc-lab',
        urgency: urgency || 'medium',
        editingTicket: null,
      });
    },
    []
  );

  const handleOpenEditTicket = useCallback((ticket) => {
    setReportModal({
      open: true,
      facilityId: ticket.facilityId || FACILITIES[0]?.id || 'pc-lab',
      urgency: ticket.urgency || 'medium',
      editingTicket: ticket,
    });
  }, []);

  const handleNavigateSection = useCallback(
    (section) => {
      if (section === 'catalog') {
        scrollToElement('sarpras-hero');
        return;
      }
      if (section === 'report') {
        handleOpenReport(FACILITIES[0]?.id || 'pc-lab', 'medium');
        return;
      }
      if (section === 'admin') {
        handleRequestModeChange('admin');
        scrollToElement('sarpras-workspace');
        return;
      }
      if (section === 'tickets') {
        scrollToElement('sarpras-tickets');
      }
    },
    [handleOpenReport, handleRequestModeChange, scrollToElement]
  );

  const handleCreateTicket = useCallback(
    async (payload) => {
      if (reportModal.editingTicket) {
        try {
          const target = reportModal.editingTicket;
          await updateTicket(target.id, payload);
          showToast(`Tiket ${target.code} berhasil diperbarui.`);
        } catch (err) {
          showToast(err?.message || 'Gagal memperbarui tiket.', { tone: 'danger' });
        }
        return;
      }

      const expectedCode = generateTicketCode(tickets);
      try {
        const created = await addTicket(payload);
        if (created?.id) {
          setSelectedTicketId(created.id);
        }
        setFilters((prev) => ({
          ...prev,
          status: prev.status === 'resolved' ? 'all' : prev.status,
        }));
        showToast(
          `Tiket ${created?.code || expectedCode} berhasil dikirim dan masuk antrean Sarpras.`
        );
        setTimeout(() => scrollToElement('sarpras-tickets'), 120);
      } catch (err) {
        showToast(err?.message || 'Gagal mengirim laporan.', { tone: 'danger' });
      }
    },
    [reportModal.editingTicket, updateTicket, addTicket, tickets, showToast, scrollToElement]
  );

  const handleUpdateStatus = useCallback(
    async (ticketId, nextStatus) => {
      try {
        await updateTicketStatus(ticketId, nextStatus);
        const target = tickets.find((item) => item.id === ticketId);
        showToast(
          `${target?.code || 'Tiket'} diperbarui ke ${STATUS_LABELS[nextStatus] || nextStatus}.`
        );
      } catch (err) {
        showToast(err?.message || 'Gagal memperbarui status tiket.', { tone: 'danger' });
      }
    },
    [updateTicketStatus, tickets, showToast]
  );

  const handleUpdateTicket = useCallback(
    async (ticketId, patch) => {
      try {
        await updateTicket(ticketId, patch);
        const target = tickets.find((item) => item.id === ticketId);
        if ('photoAfter' in patch) {
          showToast(
            patch.photoAfter
              ? `Foto bukti perbaikan ${target?.code || 'tiket'} berhasil disimpan.`
              : `Foto bukti perbaikan ${target?.code || 'tiket'} dihapus.`
          );
        } else if ('technicianNote' in patch) {
          showToast(`Catatan teknisi untuk ${target?.code || 'tiket'} tersimpan.`);
        }
      } catch (err) {
        showToast(err?.message || 'Gagal menyimpan perubahan tiket.', { tone: 'danger' });
      }
    },
    [updateTicket, tickets, showToast]
  );

  const handleDeleteTicket = useCallback(
    async (ticket) => {
      try {
        const originalIndex = tickets.findIndex((item) => item.id === ticket.id);
        const removedRecord = (await deleteTicket(ticket.id)) || {
          ticket,
          index: originalIndex >= 0 ? originalIndex : 0,
        };
        showToast(`Tiket ${ticket.code} telah dihapus.`, {
          undoTicket: removedRecord,
          tone: 'danger',
        });
      } catch (err) {
        showToast(err?.message || 'Gagal menghapus tiket.', { tone: 'danger' });
      }
    },
    [deleteTicket, tickets, showToast]
  );

  const handleUndoDelete = useCallback(async () => {
    if (!toast?.undoTicket) return;
    await restoreTicket(toast.undoTicket);
    const restoredId = toast.undoTicket.ticket?.id || toast.undoTicket.id;
    if (restoredId) {
      setSelectedTicketId(restoredId);
    }
    const code =
      toast.undoTicket.ticket?.code || toast.undoTicket.code || 'Tiket';
    dismissToast();
    showToast(`${code} berhasil dipulihkan kembali.`);
  }, [toast, restoreTicket, dismissToast, showToast]);

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#e4e9ed] text-[#14171c]">
      {/* Top Studio Hero (Fellgate Depth Carousel) */}
      <div id="sarpras-hero" className="relative z-40">
        <FellgateSarprasHero
          facilities={FACILITIES}
          openCountByFacility={openCountByFacility}
          totalActiveTickets={totalActiveTickets}
          watchedIds={watchedFacilities}
          onToggleWatch={toggleWatchFacility}
          onReportFacility={handleOpenReport}
          onNavigateSection={handleNavigateSection}
        />
      </div>

      {/* Seamless Studio Falloff Transition + Editorial Workspace */}
      <main
        id="sarpras-workspace"
        className="relative z-10 min-h-screen pb-28 md:pb-16"
        style={{
          background:
            'linear-gradient(180deg, #d5dce2 0px, #e4e9ed 110px, #e4e9ed 100%)',
        }}
      >
        <div className="mx-auto w-full max-w-[1600px] border-t border-[#14171c]/12 px-[4.2vw] pt-10 sm:pt-12">
          <div className="space-y-8 sm:space-y-10">
            <WorkspaceBar
              mode={mode}
              onModeChange={handleRequestModeChange}
              stats={stats}
              activeStatus={filters.status}
              activeFacilityId={filters.facilityId}
              activeUrgency={filters.urgency}
              watchedOnly={filters.watchedOnly}
              watchedCount={watchedFacilities.length}
              openCountByFacility={openCountByFacility}
              facilities={FACILITIES}
              extraCategory={EXTRA_CATEGORY}
              onSelectStatus={(nextStatus) =>
                setFilters((prev) => ({ ...prev, status: nextStatus }))
              }
              onSelectFacility={(nextFacilityId) =>
                setFilters((prev) => ({ ...prev, facilityId: nextFacilityId }))
              }
              onToggleUrgencyHigh={() =>
                setFilters((prev) => ({
                  ...prev,
                  urgency: prev.urgency === 'high' ? 'all' : 'high',
                }))
              }
              onToggleWatchedOnly={() =>
                setFilters((prev) => ({
                  ...prev,
                  watchedOnly: !prev.watchedOnly,
                }))
              }
              onOpenReport={() =>
                handleOpenReport(FACILITIES[0]?.id || 'pc-lab', 'medium')
              }
              onOpenBackup={() => setBackupOpen(true)}
              onExportCsv={handleExportCsv}
              isCloudConnected={isCloudConnected}
              adminUser={adminUser}
              onSignOut={handleAdminSignOut}
            />

            {syncError && (
              <div
                role="status"
                className="flex flex-col gap-3 border border-[#14171c]/20 bg-[#f9fafb]/90 px-4 py-3.5 text-[13px] text-[#14171c] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#b45309]">
                    {usingLocalFallback ? 'Mode Demo Lokal Aktif' : 'Koneksi Database'}
                  </p>
                  <p className="mt-0.5 text-[13px] leading-[1.45] text-[#4f5762]">
                    {syncError}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={retryCloudSync}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 border border-[#14171c] bg-white px-3.5 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-medium uppercase tracking-[0.08em] text-[#14171c] transition-colors hover:bg-[#14171c] hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Coba Sambungkan</span>
                </button>
              </div>
            )}

            {ticketsLoading ? (
              <div className="border border-[#14171c]/15 bg-[#f9fafb]/84 px-6 py-12 text-center font-['Martian_Mono',ui-monospace,monospace] text-[11px] uppercase tracking-[0.09em] text-[#4f5762]">
                Memuat data tiket dari Supabase...
              </div>
            ) : (
              <TicketList
                tickets={filteredTickets}
                totalCount={tickets.length}
                facilities={FACILITIES}
                extraCategory={EXTRA_CATEGORY}
                mode={mode}
                filters={filters}
                selectedTicketId={selectedTicketId}
                onSelectTicket={setSelectedTicketId}
                onFiltersChange={setFilters}
                onResetFilters={() => setFilters(INITIAL_FILTERS)}
                onUpdateStatus={handleUpdateStatus}
                onUpdateTicket={handleUpdateTicket}
                onEditTicket={handleOpenEditTicket}
                onDeleteTicket={handleDeleteTicket}
                onOpenReport={() =>
                  handleOpenReport(FACILITIES[0]?.id || 'pc-lab', 'medium')
                }
              />
            )}
          </div>

          {/* Editorial Footer */}
          <footer className="mt-14 flex flex-col gap-2 border-t border-[#14171c]/12 pt-6 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]">
              SARPRAS · SMK RPL · Pengaduan Fasilitas Sekolah
            </p>
            <p className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.09em] text-[#4f5762]">
              {isCloudConnected
                ? 'Tersinkron Realtime via Supabase PostgreSQL & Storage · PWA'
                : 'Tersimpan Lokal di Perangkat · Siap Upgrade ke Supabase Cloud'}
            </p>
          </footer>
        </div>
      </main>

      {/* Modals */}
      <ReportFormModal
        isOpen={reportModal.open}
        editingTicket={reportModal.editingTicket}
        onClose={() =>
          setReportModal((prev) => ({ ...prev, open: false, editingTicket: null }))
        }
        onSubmit={handleCreateTicket}
        initialFacilityId={reportModal.facilityId}
        initialUrgency={reportModal.urgency}
        facilities={FACILITIES}
        extraCategory={EXTRA_CATEGORY}
      />

      <BackupModal
        isOpen={backupOpen}
        onClose={() => setBackupOpen(false)}
        ticketCount={tickets.length}
        onExportBackup={exportBackup}
        onImportBackup={importBackup}
        onResetDemo={() => {
          resetDemo();
          setFilters(INITIAL_FILTERS);
        }}
      />

      <AdminLoginModal
        open={adminLoginOpen}
        onClose={() => setAdminLoginOpen(false)}
        onLogin={handleAdminSignIn}
      />

      {/* Toast Notification with Undo Support */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-3 left-3 z-50 border bg-[#14171c] px-4 py-3 text-white shadow-[0_24px_48px_-20px_rgba(10,12,16,0.55)] sm:left-auto sm:right-6 sm:w-[420px] ${
            showMobileBar ? 'bottom-[76px] md:bottom-6' : 'bottom-4 md:bottom-6'
          } ${
            toast.tone === 'danger'
              ? 'border-[#e0322b]'
              : 'border-white/15'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 flex-1 text-[13px] leading-[1.45] text-white/95">
              {toast.message}
            </p>

            <div className="flex shrink-0 items-center gap-1.5">
              {toast.undoTicket && (
                <button
                  type="button"
                  onClick={handleUndoDelete}
                  className="inline-flex min-h-[44px] items-center gap-1.5 border border-white bg-white px-3 py-2 font-['Martian_Mono',ui-monospace,monospace] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#14171c] transition-opacity hover:opacity-90 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Urungkan</span>
                </button>
              )}

              <button
                type="button"
                onClick={dismissToast}
                aria-label="Tutup notifikasi"
                className="grid h-11 w-11 place-items-center text-white/70 transition-colors hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile-Only Sticky Bottom Action Bar (hidden while at top of hero, sits at z-30 below hero z-40) */}
      <nav
        aria-label="Navigasi cepat mobile"
        className={`fixed inset-x-0 bottom-0 z-30 border-t border-[#14171c]/18 bg-[#f9fafb]/95 backdrop-blur-md transition-transform duration-200 md:hidden ${
          showMobileBar
            ? 'translate-y-0'
            : 'pointer-events-none translate-y-full'
        }`}
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-5">
          <button
            type="button"
            onClick={() => scrollToElement('sarpras-hero')}
            className="flex min-h-[54px] flex-col items-center justify-center gap-1 border-r border-[#14171c]/10 px-1 py-2 text-[#14171c] active:bg-[#14171c]/10 cursor-pointer"
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            <span className="font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.06em]">
              Katalog
            </span>
          </button>

          <button
            type="button"
            onClick={() => scrollToElement('sarpras-tickets')}
            className="flex min-h-[54px] flex-col items-center justify-center gap-1 border-r border-[#14171c]/10 px-1 py-2 text-[#14171c] active:bg-[#14171c]/10 cursor-pointer"
          >
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            <span className="font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.06em]">
              Tiket
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              handleOpenReport(FACILITIES[0]?.id || 'pc-lab', 'medium')
            }
            className="flex min-h-[54px] flex-col items-center justify-center gap-1 bg-[#14171c] px-1 py-2 text-white active:bg-black cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="font-['Martian_Mono',ui-monospace,monospace] text-[9px] font-medium uppercase tracking-[0.06em]">
              Lapor
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              handleRequestModeChange(mode === 'admin' ? 'student' : 'admin');
              scrollToElement('sarpras-workspace');
            }}
            className={`flex min-h-[54px] flex-col items-center justify-center gap-1 border-r border-[#14171c]/10 px-1 py-2 cursor-pointer ${
              mode === 'admin'
                ? 'bg-[#14171c]/[0.1] font-semibold text-[#14171c]'
                : 'text-[#14171c] active:bg-[#14171c]/10'
            }`}
          >
            <Wrench className="h-4 w-4" aria-hidden="true" />
            <span className="font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.06em]">
              Admin
            </span>
          </button>

          <button
            type="button"
            onClick={() => setBackupOpen(true)}
            className="flex min-h-[54px] flex-col items-center justify-center gap-1 px-1 py-2 text-[#14171c] active:bg-[#14171c]/10 cursor-pointer"
          >
            <Database className="h-4 w-4" aria-hidden="true" />
            <span className="font-['Martian_Mono',ui-monospace,monospace] text-[9px] uppercase tracking-[0.06em]">
              Backup
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}
