# Product Requirements Document (PRD)
## Integrasi Login 1-Tap SSO Sobat-HR → DigiCare (Opsi B)

| Atribut | Detail |
| :--- | :--- |
| **Versi Dokumen** | 1.1 (Updated: Auto-Populate Profile & Data Privacy Scope) |
| **Tanggal** | 15 Desember 2026 |
| **Status** | Draft — Menunggu Review & Persiapan Sisi Sobat-HR |
| **Identity Provider (IdP)** | **Sobat-HR** (`sobat-api` Laravel 13 + `sobat-mobile` Flutter `co.sobat.sobat_hr`) |
| **Service Provider (SP)** | **DigiCare** (`wo-2` Next.js 16 + Supabase + `mobile` Expo SDK 58 `com.srtcorp.workorder`) |
| **Strategi Login** | **Opsi B — 1-Tap App-to-App SSO** (utama) + **Fallback Email & Password Sobat-HR** |

---

## 1. Latar Belakang & Tujuan

### 1.1 Masalah Saat Ini
1. Login Google OAuth di DigiCare Mobile bergantung pada browser redirect (`openAuthSessionAsync`), yang rentan bermasalah di Expo Go / device tertentu dan tidak terhubung langsung dengan status keaktifan karyawan di HRIS.
2. Karyawan PT SRT sudah memiliki akun aktif dan sesi login harian di aplikasi **Sobat-HR** (untuk absensi, cuti, payslip). Meminta karyawan mendaftar ulang atau mengingat password terpisah di DigiCare menambah friksi adopsi.

### 1.2 Tujuan (Goals)
1. **Zero-Friction Login (1-Tap):** Karyawan yang sudah login di aplikasi **Sobat-HR** dapat masuk ke **DigiCare** hanya dengan 1 ketukan (**"Masuk dengan Sobat-HR"**) tanpa mengetik ulang email dan password.
2. **Fallback Andal:** Karyawan yang belum menginstal Sobat-HR di perangkat tersebut tetap dapat login menggunakan form **Email & Password akun Sobat-HR** langsung di DigiCare.
3. **Single Source of Truth & Auto-Offboarding:** Validasi akun dilakukan real-time ke `sobat-api`. Karyawan yang statusnya `is_active = false` atau `resigned` otomatis ditolak masuk ke DigiCare.
4. **Kompatibilitas Penuh dengan Supabase RLS & Realtime:** DigiCare tetap menerbitkan sesi **Supabase Auth** (`access_token` + `refresh_token`) sehingga seluruh Row Level Security (RLS), Realtime Chat, dan tabel eksisting (`work_orders`, `assets`, `asset_repairs`, `asset_repair_chat_messages`) tetap berjalan tanpa perubahan arsitektur besar.
5. **Tidak Mengganggu Sesi Sobat-HR:** Login di DigiCare **tidak boleh** me-revoke token Sanctum aktif di Sobat-HR Mobile dan **tidak boleh** memicu konflik `device_id` binding.

### 1.3 Non-Goals
- Web Admin DigiCare (`digitalteamsrt.com/admin`) tetap mendukung login internal/demo eksisting (integrasi Web SSO bisa menjadi fase lanjutan).
- Tidak memigrasikan database DigiCare dari Supabase ke MySQL `sobat_hr`.

---

## 2. Arsitektur & Alur End-to-End

### 2.1 Flow 1 — 1-Tap App-to-App SSO (Utama)
Digunakan saat aplikasi **Sobat-HR** terinstal di HP pengguna.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant DC as DigiCare Mobile (Expo)
    participant SH as Sobat-HR Mobile (Flutter)
    participant SAPI as sobat-api (Laravel)
    participant WO as DigiCare Backend (wo-2)
    participant SB as Supabase Auth & DB

    User->>DC: Tap "Masuk dengan Sobat-HR"
    DC->>DC: Generate random `state` nonce (simpan di memory/SecureStore)
    DC->>SH: Open Deep Link<br/>sobathr://sso?client_id=digicare&redirect_uri=workorder://auth/sobat-callback&state=<STATE>
    
    alt User belum login di Sobat-HR
        SH->>User: Tampilkan halaman Login Sobat-HR dulu
        User->>SH: Login di Sobat-HR
    end

    SH->>User: Tampilkan bottom-sheet/layar konfirmasi<br/>"Masuk ke DigiCare sebagai [Nama]?" (Lanjutkan / Batal)
    User->>SH: Tap "Lanjutkan"
    SH->>SAPI: POST /api/auth/sso/authorize<br/>Authorization: Bearer <SanctumToken><br/>{ client_id: "digicare", redirect_uri, state }
    SAPI->>SAPI: Validasi user aktif & tidak resigned,<br/>simpan one-time `sso_code` (TTL 60s, single-use)
    SAPI-->>SH: { sso_code: "sc_xxx", expires_in: 60 }

    SH->>DC: Open Deep Link<br/>workorder://auth/sobat-callback?code=sc_xxx&state=<STATE>
    DC->>DC: Verifikasi `state` cocok dengan nonce awal
    DC->>WO: POST /api/auth/sobat-sso<br/>{ code: "sc_xxx" }
    WO->>SAPI: POST /api/auth/sso/exchange<br/>Header: X-Internal-Secret: <SHARED_SECRET><br/>{ code: "sc_xxx", client_id: "digicare" }
    SAPI->>SAPI: Validasi & hanguskan `sso_code` (single-use)
    SAPI-->>WO: 200 OK { user_id, employee_code, name, email, role, division, position, is_active }

    WO->>SB: Admin API: Upsert auth.users (by email) & public.profiles<br/>(jangan overwrite role IT)
    WO->>SB: Mint Supabase Session (generateLink + verifyOtp / session)
    SB-->>WO: { access_token, refresh_token, user }
    WO-->>DC: 200 OK { access_token, refresh_token }
    DC->>SB: supabase.auth.setSession({ access_token, refresh_token })
    DC->>User: Masuk ke Home Screen DigiCare
```

### 2.2 Flow 2 — Fallback Email & Password Sobat-HR
Digunakan jika Sobat-HR belum terinstal di HP atau pengguna memilih *"Login dengan Email & Password Sobat-HR"*.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant DC as DigiCare Mobile (Expo)
    participant WO as DigiCare Backend (wo-2)
    participant SAPI as sobat-api (Laravel)
    participant SB as Supabase Auth & DB

    User->>DC: Input Email & Password Sobat-HR
    DC->>WO: POST /api/auth/sobat-login { email, password }
    WO->>SAPI: POST /api/auth/verify-external<br/>Header: X-Internal-Secret: <SHARED_SECRET><br/>{ email, password, client_id: "digicare" }
    SAPI->>SAPI: Hash::check() + cek is_active & status<br/>(TANPA revoke Sanctum token & TANPA device_id check)
    SAPI-->>WO: 200 OK { user_id, employee_code, name, email, role, division, position }
    WO->>SB: Upsert auth.users & public.profiles + Mint Session
    WO-->>DC: 200 OK { access_token, refresh_token }
    DC->>SB: supabase.auth.setSession(...)
    DC->>User: Masuk ke Home Screen DigiCare
```

---

## 3. Desain Keamanan (Security Architecture)

| Mekanisme | Implementasi | Tujuan |
| :--- | :--- | :--- |
| **Authorization Code Pattern** | Sobat-HR **tidak pernah** mengirim Sanctum Bearer Token atau data user mentah via deep link. Yang dikirim hanya `sso_code` acak 64-byte (`bin2hex(random_bytes(32))`). | Mencegah token bocor lewat intent log / app lain yang mencegat deep link. |
| **Short TTL & Single-Use** | `sso_code` berlaku maksimal **60 detik** dan langsung dihapus/ditandai `used_at` saat pertama kali di-exchange. | Mencegah replay attack. |
| **CSRF `state` Nonce** | DigiCare membuat random `state` sebelum membuka Sobat-HR, dan wajib memverifikasi `state` yang kembali di `workorder://auth/sobat-callback`. | Mencegah login CSRF / deep link injection. |
| **Strict Redirect URI Whitelist** | `sobat-api` dan `sobat-mobile` hanya mengizinkan `client_id = "digicare"` dengan `redirect_uri = "workorder://auth/sobat-callback"`. | Mencegah open-redirect ke aplikasi berbahaya. |
| **Server-to-Server Secret** | Endpoint `/api/auth/sso/exchange` dan `/api/auth/verify-external` dilindungi header `X-Internal-Secret` (`hash_equals`) yang hanya disimpan di `.env` server `sobat-api` dan Vercel `wo-2`. | Memastikan hanya backend DigiCare yang bisa menukar kode / verifikasi kredensial. |
| **Rate Limiting Per-Email** | `/api/auth/verify-external` membatasi percobaan gagal per `email` (mis. 5x / menit), bukan per IP server Vercel. | Mencegah brute force tanpa memblokir semua user DigiCare yang berbagi IP Vercel. |
| **Proteksi Sesi Sobat-HR** | Semua endpoint SSO di `sobat-api` **tidak memanggil** `$user->tokens()->delete()` dan tidak mengecek `device_id`. | User tidak akan ter-logout dari Sobat-HR Mobile. |
| **Auto-Offboarding Guard** | Jika `user.is_active === false` atau `employee.status === 'resigned'`, `sobat-api` mengembalikan HTTP `403`. | Karyawan non-aktif/resign otomatis diblokir. |

---

## 4. Kontrak API

### 4.1 Sisi `sobat-api` (Laravel 13 — `https://api.sobat-hr.com`)

#### A. `POST /api/auth/sso/authorize`
- **Auth:** `middleware(['auth:sanctum'])` (dipanggil oleh `sobat-mobile` dengan token user yang sedang aktif).
- **Request Body:**
  ```json
  {
    "client_id": "digicare",
    "redirect_uri": "workorder://auth/sobat-callback",
    "state": "random-nonce-string-min-16-chars"
  }
  ```
- **Validasi:**
  - `client_id` terdaftar di config `config/sso.php` (`digicare`).
  - `redirect_uri` cocok persis dengan whitelist milik `client_id`.
  - User memiliki `is_active === true` dan `employee.status !== 'resigned'`.
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "sso_code": "8f3a9d...",
    "expires_in": 60,
    "redirect_url": "workorder://auth/sobat-callback?code=8f3a9d...&state=random-nonce..."
  }
  ```
- **Error Responses:** `401` (token invalid), `403` (akun non-aktif / resigned), `422` (client_id / redirect_uri tidak valid).

#### B. `POST /api/auth/sso/exchange`
- **Auth:** Header `X-Internal-Secret: <SOBAT_SSO_INTERNAL_SECRET>` (Server-to-Server dari `wo-2`, tanpa Sanctum).
- **Request Body:**
  ```json
  {
    "code": "8f3a9d...",
    "client_id": "digicare"
  }
  ```
- **Perilaku:** Cek `code` di DB/Cache → pastikan belum expired & belum dipakai → tandai terpakai (atomic) → kembalikan profil karyawan.
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "user": {
      "sobat_user_id": 42,
      "employee_code": "EMP-0042",
      "full_name": "Budi Santoso",
      "email": "budi@srtcorp.co.id",
      "phone": "08123456789",
      "avatar_url": "https://api.sobat-hr.com/storage/photos/emp-0042.jpg",
      "role": "staff",
      "role_display": "Staff",
      "hierarchy_level": 0,
      "division_name": "Marketing",
      "company_name": "PT SRT Corp",
      "outlet_name": null,
      "position": "Staff Marketing",
      "track_type": "head_office",
      "employment_status": "permanent",
      "is_active": true
    }
  }
  ```
- **Batasan Privasi Data (Wajib):** Endpoint SSO **dilarang** menyertakan data HR sensitif (`basic_salary`, `mandatory_overtime_amount`, `nik`, `npwp`, `bank_account_number`, `bank_account_name`, `ktp_address`, `ptkp_status`, data keluarga). Hanya data identitas kerja non-sensitif di atas yang dikirim.
- **Error Responses:** `401` (secret salah), `400/410` (kode tidak valid / sudah kadaluarsa / sudah dipakai), `403` (akun non-aktif).

#### C. `POST /api/auth/verify-external` (Fallback Email & Password)
- **Auth:** Header `X-Internal-Secret: <SOBAT_SSO_INTERNAL_SECRET>` (Server-to-Server dari `wo-2`).
- **Rate Limit:** Per `email` (5 percobaan gagal / 60 detik).
- **Request Body:**
  ```json
  {
    "email": "budi@srtcorp.co.id",
    "password": "user-password",
    "client_id": "digicare"
  }
  ```
- **Perilaku:** Cek `User::where('email', ...)` + `Hash::check()` + cek `is_active` & `employee.status !== 'resigned'`. **Tidak** membuat/menghapus Sanctum token dan **tidak** mengecek `device_id`.
- **Response `200 OK`:** Sama persis dengan payload `user` di `/api/auth/sso/exchange`.
- **Error Responses:** `401` (email/password salah), `403` (akun belum disetujui / non-aktif / resigned), `429` (terlalu banyak percobaan).

---

### 4.2 Sisi `wo-2` (Next.js 16 — `https://digitalteamsrt.com`)

#### A. `POST /api/auth/sobat-sso`
- **Request Body:** `{ "code": "8f3a9d..." }`
- **Proses:**
  1. Panggil `POST https://api.sobat-hr.com/api/auth/sso/exchange` dengan `X-Internal-Secret`.
  2. Upsert user ke Supabase `auth.users` via `supabaseAdmin.auth.admin` (cari berdasarkan `email`; jika belum ada, buat baru dengan `email_confirm: true`).
  3. Upsert `public.profiles` (`full_name`, `avatar_url`, `phone`, `division`, `position`, `company_name`, `outlet_name`, `track_type`, `employment_status`, `employee_code`, `sobat_user_id`, `sobat_synced_at`) **dengan aturan proteksi role** (lihat Section 5).
  4. Terbitkan Supabase Session (`access_token`, `refresh_token`) dan kembalikan ke DigiCare Mobile.

#### B. `POST /api/auth/sobat-login`
- **Request Body:** `{ "email": "...", "password": "..." }`
- **Proses:** Sama dengan `/api/auth/sobat-sso`, bedanya langkah 1 memanggil `POST https://api.sobat-hr.com/api/auth/verify-external`.

---

## 5. Role Mapping & Sinkronisasi Profil

### 5.1 Aturan Pemetaan Role (`sobat-hr` → `DigiCare`)
| Role di Sobat-HR (`App\Models\Role`) | Default Role di DigiCare (`public.user_role`) |
| :--- | :--- |
| `direksi`, `manager_hcm`, `manager_divisi`, `manager`, `deputy_manager`, `super_admin` | `management` |
| `pic`, `spv`, `leader`, `head_chef`, `kepala_gudang`, `staff`, `crew`, `personalia`, `hr_comben`, `developer` | `user` |

### 5.2 Aturan Proteksi Role IT (Wajib)
Jika user di `public.profiles` DigiCare sudah memiliki salah satu role internal IT:
- `head_it`
- `designer`
- `it_dev`
- `it_support`

Maka saat login SSO Sobat-HR, **role tersebut TIDAK BOLEH di-overwrite** oleh hasil mapping Sobat-HR. Sinkronisasi hanya memperbarui field profil identitas kerja (`full_name`, `avatar_url`, `phone`, `division`, `position`, `company_name`, `outlet_name`, `track_type`, `employment_status`, `sobat_user_id`, `employee_code`, `sobat_synced_at`).

### 5.3 Skema Kolom Tambahan di Supabase (`public.profiles`)
Agar halaman Profil DigiCare terisi otomatis (*zero manual input*) dan konsisten dengan Sobat-HR, tambahkan kolom berikut di `public.profiles`:

| Kolom | Tipe | Sumber dari Sobat-HR | Kegunaan di DigiCare |
| :--- | :--- | :--- | :--- |
| `sobat_user_id` | `BIGINT UNIQUE NULL` | `user.id` | Kunci sinkronisasi permanen (tahan jika email berubah) |
| `employee_code` | `TEXT NULL` | `employee.employee_code` | Tampilan NIP/Kode Karyawan di Profil & detail tiket |
| `phone` | `TEXT NULL` | `employee.phone` | No. HP / WhatsApp pelapor di Profil & kontak IT |
| `position` | `TEXT NULL` | `employee.position` | Jabatan karyawan di Profil |
| `division` | `TEXT NULL` | `employee.division.name` | Divisi di Profil + auto-fill form tiket |
| `company_name` | `TEXT NULL` | `employee.company.name` | Nama PT / entitas hukum di Profil |
| `outlet_name` | `TEXT NULL` | `employee.outlet.name` | Outlet/cabang (untuk karyawan `operational`) + auto-fill form tiket |
| `track_type` | `TEXT NULL` | `employee.track_type` | Pembeda `head_office` vs `operational` |
| `employment_status` | `TEXT NULL` | `employee.employment_status` | Badge status karyawan (`permanent` / `probation`) di Profil |
| `avatar_url` | `TEXT NULL` | `employee.photo_path` (full URL) | Foto profil di Header & Halaman Profil |
| `sobat_synced_at` | `TIMESTAMPTZ NULL` | Waktu sync terakhir | Indikator *"Terakhir disinkronkan dari Sobat-HR"* |

### 5.4 Auto-Populate Profil & Form Tiket
1. **Halaman Profil Read-Only:** Semua data identitas kerja di `mobile/app/(tabs)/profile.tsx` terisi otomatis saat login dan bersifat *read-only* (perubahan data dilakukan di Sobat-HR sebagai *single source of truth*).
2. **Auto-Fill Form Pengajuan Tiket:** Field seperti nama pelapor, divisi, dan outlet (bila ada) di form Tiket Design, Dev, dan Perbaikan Aset dapat langsung mengambil default dari `profile` hasil sinkronisasi Sobat-HR.
3. **Sinkronisasi Ulang:** Profil otomatis diperbarui setiap kali user login ulang via Sobat-HR. Opsional: sediakan tombol *"Sinkronkan Data Sobat-HR"* di halaman Profil yang memanggil backend untuk refresh data terbaru.

---

## 6. Alur UX Mobile

### 6.1 Di DigiCare Mobile (`mobile/`)
1. **Halaman Login (`mobile/app/(auth)/login.tsx`):**
   - Tombol utama (Primary CTA — Executive Navy `#1A365D`): **"Masuk dengan Sobat-HR"**.
   - Saat ditekan:
     - Cek `Linking.canOpenURL('sobathr://sso')`.
     - **Jika terinstal:** Buka deep link `sobathr://sso?client_id=digicare&redirect_uri=workorder://auth/sobat-callback&state=<STATE>`.
     - **Jika tidak terinstal:** Tampilkan modal/form **Login Email & Password Sobat-HR** secara halus (beserta info opsional *"Install Sobat-HR untuk login 1-tap"*).
   - Di bawah tombol utama, sediakan tautan sekunder: *"Atau masuk dengan Email & Password Sobat-HR"* agar user tetap punya pilihan manual kapan saja.
2. **Callback Screen (`mobile/app/auth/sobat-callback.tsx`):**
   - Menangkap `code` & `state` dari `workorder://auth/sobat-callback`.
   - Memverifikasi `state`, menampilkan loading singkat (*"Menghubungkan akun Sobat-HR..."*), memanggil `POST /api/auth/sobat-sso`, lalu `supabase.auth.setSession(...)` dan redirect ke `/(tabs)`.
3. **Halaman Profil Auto-Terisi (`mobile/app/(tabs)/profile.tsx`):**
   - Menampilkan **Avatar/Foto Profil** dari `avatar_url` (fallback inisial/ikon jika kosong), **Nama Lengkap**, **NIP (`employee_code`)**, **Jabatan (`position`)**, **Divisi (`division`)**, **Perusahaan (`company_name`)**, **Outlet (`outlet_name` jika ada)**, **Email**, **No. HP**, dan **Role DigiCare**.
   - Menampilkan badge keterangan *"Data profil disinkronkan otomatis dari Sobat-HR"* beserta waktu `sobat_synced_at`.

### 6.2 Di Sobat-HR Mobile (`sobat-mobile/`)
1. **Deep Link Listener (`app_links`):**
   - Menangkap incoming URI `sobathr://sso?client_id=digicare&redirect_uri=...&state=...` baik saat app *cold start* maupun *warm/background*.
2. **Halaman Konfirmasi SSO (`SsoConsentScreen`):**
   - Jika user belum login di Sobat-HR: simpan `pendingSsoUri`, arahkan ke `LoginScreen`, lalu setelah login berhasil otomatis buka `SsoConsentScreen`.
   - Jika user `isResigned`: tolak dan tampilkan pesan *"Akun tidak aktif untuk akses SSO"*, lalu tombol kembali ke DigiCare dengan `?error=account_inactive`.
   - Jika user aktif: tampilkan kartu konfirmasi sederhana:
     - Logo Sobat-HR ↔ DigiCare
     - *"Masuk ke **DigiCare** sebagai **Budi Santoso** (budi@srtcorp.co.id)?"*
     - Tombol **"Lanjutkan"** (panggil `POST /api/auth/sso/authorize` → buka `redirect_url` via `url_launcher`) dan **"Batal"** (kembali ke DigiCare dengan `?error=cancelled`).

---

## 7. Edge Cases & Error Handling

| Skenario | Perilaku yang Diharapkan |
| :--- | :--- |
| Aplikasi Sobat-HR tidak terinstal di HP | DigiCare otomatis membuka form fallback **Email & Password Sobat-HR** tanpa error crash. |
| User membuka Sobat-HR via SSO tapi belum login di Sobat-HR | Sobat-HR menyimpan `pendingSsoUri`, meminta login Sobat-HR sekali, lalu otomatis lanjut ke layar konfirmasi SSO. |
| User menekan "Batal" di Sobat-HR | Sobat-HR redirect ke `workorder://auth/sobat-callback?error=cancelled`; DigiCare kembali ke layar login dengan info ringan. |
| `sso_code` kadaluarsa (> 60 detik) atau dipakai ulang | `wo-2` mengembalikan error `410`; DigiCare menampilkan pesan *"Sesi verifikasi habis, silakan ketuk Masuk dengan Sobat-HR lagi."* |
| Karyawan `is_active = false` atau `resigned` | Ditolak di `sobat-api` (`403`); DigiCare menampilkan *"Akun Sobat-HR Anda tidak aktif. Hubungi HRD."* |
| Jaringan terputus saat exchange | DigiCare menampilkan alert retry tanpa menghapus sesi Sobat-HR. |
| Email karyawan berubah di Sobat-HR | Match prioritas via `sobat_user_id` di `public.profiles` sebelum fallback ke `email`, lalu update email di Supabase. |

---

## 8. Checklist Persiapan dari Sisi `sobat-hr`

Berikut seluruh hal yang harus disiapkan di repository `/Applications/XAMPP/htdocs/sobat-hr` sebelum integrasi penuh bisa dijalankan:

### 8.1 Backend — `sobat-api` (Laravel 13)
1. **Konfigurasi SSO (`config/sso.php` & `.env`):**
   - Tambah env `SOBAT_SSO_INTERNAL_SECRET` (generate minimal 64 karakter acak, misal `openssl rand -hex 32`) — nilai yang sama dipasang di `.env` / Vercel `wo-2`.
   - Daftar client whitelist (`digicare` → `redirect_uri: workorder://auth/sobat-callback`).
2. **Penyimpanan `sso_code` (Migration atau Cache):**
   - Buat tabel `sso_authorization_codes` (`code_hash`, `user_id`, `client_id`, `redirect_uri`, `expires_at`, `used_at`, `created_at`) — *atau* gunakan Laravel `Cache::put` dengan TTL 60 detik + atomic lock (`Cache::pull`). Tabel MySQL lebih disarankan agar ada audit trail dan tidak bergantung pada driver cache.
3. **Controller & Routes Baru (`SsoAuthController.php` & `routes/api.php`):**
   - `POST /api/auth/sso/authorize` (di dalam grup `auth:sanctum`).
   - `POST /api/auth/sso/exchange` (di luar `auth:sanctum`, pakai middleware validasi `X-Internal-Secret`).
   - `POST /api/auth/verify-external` (di luar `auth:sanctum`, pakai middleware `X-Internal-Secret` + rate limiter per email).
4. **Deploy ke Production (`https://api.sobat-hr.com`):**
   - Jalankan `php artisan migrate`, set `SOBAT_SSO_INTERNAL_SECRET` di server production, dan clear config cache.

### 8.2 Mobile — `sobat-mobile` (Flutter `co.sobat.sobat_hr`)
1. **Tambah Package Deep Link (`pubspec.yaml`):**
   - Tambah `app_links` (package `url_launcher: ^6.3.2` sudah terpasang di `pubspec.yaml`).
2. **Konfigurasi Android (`android/app/src/main/AndroidManifest.xml`):**
   - Tambah `<intent-filter>` di `MainActivity` untuk menangkap scheme `sobathr://sso`:
     ```xml
     <intent-filter>
         <action android:name="android.intent.action.VIEW" />
         <category android:name="android.intent.category.DEFAULT" />
         <category android:name="android.intent.category.BROWSABLE" />
         <data android:scheme="sobathr" android:host="sso" />
     </intent-filter>
     ```
   - Tambah `<intent>` di dalam `<queries>` agar Android 11+ mengizinkan Sobat-HR membuka kembali DigiCare:
     ```xml
     <intent>
         <action android:name="android.intent.action.VIEW" />
         <data android:scheme="workorder" />
     </intent>
     ```
3. **Konfigurasi iOS (`ios/Runner/Info.plist`):**
   - Tambah `CFBundleURLTypes` dengan `CFBundleURLSchemes` = `["sobathr"]`.
   - Tambah `LSApplicationQueriesSchemes` = `["workorder"]`.
4. **Implementasi Handler & UI (`lib/`):**
   - Tambah `SsoService` (call `POST /api/auth/sso/authorize` & launch `redirect_url`).
   - Tambah listener `AppLinks()` di `main.dart` (handle *initial link* saat cold start & *stream link* saat warm start).
   - Tambah `SsoConsentScreen` (tampilkan info user + tombol Lanjutkan/Batal + handle `pendingSsoUri` jika user belum login).
5. **Build & Release Update Sobat-HR Mobile:**
   - Karena ada perubahan `AndroidManifest.xml`, `Info.plist`, dan package native `app_links`, **wajib build binary baru** (APK/AAB Play Store & IPA App Store — naikkan versi dari `1.4.0+57`).
   - *Catatan:* Selama user belum update Sobat-HR Mobile ke versi baru ini, **Fallback Email & Password** di DigiCare sudah bisa langsung dipakai begitu `sobat-api` di-deploy!

### 8.3 Koordinasi Secrets & Environment Antar Tim
| Secret / Config | Lokasi | Contoh Nilai |
| :--- | :--- | :--- |
| `SOBAT_SSO_INTERNAL_SECRET` | `sobat-api/.env` & Vercel `wo-2` | `<64-char hex random>` |
| `SOBAT_API_BASE_URL` | Vercel `wo-2` | `https://api.sobat-hr.com/api` |
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel `wo-2` (sudah ada) | Secret Supabase Admin |
| Scheme Sobat-HR | `sobat-mobile` & `mobile/app.json` | `sobathr://sso` |
| Scheme DigiCare | `mobile/app.json` & `sobat-api` | `workorder://auth/sobat-callback` |

---

## 9. Acceptance Criteria & Testing Matrix

1. **1-Tap SSO (Warm & Cold Start):** User sudah login di Sobat-HR → tap *"Masuk dengan Sobat-HR"* di DigiCare → tap *"Lanjutkan"* di Sobat-HR → otomatis masuk ke Home DigiCare dalam `< 3 detik` tanpa mengetik password.
2. **Sesi Sobat-HR Tidak Terputus:** Setelah login ke DigiCare (baik 1-Tap maupun Fallback), buka kembali Sobat-HR Mobile → user tetap login dan bisa absensi normal.
3. **Fallback Tanpa Sobat-HR:** Di HP tanpa Sobat-HR, tap *"Masuk dengan Sobat-HR"* → muncul form email/password → login sukses memakai kredensial Sobat-HR.
4. **Proteksi Role IT:** User dengan role `it_support` / `head_it` / `designer` / `it_dev` di DigiCare login via Sobat-HR → role di DigiCare tetap tidak berubah.
5. **Auto-Offboarding:** Karyawan dengan `is_active = false` atau `status = resigned` di Sobat-HR ditolak login dengan pesan jelas.
6. **Keamanan Replay:** Mencoba mengirim `sso_code` yang sama dua kali ke `/api/auth/sobat-sso` menghasilkan error `410/400`.
7. **Auto-Populate Profil & Privasi Data:** Setelah login via SSO (baik 1-Tap maupun Fallback), halaman Profil DigiCare langsung menampilkan foto, nama lengkap, NIP, jabatan, divisi, perusahaan/outlet, email, dan nomor HP dari Sobat-HR tanpa input manual; dan payload API tidak mengandung field sensitif (`basic_salary`, `nik`, `npwp`, `bank_account_number`).
