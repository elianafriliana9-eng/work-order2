# Product Requirements Document (PRD)
## DigiCare — IT & Creative Service Management System (Web & Mobile)

| Metadata | Detail |
| :--- | :--- |
| **Nama Produk** | DigiCare (Work Order & IT Asset Management System) |
| **Platform** | Web App (`wo-2` — Next.js 16) & Mobile App (`mobile` — Expo / React Native) |
| **Backend & Database** | Supabase (PostgreSQL, Auth, Storage, Realtime, RLS, RPC) |
| **Production Web URL** | `https://digitalteamsrt.com` |
| **Versi Dokumen** | 2.0 (Updated: 14 Desember 2026) |

---

## 1. Ringkasan Eksekutif & Visi Produk

**DigiCare** adalah sistem manajemen layanan satu pintu (*One-Door Solution*) untuk Divisi Digital & IT yang menerapkan prinsip **SOP "No Ticket, No Work"**. Sistem ini menyatukan permintaan kerja, pemantauan antrian transparan, pengelolaan inventaris & perbaikan aset, komunikasi real-time per tiket, hingga pelaporan otomatis ke Head of IT dalam satu ekosistem Web dan Mobile.

### Tujuan Utama
1. **Transparansi Antrian:** Pemohon dapat mengetahui posisi antrian tiketnya secara real-time berdasarkan masing-masing modul.
2. **Standardisasi Alur Kerja:** Seluruh permintaan Creative Design, Software Development, dan Manajemen Aset tercatat rapi dengan SLA, prioritas (`P1`, `P2`, `P3`), dan audit trail.
3. **Pengelolaan Aset Terintegrasi:** Setiap karyawan terhubung langsung ke aset yang dipegangnya untuk tanda tangan BAST digital, pelaporan kerusakan, tracking progres, chat langsung dengan IT Support, hingga pemberian feedback.
4. **Pelaporan Otomatis ke Manajemen:** Head of IT menerima laporan performa tim, kepatuhan SLA, biaya perbaikan, dan rating kepuasan user secara otomatis tanpa rekap manual.

---

## 2. Peran Pengguna & Matriks Akses (RBAC)

Peran dikelola melalui tipe ENUM `public.user_role` pada tabel `public.profiles` dan ditegakkan melalui Next.js Middleware + PostgreSQL Row Level Security (RLS).

| Role (`public.user_role`) | Label | Akses Mobile | Akses Web |
| :--- | :--- | :--- | :--- |
| `user` | Karyawan | Manajemen Aset (lapor perbaikan, tracking, chat, BAST), Antrian Tim Digital, Tiket Saya | Dashboard User (`/dashboard`, `/dashboard/asset`) |
| `management` | Divisi / Manajemen | Semua fitur `user` + pengajuan **Ticketing Design** & **Software Development** | Dashboard User + Pengajuan semua modul |
| `designer` | Designer | Semua modul | Workspace Design (`/team/design/*`), submit final design, chat tim |
| `it_dev` | IT Developer | Semua modul | Workspace Software Dev (`/admin/it-dev`), manajemen tiket programming |
| `it_support` | IT Support | Semua modul | Manajemen Aset & Perbaikan (`/admin/assets`), verifikasi/eksekusi/result perbaikan, BAST QR, balas chat tiket |
| `head_it` | Head of IT | Semua modul | Full Admin Panel (`/admin/*`), Summary All Data, Approval Design, Manajemen Outlet, Head Report & Report Otomatis Perbaikan Aset |

> **Aturan Khusus Pembuatan Tiket Perbaikan Aset:** Pembuatan tiket perbaikan aset **hanya berasal dari User** (Web `/dashboard/asset` & Mobile). Halaman Admin IT Support (`/admin/assets`) fokus pada verifikasi, eksekusi, result, inventaris, dan BAST.

---

## 3. Modul Layanan & Kebutuhan Fungsional

### 3.1. Modul 1 — Ticketing Creative Design (`category: "Design"`)
- **Akses Pengajuan:** `management`, `head_it`, `designer`.
- **Form Bertahap (5 Langkah):**
  1. Informasi Dasar (Judul, Brand, pemilihan **Outlet** per brand dari tabel `brand_outlets`).
  2. Detail Visual (Dimensi, Konsep/Referensi, Warna Primer/Sekunder/Tersier).
  3. Jadwal Meeting (**Online via LiveKit** atau Offline di Kantor IT).
  4. Deadline & Prioritas (otomatis memperhitungkan hari kerja & tabel `holidays`; deadline ketat mewajibkan alasan urgensi `P1`).
  5. Lampiran referensi & konfirmasi SOP.
- **Alur Status:** `Open` → `Verified` → `Execution` → `Review` → `Completed` / `Rejected`.
- **Aturan Revisi & Approval (SOP):**
  - Final design dari Designer memerlukan approval **Head of IT**.
  - Saat masuk `Review`, jendela revisi **24 jam** terbuka (klasifikasi revisi Minor/Major; perubahan konsep wajib tiket baru).
  - Otomatis `Completed` jika tidak ada pengajuan revisi dalam 24 jam.
- **Online Meeting:** Menggunakan **LiveKit** (Web native via `/dashboard/meeting/[id]` & Mobile via **WebView** ke `/meet/[room]`).

### 3.2. Modul 2 — Software Development (`category: "Programming"`)
- **Akses Pengajuan:** `management`, `head_it`, `it_dev`.
- **Tipe Pekerjaan:** `Bug Fix`, `New Feature`, `Maintenance`, `Develop New System`.
- **Detail Teknis:** Modul terdampak, platform, langkah reproduksi bug, alur pengguna (*user flow*), kredensial uji (opsional), dan lampiran.
- **Alur Status:** `Open` → `Verified` → `Execution` → `Review` → `Completed` / `Rejected`.
- **Online Meeting:** Mendukung **LiveKit** (Web & Mobile WebView) jika tiket bertipe meeting `Online`.

### 3.3. Modul 3 — Manajemen Aset, Perbaikan & BAST (`category: "Asset"` & `asset_repairs`)

#### A. Inventaris Aset & Pencarian
- Pencatatan lengkap: Tag Aset (`AST-...`), Nama Aset, Jenis/Kategori, Serial Number, Merek/Model, Spesifikasi, Tahun Beli, Nilai & Range Harga, Lokasi, Kondisi, Status (`Aktif`, `Dalam Perbaikan`, `Tersedia`, `Afkir`), dan PIC (`current_pic`, `current_pic_email`).
- **Search by Name:** Pencarian aktif di Web Admin (`/admin/assets`), Web User (`/dashboard/asset`), dan Mobile (`Aset & BAST`) berdasarkan **Nama Aset**, **Nama PIC**, Tag Aset, Serial Number, Brand, dan Model.

#### B. Berita Acara Serah Terima (BAST) & QR Signature
- IT Support menerbitkan BAST dari Web Admin (`/admin/assets`) dengan daftar penandatangan (*Penyerah IT*, *Penerima PIC*, *Mengetahui Atasan*).
- Tanda tangan digital dapat dilakukan via QR publik (`/assets/sign/[token]`) maupun langsung dari aplikasi Mobile (`Aset & BAST` + badge notifikasi di Home) melalui RPC `sign_bast_handover`.

#### C. Alur Ticketing Perbaikan Aset (End-to-End)

```mermaid
flowchart TD
    U[User] <-->|"Terhubung (aset yang dipegang)"| DB[(Database Aset)]
    U -->|"Tracking ticket"| L[Lapor Kerusakan / Tiket Perbaikan]
    DB --> L
    L -->|"Terbitkan tiket (Open)"| ITS[IT Support]
    L -.->|"Otomatis aktif sejak Open"| CHAT[In-App Chat by Ticket]
    ITS --> V[Verifikasi]
    V --> E[Eksekusi]
    E --> R[Result]
    R --> FB[Feedback Ticket]
    FB -->|"Konfirmasi & Rating"| U
    FB -->|"Jika belum tuntas"| E
    FB -->|"Report Otomatis (Selesai)"| HIT[Head of IT]
    FB -.->|"Selesai / Dibatalkan"| CLOSED[Chat Closed Read-Only]
```

1. **Pengajuan oleh User (Web & Mobile):**
   - Mendukung perangkat terdaftar milik user maupun perangkat umum kantor (`asset_id` nullable dengan tag `UMUM`).
   - Form Mobile (`mobile/app/order/asset.tsx`) mengikuti **DigiCare Executive Navy Design System** dengan 4 langkah:
     1. Pilih Jenis Layanan (`Perbaikan Hardware`, `Perbaikan Software`, `Pengadaan Baru`, `Mutasi / Return`).
     2. Pilih Aset (opsional), **Dropdown Kategori Perangkat** (+ input text jika `Lainnya`), serta **Dropdown Kategori Kendala** (+ input text kategori tambahan/kustom).
     3. Pilih Tingkat Urgensi (`P1 Mendesak`, `P2 Normal`, `P3 Santai`).
     4. Judul singkat, lokasi/divisi, dan kronologi.
2. **Penanganan oleh IT Support (`/admin/assets`):**
   - **Verifikasi:** Validasi kendala, assign teknisi, tentukan Target SLA (`+4 Jam`, `+24 Jam`, `+3 Hari`, `+7 Hari`, atau custom).
   - **Eksekusi:** Pengerjaan hardware/software, pencatatan diagnosa, biaya aktual, dan log timeline (status aset otomatis `Dalam Perbaikan`).
   - **Result:** Pencatatan hasil akhir perbaikan (`resolution_notes`) dan pemulihan kondisi aset (status aset kembali `Aktif`).
3. **Tracking Ticket oleh User (Web & Mobile):**
   - Stepper visual 5 tahap: **`Terbit` → `Verifikasi` → `Eksekusi` → `Result` → `Feedback`**.
4. **Feedback Ticket oleh User (Web & Mobile):**
   - Muncul otomatis saat tiket masuk tahap `Result` melalui RPC `submit_repair_feedback`.
   - User mengisi rating **1–5 bintang**, catatan opsional, dan pilihan konfirmasi:
     - **Sudah Normal (Selesai):** Status berubah ke `Selesai`, `head_it_reported_at` terisi otomatis → masuk ke **Report Otomatis Head IT**, dan chat otomatis ditutup.
     - **Belum Tuntas:** Tiket otomatis kembali ke tahap `Eksekusi` IT Support.
5. **In-App Chat by Ticket (Khusus Manajemen Aset — Tanpa LiveKit):**
   - Tiket Manajemen Aset di Mobile **tidak menggunakan LiveKit**, melainkan langsung tombol **Open Chat**.
   - Otomatis **terbuka** sejak tiket terbit (`Open`), sinkron **real-time 2 arah** (Mobile ↔ Web `/admin/assets` & `/admin/tickets/[id]`) dalam 1 room ID terpadu (`workOrderId || id`).
   - Layar chat Mobile menampilkan **Pinned Assigned Ticket Card** di bagian atas (Nomor Tiket, Prioritas, Status, Judul, Aset, Teknisi IT yang ditugaskan, dan Target SLA).
   - Otomatis **Closed (Read-Only)** saat tiket berstatus `Selesai` / `Dibatalkan` / `Completed` / `Rejected` (diblokir di level UI maupun RLS PostgreSQL).

---

## 4. Fitur Khusus Aplikasi Mobile (DigiCare)

- **Design System:** Palet **Executive Navy & Neutral** (`#1A365D`, `#0F2744`, `#EEF3F9`, `#CBD5E1`, `#f4f5f7`, `#ffffff`, serta semantik `#dc2626` khusus `P1`).
- **Beranda (`HomeScreen`):**
  - Header profil + pencarian global + filter kategori + notifikasi badge BAST tertunda.
  - Hero ringkasan tiket aktif & BAST menunggu tanda tangan.
  - Carousel Layanan Utama (dengan kontrol akses peran untuk Design & Software Dev).
  - **Antrian Tim Digital Terklasifikasi per Modul:**
    - Tab modul **Design**, **Software Dev**, dan **Aset** lengkap dengan jumlah tiket aktif dan indikator jika user punya tiket di modul tersebut.
    - Banner posisi antrian user (contoh: *"Anda di antrian #3 dari 7 (Design)"*), dapat di-tap untuk langsung melompat ke slide tiket user.
    - **Pagination Horizontal 5 Item per Slide** (*swipe* ke samping dengan dot indicator & tombol navigasi kiri/kanan).
    - Nomor antrian (`#1`, `#2`, dst.) konsisten berdasarkan tahap pengerjaan, prioritas (`P1 → P2 → P3`), dan urutan masuk (FIFO).
  - Portfolio Showcase Design.
- **Tab Tiket Saya (`tickets.tsx`):** Menampilkan badge posisi antrian (`Antrian #X dari Y`), tombol **Open Chat** untuk tiket Aset, dan tombol **Join Online Meeting (LiveKit WebView)** untuk tiket Design/Dev bertipe `Online`.
- **Tab Aset & BAST (`assets.tsx`):** BAST pending signature, Track Perbaikan Saya (stepper 5 tahap + Feedback Modal + tombol Chat IT Support), dan Inventaris Aset Saya dengan Search by Name.

---

## 5. Fitur Admin Panel & Executive Reporting (Web)

- **Dashboard Admin (`/admin` — Summary All Data):**
  - 4 KPI Global: **Total Work Order**, **Inventaris Aset**, **Tiket Perbaikan Aset**, dan **BAST Serah Terima**.
  - 3 Kartu **Summary Data Per Modul** (Design, Software Development, Aset & Perbaikan termasuk nilai aset & rata-rata rating feedback).
  - Grafik **Tiket Aktif vs Selesai Per Modul** (Recharts Grouped Bar Chart).
  - Daftar Meeting Online aktif, Design Menunggu Approval (Head IT), Aksi Cepat, dan Laporan Harian.
- **Head of IT Report (`/admin/head-report`):**
  - Analitik Work Order, deteksi kompleksitas otomatis, kepatuhan SLA & hari kerja, export **PDF** & **Excel**.
  - **Report Otomatis Perbaikan Aset (IT Support):** KPI (Total Selesai, Rata-rata Feedback User `★`, Kepatuhan SLA, Total Biaya) + tabel rekap otomatis setiap perbaikan yang telah dikonfirmasi user.

---

## 6. Arsitektur Teknis & Skema Database Utama

### Tech Stack
- **Web (`wo-2/`):** Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4, Recharts, LiveKit (`@livekit/components-react`, `livekit-server-sdk`), jsPDF, ExcelJS, Zod.
- **Mobile (`mobile/`):** Expo 53, React Native 0.79, Expo Router 5, Zustand 5, `expo-secure-store`, `react-native-webview`, `expo-document-picker`, `@supabase/supabase-js`.
- **Database & Infra:** Supabase PostgreSQL (Auth, Storage, Realtime, RLS), Vercel (Web hosting).

### Tabel Inti Supabase
| Tabel | Fungsi |
| :--- | :--- |
| `public.profiles` | Data user & `role` (`public.user_role` ENUM) |
| `public.work_orders` | Tiket Design, Software Dev, & Asset (`outlets`, `priority`, `status`, `meeting_type`, `deadline`) |
| `public.work_order_attachments` | Lampiran file tiket |
| `public.work_order_revisions` | Riwayat revisi 24 jam |
| `public.brand_outlets` | Master daftar outlet per brand |
| `public.holidays` | Kalender hari libur nasional untuk perhitungan SLA hari kerja |
| `public.assets` | Inventaris perangkat perusahaan |
| `public.asset_handovers` & `asset_handover_signers` | Dokumen BAST & tanda tangan QR/Mobile |
| `public.asset_audit_logs` | Audit trail pergerakan & maintenance aset |
| `public.asset_repairs` | Tiket perbaikan aset (`Verifikasi → Eksekusi → Result → Selesai`, SLA, feedback, `head_it_reported_at`, `work_order_id`) |
| `public.asset_repair_chat_messages` | Chat real-time per tiket aset (Realtime enabled, RLS auto-lock saat closed) |
| `public.daily_reports` & `showcase_items` | Laporan harian tim & showcase karya |

---

## 7. Kebutuhan Non-Fungsional & Kesiapan Produksi

### Keamanan
- Autentikasi via Supabase Auth (Google OAuth & Email/Password); token Mobile disimpan terenkripsi via `expo-secure-store`.
- Semua tabel dilindungi **Row Level Security (RLS)**; aksi sensitif (tanda tangan BAST, submit feedback perbaikan) menggunakan fungsi PostgreSQL `SECURITY DEFINER`.

### Checklist Production Readiness (Mobile)
- [ ] Ubah fallback `EXPO_PUBLIC_WEB_URL` di `mobile/app/meeting/[room].tsx` dari `http://localhost:3000` ke `https://digitalteamsrt.com`.
- [ ] Tambahkan `icon` (1024×1024), `splash`, `android.adaptiveIcon`, `ios.buildNumber`, dan `android.versionCode` di `mobile/app.json`.
- [ ] Tambahkan `mobile/eas.json` untuk profil build `development`, `preview`, dan `production`.
- [ ] Bersihkan file aset tidak terpakai (`dt3f_y2ce_230125.eps`, gambar nyasar di `mobile/src/`).
- [ ] Pastikan `workorder://auth/callback` terdaftar di **Supabase → Authentication → Redirect URLs**.
- [ ] Jalankan seluruh migrasi SQL di `wo-2/supabase/migrations/` pada instance Supabase production.
- [ ] Uji coba end-to-end (LiveKit WebView, Open Chat Realtime, Upload Lampiran, BAST, Feedback) pada EAS Preview Build di perangkat fisik iOS & Android.
