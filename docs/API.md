# Referensi API

Autentikasi memakai cookie sesi Supabase. Respons error berbentuk `{ "success": false, "error": "..." }` (kecuali `/api/auth/me`, lihat di bawah).

## Publik

| Method | Endpoint | Body | Keterangan |
|---|---|---|---|
| GET | `/api/frames` | - | Frame berstatus `approved` dan aktif |
| POST | `/api/photos/upload` | multipart `file` | JPEG/PNG maks. 9,5 MB. Mengembalikan `url`, `downloadUrl`, `publicId`. Batas 60 request / 10 menit per IP |

## Autentikasi

| Method | Endpoint | Body | Keterangan |
|---|---|---|---|
| POST | `/api/auth/register` | `name`, `username`, `email`, `password` | Membuat akun Creator (201). Tidak otomatis login |
| POST | `/api/auth/login` | `identifier`, `password` | `identifier` berupa username atau email |
| POST | `/api/auth/logout` | - | Mengakhiri sesi |
| GET | `/api/auth/me` | - | `{ authenticated, role, user }`; tetap 200 jika belum login |
| POST | `/api/auth/forgot-password/lookup` | `username` | Petunjuk email yang disamarkan. 15 request / 10 menit per IP |
| POST | `/api/auth/forgot-password` | `email`, `username` (opsional) | Mengirim OTP. 10 request / 10 menit per IP, jeda 60 detik per email |
| POST | `/api/auth/verify-otp` | `email`, `otp` (6 digit) | Mengembalikan `resetToken` (berlaku 10 menit, sekali pakai) |
| POST | `/api/auth/reset-password` | `email`, `resetToken`, `newPassword` | Mengganti password |

Aturan input: username 3-30 karakter (`a-z`, `0-9`, `_`, `.`); password minimal 6 karakter, maksimal 72 byte.

## Creator (role `Creator`)

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/creator/frames` | Daftar frame milik sendiri |
| POST | `/api/creator/frames` | Unggah frame; status awal `pending_review` |
| PATCH | `/api/creator/frames/{id}` | Ubah frame; kembali ke `pending_review` (atau `archived` jika `status=archived`) |
| POST | `/api/creator/frames/{id}/archive` | Arsipkan frame |

`POST` dan `PATCH` menerima `multipart/form-data` (file di field `file`) atau JSON (field `image` berupa data URL base64).

| Field | Aturan |
|---|---|
| `name` | 2-100 karakter |
| `description` | Maks. 500 karakter |
| `poseCount` | 1, 2, 4, 6, atau 8 |
| `category` | `Cute`, `Vintage`, `Retro`, `Minimalist`, `Formal` |
| `tags` | Maks. 10 tag, masing-masing maks. 30 karakter |
| `file` / `image` | PNG maks. 15 MB (wajib saat unggah baru) |

`PATCH` memvalidasi ulang seluruh metadata, jadi `name`, `poseCount`, dan `category` tetap harus dikirim.

## Admin (role `Admin`)

| Method | Endpoint | Body | Keterangan |
|---|---|---|---|
| GET | `/api/admin/frames` | - | Semua frame |
| POST | `/api/admin/frames/{id}/review` | `decision`, `reason` | `approve`, `reject` (wajib `reason`), `archive`, `toggle_active` |
| DELETE | `/api/admin/frames/{id}` | - | Hapus permanen |
| GET | `/api/admin/users` | - | Semua pengguna |
| POST | `/api/admin/users` | `name`, `username`, `email`, `password`, `role` | `role`: `admin` atau `creator` |
| PATCH | `/api/admin/users/{id}` | `status` | `active` atau `suspended` |
| DELETE | `/api/admin/users/{id}` | - | Hapus akun; frame-nya diarsipkan lebih dulu |
| GET | `/api/admin/audit-logs` | - | 100 log terbaru |
