# SARPRAS — Aplikasi Tiket Pengaduan Fasilitas Sekolah (SMK RPL)

Aplikasi Web PWA untuk pelaporan dan pemantauan perbaikan sarana & prasarana sekolah (PC Lab, AC Kelas, Proyektor LCD, Switch & Router Jaringan, serta Meja & Kursi Praktik).

Dibangun dengan **React 19 + Vite + Tailwind CSS v4 + Supabase (PostgreSQL, Storage, Auth, Realtime)** dan desain studio editorial bergaya *depth-carousel* (`Archivo` + `Martian Mono`, sudut kotak `0px`).

- **Live Demo (Vercel + Supabase Cloud):** https://sarpras-sekolah-nu.vercel.app

## Mencoba Aplikasi (Akun Demo Admin)
- **Mode Siswa:** Bisa langsung dicoba tanpa login untuk melihat katalog 5 fasilitas sekolah, mengirim laporan kerusakan + foto kamera HP, dan memantau progres tiket secara *realtime*.
- **Mode Admin Sarpras:** Klik tab **`02 Mode Admin Sarpras`** lalu masuk dengan akun demo berikut:
  - **Email:** `admin@sarpras.id`
  - **Password:** `admin180820`

## Fitur Utama
- **Hero Katalog 5 Fasilitas Sekolah (Studio Depth-Carousel):** Drag sideways, panah, keyboard, tick mark, atau klik alat di belakang untuk memilih fasilitas, lengkap dengan `<dialog>` **Detail Alat** & tombol pantau favorit.
- **Mode Siswa (Lapor & Pantau):** Form pelaporan cepat lengkap dengan **kamera HP langsung (`capture="environment"`)** & kompresi foto otomatis, filter fasilitas/status/urgensi/dipantau, dan progress bar 3 tahap (`01 Dilaporkan → 02 Dicek → 03 Selesai`).
- **Mode Admin Sarpras (Terproteksi Supabase Auth & RLS):** Login email/password Admin, ubah status tiket, edit tiket, catatan teknisi, upload foto bukti perbaikan **Sebelum vs Sesudah** + Lightbox zoom, hapus dengan **Urungkan (Undo)**, dan **Export Rekap CSV** untuk Excel/Google Sheets.
- **Dual Mode Penyimpanan:** Otomatis memakai **Supabase Cloud (PostgreSQL + Storage + Realtime)** saat `.env.local` dikonfigurasi, dan otomatis fallback ke **LocalStorage + Backup JSON** saat dijalankan offline/demo.
- **Mobile-First & PWA:** Responsif dari layar `320px` hingga `1440px+`, siap dipasang ke layar utama HP (*Add to Home Screen*).

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:5174` di browser (atau lewat alamat Wi-Fi Network di HP).

## Menjalankan Unit Test & Production Build

```bash
npm test
npm run build
```

## Mengaktifkan Database Online Supabase (3 Langkah)

1. Buat project baru di [Supabase](https://supabase.com) dan buka **SQL Editor → New query**.
2. Jalankan seluruh isi file [`supabase-schema.sql`](./supabase-schema.sql) (membuat tabel `tickets`, kode tiket `SRP-001`, bucket foto `sarpras-photos`, aturan keamanan **RLS**, dan **Realtime**).
3. Buat 1 akun Admin di **Authentication → Users → Add user** (centang *Auto Confirm User*).
4. Salin `.env.example` menjadi `.env.local` dan isi `VITE_SUPABASE_URL` serta `VITE_SUPABASE_ANON_KEY` (Publishable / Anon key dari **Project Settings → API Keys**).

Untuk deployment di **Vercel**, masukkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` pada **Project Settings → Environment Variables**, lalu redeploy.
