# Arsitektur

## Gambaran sistem

```mermaid
flowchart LR
  B[Browser<br/>kamera + canvas] --> A[Next.js API routes]
  A --> SA[Supabase Auth]
  A --> DB[(Supabase Postgres)]
  A --> ST[Supabase Storage<br/>frame PNG]
  A --> CL[Cloudinary<br/>hasil foto]
  CL --> QR[QR code untuk unduh]
```

Penggabungan foto, filter, dan frame dilakukan di browser (`src/utils/canvas.ts`). Jika sebuah slot pada frame tidak transparan, kode mencoba melubanginya secara otomatis.

## Struktur folder

| Folder | Isi |
|---|---|
| `src/app/` | Halaman dan API route (App Router) |
| `src/guest/`, `src/creator/`, `src/admin/` | Tampilan utama per peran |
| `src/features/` | Logika per domain (`auth`, `frames`, `photos`, `users`); subfolder `server/` hanya untuk server |
| `src/components/` | Komponen UI bersama |
| `src/context/` | `AuthContext`, `SessionContext` (sesi foto di `sessionStorage`) |
| `src/routes/` | `RoleGuard`, `ProtectedRoute` |
| `src/utils/` | Canvas, audio, navigasi, klien Supabase |
| `tests/` | Pengujian Vitest |

## Alur sesi foto

`/frames` → `/booth` → `/filters` → `/result`

## Siklus status frame

```mermaid
stateDiagram-v2
  [*] --> pending_review: Creator mengunggah
  pending_review --> approved: Admin approve
  pending_review --> rejected: Admin reject
  rejected --> pending_review: Creator ajukan ulang
  approved --> pending_review: Creator mengubah
  approved --> archived: Arsip
```

Hanya frame `approved` dengan `is_active = true` yang tampil untuk tamu.

## Struktur data

> Berdasarkan diagram skema Supabase proyek (13 Desember 2026). Default, nilai enum, index, trigger, dan kebijakan RLS belum dicakup. Repository belum memuat file migrasi SQL.

```mermaid
erDiagram
  users ||--o{ frames : "creator_id"
  users |o--o{ frames : "reviewed_by"
  users |o--o{ categories : "created_by"
  users ||--o{ audit_logs : "admin_id"
  categories ||--o{ frames : "category_id"
  layout_templates |o--o{ frames : "template_id"
  frames |o--o{ guest_photos : "frame_id"

  users {
    uuid id PK "merujuk auth.users.id"
    text email UK
    text username "boleh kosong"
    text full_name "boleh kosong"
    user_role role
    account_status account_status
    text creator_rejection_reason "boleh kosong"
    timestamptz created_at
    timestamptz updated_at
  }
  categories {
    uuid id PK
    text name UK
    text slug UK
    text description "boleh kosong"
    uuid created_by FK "boleh kosong"
    timestamptz created_at
    timestamptz updated_at
  }
  layout_templates {
    uuid id PK
    text name
    int4 pose_count
    text svg_file_url "boleh kosong"
    jsonb slot_config
    bool is_active
    timestamptz created_at
  }
  frames {
    uuid id PK
    uuid creator_id FK
    uuid category_id FK
    uuid template_id FK "boleh kosong"
    text name
    text description "boleh kosong"
    int4 pose_count
    jsonb slot_config
    text_array tags
    text asset_url
    text thumbnail_url "boleh kosong"
    text copyright_attribution "boleh kosong"
    frame_status status
    bool is_active
    text review_notes "boleh kosong"
    uuid reviewed_by FK "boleh kosong"
    timestamptz created_at
    timestamptz updated_at
  }
  audit_logs {
    uuid id PK
    uuid admin_id FK
    text action
    text target_type
    uuid target_id
    jsonb details "boleh kosong"
    timestamptz created_at
  }
  guest_photos {
    uuid id PK
    uuid frame_id FK "boleh kosong"
    text photo_url
    text filter_used
    text source_type "boleh kosong"
    timestamptz expires_at "boleh kosong"
    timestamptz created_at
  }
  photos {
    uuid id PK
    text image_url
    text public_id
    timestamptz created_at
  }
```

Catatan:
- `users` juga memiliki satu kolom wajib bertipe `creator_app_status` (status pengajuan Creator). Kode aplikasi tidak mengisinya.
- Tabel `layout_templates`, `guest_photos`, dan `photos` ada di database, tetapi kode di `src/` saat ini tidak membaca atau menulisnya.

## Catatan deployment

- Rate limit dan daftar token reset yang sudah dipakai disimpan di memori proses. Keduanya hilang saat restart dan tidak dibagi antar-instance.
- Output build berada di `dist/`, sesuai `next.config.mjs`.
