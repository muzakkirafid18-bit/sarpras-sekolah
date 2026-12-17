import { useCallback, useEffect, useState } from 'react';
import { EXTRA_CATEGORY } from '../data/facilities.js';
import { createSeedTickets } from '../data/seedTickets.js';
import {
  generateTicketCode,
  validateBackupPayload,
} from '../utils/ticketUtils.js';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import { uploadSarprasPhoto } from '../services/sarprasStorage.js';

export const STORAGE_KEY_TICKETS = 'rpl_sarpras_tickets_v1';
export const STORAGE_KEY_WATCHED = 'rpl_sarpras_watched_v1';

function rowToTicket(row) {
  return {
    id: row.id,
    code: row.code,
    facilityId: row.facility_id || EXTRA_CATEGORY.id,
    title: row.title || '',
    room: row.room || '',
    reporter: row.reporter || '',
    urgency: row.urgency || 'medium',
    status: row.status || 'reported',
    description: row.description || '',
    photoBefore: row.photo_before || null,
    photoAfter: row.photo_after || null,
    technicianNote: row.technician_note || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    resolvedAt: row.resolved_at || null,
  };
}

function readStoredTickets() {
  if (typeof window === 'undefined') return createSeedTickets();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_TICKETS);
    if (!raw) return createSeedTickets();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return createSeedTickets();
    return parsed;
  } catch {
    return createSeedTickets();
  }
}

function readStoredWatched() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_WATCHED);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id) => typeof id === 'string' && id.trim().length > 0);
  } catch {
    return [];
  }
}

function safeWriteStorage(key, value) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function useTickets() {
  const [tickets, setTickets] = useState(() =>
    isSupabaseConfigured ? [] : readStoredTickets()
  );
  const [watchedFacilities, setWatchedFacilities] = useState(readStoredWatched);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [syncError, setSyncError] = useState('');
  const [usingLocalFallback, setUsingLocalFallback] = useState(false);
  const [retryCounter, setRetryCounter] = useState(0);

  const cloudActive = Boolean(isSupabaseConfigured && supabase && !usingLocalFallback);

  // Persist local tickets when running in offline mode or temporary cloud fallback
  useEffect(() => {
    if (!cloudActive && !loading) {
      safeWriteStorage(STORAGE_KEY_TICKETS, tickets);
    }
  }, [tickets, cloudActive, loading]);

  useEffect(() => {
    safeWriteStorage(STORAGE_KEY_WATCHED, watchedFacilities);
  }, [watchedFacilities]);

  // Cloud mode: initial fetch + Realtime subscription (with automatic graceful fallback to local demo)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let active = true;
    let channel = null;

    async function fetchAll() {
      setLoading(true);
      setSyncError('');
      try {
        const { data, error } = await supabase
          .from('tickets')
          .select('*')
          .order('created_at', { ascending: false });

        if (!active) return;
        if (error) {
          throw error;
        }
        setUsingLocalFallback(false);
        setTickets((data || []).map(rowToTicket));

        channel = supabase
          .channel(`public:tickets:${retryCounter}`)
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'tickets' },
            (payload) => {
              if (!active) return;
              if (payload.eventType === 'INSERT' && payload.new) {
                const incoming = rowToTicket(payload.new);
                setTickets((prev) =>
                  prev.some((t) => t.id === incoming.id) ? prev : [incoming, ...prev]
                );
              } else if (payload.eventType === 'UPDATE' && payload.new) {
                const updated = rowToTicket(payload.new);
                setTickets((prev) =>
                  prev.map((t) => (t.id === updated.id ? updated : t))
                );
              } else if (payload.eventType === 'DELETE' && payload.old) {
                setTickets((prev) => prev.filter((t) => t.id !== payload.old.id));
              }
            }
          )
          .subscribe();
      } catch {
        if (!active) return;
        setUsingLocalFallback(true);
        setTickets(readStoredTickets());
        setSyncError(
          'Database Supabase Cloud sedang tidak aktif (kemungkinan paused/offline). Menampilkan Mode Demo Lokal sementara agar seluruh fitur tetap bisa dipakai.'
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchAll();

    return () => {
      active = false;
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [retryCounter]);

  const retryCloudSync = useCallback(() => {
    if (!isSupabaseConfigured) return;
    setUsingLocalFallback(false);
    setRetryCounter((c) => c + 1);
  }, []);

  const addTicket = useCallback(
    async (input) => {
      if (cloudActive && supabase) {
        const photoBeforeUrl = input.photoBefore
          ? await uploadSarprasPhoto(input.photoBefore, 'before')
          : '';

        const { data, error } = await supabase
          .from('tickets')
          .insert({
            facility_id: input.facilityId || EXTRA_CATEGORY.id,
            title: (input.title || '').trim(),
            room: (input.room || '').trim(),
            reporter: (input.reporter || '').trim(),
            urgency: input.urgency || 'medium',
            status: 'reported',
            description: (input.description || '').trim(),
            photo_before: photoBeforeUrl,
          })
          .select('*')
          .single();

        if (error) {
          throw new Error(error.message || 'Gagal menyimpan laporan ke Supabase.');
        }

        const created = rowToTicket(data);
        setTickets((prev) =>
          prev.some((t) => t.id === created.id) ? prev : [created, ...prev]
        );
        return created;
      }

      const now = new Date().toISOString();
      let createdTicket = null;
      setTickets((prev) => {
        const code = generateTicketCode(prev);
        const id = `tkt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

        createdTicket = {
          id,
          code,
          facilityId: input.facilityId || EXTRA_CATEGORY.id,
          title: (input.title || '').trim(),
          room: (input.room || '').trim(),
          reporter: (input.reporter || '').trim(),
          urgency: input.urgency || 'medium',
          status: 'reported',
          description: (input.description || '').trim(),
          photoBefore: input.photoBefore || null,
          photoAfter: null,
          technicianNote: '',
          createdAt: now,
          updatedAt: now,
          resolvedAt: null,
        };

        return [createdTicket, ...prev];
      });
      return createdTicket;
    },
    [cloudActive]
  );

  const updateTicket = useCallback(
    async (id, patch) => {
      if (cloudActive && supabase) {
        const dbPatch = {};
        if (patch.facilityId !== undefined) dbPatch.facility_id = patch.facilityId;
        if (patch.title !== undefined) dbPatch.title = String(patch.title).trim();
        if (patch.room !== undefined) dbPatch.room = String(patch.room).trim();
        if (patch.reporter !== undefined) dbPatch.reporter = String(patch.reporter).trim();
        if (patch.urgency !== undefined) dbPatch.urgency = patch.urgency;
        if (patch.status !== undefined) dbPatch.status = patch.status;
        if (patch.description !== undefined) dbPatch.description = String(patch.description).trim();
        if (patch.technicianNote !== undefined) {
          dbPatch.technician_note = String(patch.technicianNote).trim();
        }
        if (patch.photoBefore !== undefined) {
          dbPatch.photo_before = patch.photoBefore
            ? await uploadSarprasPhoto(patch.photoBefore, 'before')
            : '';
        }
        if (patch.photoAfter !== undefined) {
          dbPatch.photo_after = patch.photoAfter
            ? await uploadSarprasPhoto(patch.photoAfter, 'after')
            : '';
        }

        const { data, error } = await supabase
          .from('tickets')
          .update(dbPatch)
          .eq('id', id)
          .select('*')
          .single();

        if (error) {
          throw new Error(
            error.code === '42501'
              ? 'Akses ditolak: silakan login sebagai Admin Sarpras terlebih dahulu.'
              : error.message
          );
        }

        const updated = rowToTicket(data);
        setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        return updated;
      }

      const now = new Date().toISOString();
      let updatedTicket = null;
      setTickets((prev) =>
        prev.map((ticket) => {
          if (ticket.id !== id) return ticket;

          const nextStatus = patch.status ?? ticket.status;
          const resolvedAt =
            nextStatus === 'resolved'
              ? ticket.resolvedAt || now
              : patch.status !== undefined
                ? null
                : ticket.resolvedAt;

          updatedTicket = {
            ...ticket,
            ...patch,
            title: patch.title !== undefined ? String(patch.title).trim() : ticket.title,
            room: patch.room !== undefined ? String(patch.room).trim() : ticket.room,
            reporter: patch.reporter !== undefined ? String(patch.reporter).trim() : ticket.reporter,
            description:
              patch.description !== undefined
                ? String(patch.description).trim()
                : ticket.description,
            technicianNote:
              patch.technicianNote !== undefined
                ? String(patch.technicianNote).trim()
                : ticket.technicianNote,
            status: nextStatus,
            updatedAt: now,
            resolvedAt,
          };

          return updatedTicket;
        })
      );
      return updatedTicket;
    },
    [cloudActive]
  );

  const updateTicketStatus = useCallback(
    async (id, nextStatus, extraPatch = {}) => {
      return updateTicket(id, { ...extraPatch, status: nextStatus });
    },
    [updateTicket]
  );

  const deleteTicket = useCallback(
    async (id) => {
      const existingIdx = tickets.findIndex((t) => t.id === id);
      const existing = existingIdx >= 0 ? tickets[existingIdx] : null;
      if (!existing) return null;

      if (cloudActive && supabase) {
        const { error } = await supabase.from('tickets').delete().eq('id', id);
        if (error) {
          throw new Error(
            error.code === '42501'
              ? 'Akses ditolak: hanya Admin login yang bisa menghapus tiket.'
              : error.message
          );
        }
        setTickets((prev) => prev.filter((t) => t.id !== id));
        return { ticket: existing, index: existingIdx };
      }

      setTickets((prev) => prev.filter((ticket) => ticket.id !== id));
      return { ticket: existing, index: existingIdx };
    },
    [tickets, cloudActive]
  );

  const restoreTicket = useCallback(
    async (ticketOrRecord, indexOverride) => {
      if (!ticketOrRecord) return;
      const ticket = ticketOrRecord.ticket ?? ticketOrRecord;
      if (!ticket || !ticket.id) return;

      if (cloudActive && supabase) {
        const { data, error } = await supabase
          .from('tickets')
          .insert({
            id: ticket.id,
            code: ticket.code,
            facility_id: ticket.facilityId || EXTRA_CATEGORY.id,
            title: ticket.title,
            room: ticket.room,
            reporter: ticket.reporter,
            urgency: ticket.urgency || 'medium',
            status: 'reported',
            description: ticket.description || '',
            photo_before: ticket.photoBefore || '',
          })
          .select('*')
          .single();

        if (!error && data) {
          if (ticket.status !== 'reported' || ticket.technicianNote || ticket.photoAfter) {
            const { data: patched } = await supabase
              .from('tickets')
              .update({
                status: ticket.status,
                technician_note: ticket.technicianNote || '',
                photo_after: ticket.photoAfter || '',
              })
              .eq('id', data.id)
              .select('*')
              .single();
            const finalTicket = rowToTicket(patched || data);
            setTickets((prev) =>
              prev.some((t) => t.id === finalTicket.id) ? prev : [finalTicket, ...prev]
            );
            return;
          }
          const restored = rowToTicket(data);
          setTickets((prev) =>
            prev.some((t) => t.id === restored.id) ? prev : [restored, ...prev]
          );
        }
        return;
      }

      const targetIndex =
        typeof indexOverride === 'number'
          ? indexOverride
          : typeof ticketOrRecord.index === 'number'
            ? ticketOrRecord.index
            : 0;

      setTickets((prev) => {
        if (prev.some((item) => item.id === ticket.id)) return prev;
        const safeIdx = Math.max(0, Math.min(targetIndex, prev.length));
        return [...prev.slice(0, safeIdx), ticket, ...prev.slice(safeIdx)];
      });
    },
    [cloudActive]
  );

  const toggleWatchFacility = useCallback((facilityId) => {
    if (!facilityId) return;
    setWatchedFacilities((prev) =>
      prev.includes(facilityId)
        ? prev.filter((id) => id !== facilityId)
        : [...prev, facilityId]
    );
  }, []);

  const exportBackup = useCallback(() => {
    const payload = {
      app: 'sarpras-sekolah',
      version: 1,
      exportedAt: new Date().toISOString(),
      tickets,
      watchedFacilities,
    };
    return JSON.stringify(payload, null, 2);
  }, [tickets, watchedFacilities]);

  const importBackup = useCallback(
    (rawInput) => {
      if (cloudActive) {
        return {
          ok: false,
          error: 'Mode Cloud Supabase aktif — kelola data langsung melalui database Supabase.',
        };
      }
      const result = validateBackupPayload(rawInput);
      if (!result.valid) {
        return { ok: false, error: result.error, errors: result.errors };
      }
      setTickets(result.tickets);
      if (Array.isArray(result.watchedFacilities)) {
        setWatchedFacilities(result.watchedFacilities);
      }
      return {
        ok: true,
        count: result.tickets.length,
        tickets: result.tickets,
      };
    },
    [cloudActive]
  );

  const resetDemo = useCallback(() => {
    if (cloudActive) return tickets;
    const fresh = createSeedTickets();
    setTickets(fresh);
    setWatchedFacilities([]);
    return fresh;
  }, [tickets, cloudActive]);

  return {
    tickets,
    watchedFacilities,
    loading,
    syncError,
    usingLocalFallback,
    isCloudConnected: cloudActive,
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
  };
}

export default useTickets;
