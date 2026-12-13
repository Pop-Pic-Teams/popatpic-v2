# Pop@Pic! Photobooth

> Vintage Charm Meets Modern Self-Photo Studio

Aplikasi photobooth digital berbasis web. Tamu memilih frame, memotret lewat kamera (atau mengunggah dari galeri), menambahkan filter, lalu mengunduh hasilnya lewat QR code. Creator dapat mengunggah frame sendiri, dan Admin memoderasinya.

## Fitur

**Tamu (tanpa login)**
- Galeri frame dengan pencarian berdasarkan nama atau tag
- Sesi foto dengan hitung mundur 3 detik, efek suara, flash, mode cermin, dan ganti kamera depan/belakang
- Retake per foto
- Unggah dari galeri (JPEG, PNG, WebP; maks. 10 MB per file)
- 9 pilihan filter, termasuk Normal
- Unduh hasil langsung atau pindai QR code

**Creator**
- Daftar, login, dan reset password dengan kode OTP email
- Unggah frame PNG (maks. 15 MB) dengan 1, 2, 4, 6, atau 8 pose
- Edit, ajukan ulang, dan arsipkan frame milik sendiri

**Admin**
- Menyetujui, menolak (dengan alasan), mengarsipkan, mengaktifkan/menonaktifkan, dan menghapus frame
- Menambah, menangguhkan, dan menghapus pengguna
- Melihat audit log

## Teknologi

| Bagian | Teknologi |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Auth, database, storage | Supabase |
| Penyimpanan hasil foto | Cloudinary (unsigned upload preset) |
| Pengujian | Vitest |

## Memulai

### Prasyarat
- Node.js (disarankan 22.12 atau lebih baru) dan npm, atau Bun
- Proyek [Supabase](https://supabase.com)
- Akun [Cloudinary](https://cloudinary.com)

### Instalasi

```bash
git clone https://github.com/Pop-Pic-Teams/popatpic-v2.git
cd popatpic-v2
npm install
cp .env.example .env.local
npm run dev
```

Aplikasi berjalan di http://localhost:3000.

### Environment variable

| Variabel | Wajib | Keterangan |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Ya | URL proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Ya | Anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Ya | Hanya untuk server. **Jangan pernah diberi awalan `NEXT_PUBLIC_` atau di-commit.** |
| `CLOUDINARY_CLOUD_NAME` | Untuk QR | Cloud name Cloudinary |
| `CLOUDINARY_UPLOAD_PRESET` | Untuk QR | Unsigned upload preset |
| `NEXT_PUBLIC_BUCKET_FRAMES` | Tidak | Nama bucket frame (default `frames`) |

`.env.example` juga memuat `NEXT_PUBLIC_SITE_URL`, `DATABASE`, `NEXT_PUBLIC_BUCKET_TEMPLATES`, dan `NEXT_PUBLIC_BUCKET_GUEST_PHOTOS`. Kode di `src/` saat ini tidak membacanya.

### Menyiapkan Supabase
1. Siapkan tabel `users`, `categories`, `frames`, `audit_logs`, dan tabel pendukungnya (lihat [struktur data](docs/ARCHITECTURE.md#struktur-data)).
2. Buat bucket storage **publik** bernama `frames`.
3. Isi `categories` dengan `Cute`, `Vintage`, `Retro`, `Minimalist`, `Formal`.
4. Untuk reset password, atur SMTP dan pastikan template email *Reset Password* mengirim kode 6 digit (`{{ .Token }}`).

### Membuat Admin pertama
Registrasi selalu menghasilkan akun `creator`. Daftarkan satu akun, lalu jalankan di SQL Editor Supabase:

```sql
update public.users set role = 'admin' where username = 'username_anda';
```

## Skrip

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run build` | Build produksi (output di `dist/`) |
| `npm start` | Menjalankan hasil build |
| `npm run lint` | ESLint |
| `npm test` | Vitest |

## Halaman

| URL | Isi |
|---|---|
| `/` | Landing page |
| `/frames`, `/browse-frames`, `/select-frame`, `/session` | Pilih frame |
| `/booth` | Sesi foto |
| `/filters`, `/add-filters` | Pilih filter |
| `/result` | Hasil dan QR code |
| `/login` | Login Creator/Admin |
| `/creator-dashboard` | Dashboard Creator |
| `/admin-dashboard` | Dashboard Admin |

## Dokumentasi lanjutan
- [Referensi API](docs/API.md)
- [Arsitektur dan struktur data](docs/ARCHITECTURE.md)
