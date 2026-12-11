-- ============================================================================
-- SARPRAS SEKOLAH — Supabase PostgreSQL Schema, RLS Policies, Storage & Realtime
-- ============================================================================

-- 1. Sequence untuk kode tiket berurutan (SRP-001, SRP-002, ...)
create sequence if not exists public.sarpras_ticket_seq start 1;

create or replace function public.next_sarpras_code()
returns text
language plpgsql
as $$
declare
  seq_val bigint;
begin
  seq_val := nextval('public.sarpras_ticket_seq');
  return 'SRP-' || lpad(seq_val::text, 3, '0');
end;
$$;

-- 2. Tabel utama tickets
create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default public.next_sarpras_code(),
  facility_id text not null default 'lainnya',
  title text not null check (char_length(trim(title)) > 0),
  room text not null check (char_length(trim(room)) > 0),
  reporter text not null check (char_length(trim(reporter)) > 0),
  urgency text not null default 'medium' check (urgency in ('low', 'medium', 'high')),
  status text not null default 'reported' check (status in ('reported', 'checking', 'resolved')),
  description text not null default '',
  photo_before text not null default '',
  photo_after text not null default '',
  technician_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- Index untuk filter cepat
create index if not exists idx_tickets_status on public.tickets (status);
create index if not exists idx_tickets_facility on public.tickets (facility_id);
create index if not exists idx_tickets_created_at on public.tickets (created_at desc);

-- Trigger otomatis update updated_at & resolved_at
create or replace function public.handle_ticket_timestamps()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  if new.status = 'resolved' and (old.resolved_at is null) then
    new.resolved_at := now();
  elsif new.status <> 'resolved' then
    new.resolved_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_tickets_timestamps on public.tickets;
create trigger trg_tickets_timestamps
before update on public.tickets
for each row execute function public.handle_ticket_timestamps();

-- 3. Aktifkan Row Level Security (RLS)
alter table public.tickets enable row level security;

-- Siapa saja (siswa/guru) boleh melihat daftar tiket secara transparan
drop policy if exists "Public can read tickets" on public.tickets;
create policy "Public can read tickets"
on public.tickets
for select
to anon, authenticated
using (true);

-- Siswa (tanpa login) boleh mengirim laporan baru (hanya status awal 'reported')
drop policy if exists "Public can create reported tickets" on public.tickets;
create policy "Public can create reported tickets"
on public.tickets
for insert
to anon, authenticated
with check (
  status = 'reported'
  and char_length(trim(title)) > 0
  and char_length(trim(room)) > 0
  and char_length(trim(reporter)) > 0
);

-- HANYA Admin Sarpras yang sudah login (authenticated) boleh ubah status/catatan/bukti
drop policy if exists "Admin can update tickets" on public.tickets;
create policy "Admin can update tickets"
on public.tickets
for update
to authenticated
using (true)
with check (true);

-- HANYA Admin Sarpras yang sudah login boleh menghapus tiket
drop policy if exists "Admin can delete tickets" on public.tickets;
create policy "Admin can delete tickets"
on public.tickets
for delete
to authenticated
using (true);

-- 4. Aktifkan Realtime untuk update otomatis antar HP siswa & laptop Admin
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'tickets'
  ) then
    alter publication supabase_realtime add table public.tickets;
  end if;
end $$;

-- 5. Storage Bucket untuk foto kerusakan (before/) & bukti perbaikan (after/)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'sarpras-photos',
  'sarpras-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Policy Storage: publik bisa lihat foto & unggah foto kerusakan ke folder before/
drop policy if exists "Public can view sarpras photos" on storage.objects;
create policy "Public can view sarpras photos"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'sarpras-photos');

drop policy if exists "Public can upload before photos" on storage.objects;
create policy "Public can upload before photos"
on storage.objects
for insert
to anon, authenticated
with check (
  bucket_id = 'sarpras-photos'
  and (storage.foldername(name))[1] = 'before'
);

-- Policy Storage: HANYA Admin login bisa unggah foto bukti perbaikan ke after/ & hapus foto
drop policy if exists "Admin can upload after photos" on storage.objects;
create policy "Admin can upload after photos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'sarpras-photos'
  and (storage.foldername(name))[1] in ('before', 'after')
);

drop policy if exists "Admin can delete sarpras photos" on storage.objects;
create policy "Admin can delete sarpras photos"
on storage.objects
for delete
to authenticated
using (bucket_id = 'sarpras-photos');

-- 6. Data contoh awal (hanya masuk jika tabel masih kosong)
insert into public.tickets (facility_id, title, room, reporter, urgency, status, description, technician_note)
select * from (
  values
    (
      'pc-lab',
      'PC Workstation No Signal & Kipas PSU Berbunyi Keras',
      'Lab RPL 1 · Meja 04',
      'Raka Pratama (XI RPL 1)',
      'high',
      'reported',
      'Saat dinyalakan lampu indikator menyala sebentar lalu monitor menampilkan No Signal. Terdengar bunyi getar keras dari belakang casing.',
      ''
    ),
    (
      'ac-kelas',
      'AC Split Tidak Dingin & Meneteskan Air',
      'Ruang Kelas XI RPL 2',
      'Nadia Kusuma (XI RPL 2)',
      'medium',
      'checking',
      'Suhu disetel 18°C tapi udara yang keluar tidak dingin dan air menetes dari sisi kanan unit indoor.',
      'Teknisi sudah cek filter dan saluran drainase, dijadwalkan pembersihan evaporator siang ini.'
    ),
    (
      'proyektor',
      'Proyektor Tampilan Menguning & Port HDMI Longgar',
      'Ruang Teori 04',
      'Dimas Saputra (X RPL 1)',
      'medium',
      'reported',
      'Tampilan proyeksi dominan kuning dan sering putus-nyambung jika kabel HDMI tersenggol sedikit.',
      ''
    ),
    (
      'router-lab',
      'Switch Port 13–16 Mati Tidak Ada Link Jaringan',
      'Lab Jaringan / RPL 2',
      'Aulia Rahman (XII RPL 1)',
      'low',
      'resolved',
      'Empat komputer di baris belakang tidak mendapatkan IP DHCP dari switch rak utama.',
      'Kabel patch cord & konektor RJ45 sudah diganti baru, seluruh port kembali normal 1 Gbps.'
    )
) as v(facility_id, title, room, reporter, urgency, status, description, technician_note)
where not exists (select 1 from public.tickets limit 1);
