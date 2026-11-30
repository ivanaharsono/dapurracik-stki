# MASTER BLUEPRINT DOKUMEN LENGKAP: DAPURRACIK
## PRD + Sistem Desain (`DESIGN.md`) + Arsitektur & Kontrak Teknis + Pembagian Tugas & Prompt 3 Orang

**Nama Produk:** DapurRacik  
**Konteks Proyek:** Website Pencarian Resep Kuliner Nusantara (*Mobile-First* & *Pantry-First*) sekaligus Proyek UAS Mata Kuliah **Sistem Temu Kembali Informasi** (*Information Retrieval*), S1 Informatika, FIK UPN "Veteran" Jakarta  
**Tim:** 3 Orang (Paralel & Terintegrasi)  
**Stack:** Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + PostgreSQL 16 (`pg_trgm`) + Drizzle ORM + Zod + Vitest

> **Cara Pakai Dokumen Ini:** Cukup kirim **1 dokumen ini saja** ke seluruh anggota kelompok. Di dalamnya sudah lengkap mulai dari PRD, aturan desain (`DESIGN.md`), skema database, kontrak API & algoritma Information Retrieval, pembagian tugas 3 orang, hingga **prompt siap copas** untuk masing-masing anggota sebelum membangun website.

---

## BAGIAN 1 — PRODUCT REQUIREMENTS DOCUMENT (PRD)

### 1.1 Ringkasan Eksekutif & Visi Produk
Website pencarian resep konvensional umumnya hanya mengandalkan pencocokan judul secara persis (*"nasi goreng"*), sehingga gagal membantu saat pengguna hanya punya bahan terbatas di kulkas, butuh waktu masak cepat, memiliki pantangan diet, atau mengetik sinonim lokal (*cabe/cabai*, *brambang/bawang merah*, *telor/telur*).

**Visi Produk:** Membangun platform pencarian resep **DapurRacik** yang menggabungkan fondasi **Sistem Temu Kembali Informasi** (*Information Retrieval*) yang terukur (5 tahap *text preprocessing*, **Boolean Retrieval**, **Vector Space Model TF-IDF + Cosine Similarity**, **Okapi BM25**, dan evaluasi `P@5`/`P@10`/`R@10`/`MAP`/`MRR`) dengan pengalaman praktis di dapur (**Pantry-First Search**, *Smart Filters*, *Dynamic Portion Scaler*, dan *Cook Mode* layar penuh dengan timer per langkah).

### 1.2 Target Pengguna & Masalah Utama

| Persona | Masalah Utama | Solusi DapurRacik |
| :--- | :--- | :--- |
| **Mahasiswa / Pekerja Sibuk** | Bingung masak apa dari sisa bahan kulkas dalam waktu `< 20 menit` dan alat terbatas | *Pantry-First Search* (`%` kecocokan bahan) + filter durasi & alat (`1 Panci`, `Rice Cooker`, `Air Fryer`, `Tanpa Kompor`) |
| **Pengguna dengan Diet / Alergi** | Lelah membaca satu per satu resep yang ternyata mengandung santan, susu, atau alergen lain | Filter pantangan ketat (`Halal`, `Vegetarian`, `Bebas Susu`, `Rendah Karbo`) + operator Boolean `NOT` |
| **Pemula Memasak** | Kesulitan menghitung ulang takaran saat porsi berubah atau mengatur waktu tiap langkah | *Dynamic Portion Scaler* (`1–10` porsi), *Checklist Bahan*, dan *Cook Mode* dengan timer interaktif per langkah |
| **Penguji / Dosen STKI** | Perlu memverifikasi algoritma IR secara transparan (preprocessing, Boolean, TF-IDF, Cosine, Top-k, evaluasi) | Pemilih 4 metode (`VSM`, `Boolean`, `BM25`, `Pantry-First`), `Top-5`/`Top-10`, panel *Inspeksi Preprocessing*, rincian bobot TF-IDF, & halaman `/evaluasi` |

### 1.3 Daftar Fitur Wajib (MVP Fase 1 + Spesifikasi UAS STKI)
1. **Korpus >= 100 Dokumen Resep Terkurasi (Target: 136 Dokumen `DOC-001`..`DOC-136`):**
   - Menyimpan ID dokumen, judul, deskripsi, bahan + takaran + sinonim lokal + alergen + substitusi cepat, langkah memasak + timer, alat masak, diet, durasi, dan estimasi biaya per porsi (IDR).
   - Tersimpan di PostgreSQL dan diekspor ke `dataset/dapurracik_recipes_corpus.json` dan `.csv`.
2. **Text Preprocessing 5 Tahap Bahasa Indonesia:**
   - *Case folding* -> Normalisasi teks & sinonim lokal (`cabe`->`cabai`, `brambang`->`bawang merah`, `telor`->`telur`, `sereh`->`serai`, `mie`->`mi`) -> *Tokenization* -> *Stopword removal* -> *Stemming* berbasis aturan (adaptasi Nazief-Adriani dengan kamus akar kuliner terlindungi).
   - Hasil 5 tahap untuk query ditampilkan langsung di antarmuka web (*Inspeksi Text Preprocessing Query*).
3. **Empat Metode Pencarian & Pilihan Top-k (`Top-5`, `Top-10`, `Semua`):**
   - **Model 1 — Boolean Retrieval:** Operator `AND`, `OR`, `NOT`, tanda kurung `(...)`, prioritas `NOT > AND > OR`.
   - **Model 2 — Vector Space Model (VSM):** Pembobotan `TF-IDF` (`IDF = log10(N/df) + 1`) + `Cosine Similarity` + rincian bobot per term + *tie-breaking* 4 tingkat.
   - **Model 3 — Okapi BM25 (`k1=1.5, b=0.75`):** Model pembanding probabilistik (syarat tingkat capaian *Sangat Tinggi*).
   - **Model 4 — Pantry-First Search ("Masak dari Bahan yang Ada"):** Input multi-tag bahan + autocomplete `pg_trgm` + peringkat `%` kecocokan + info bahan yang kurang + *helpful near-match fallback* (`Zero-Result < 5%`) + *Smart Filters* (durasi, alat, diet, budget).
4. **Halaman Detail Resep Interaktif (`/resep/[slug]`):**
   - **Dynamic Portion Scaler (`1–10` porsi):** Pembulatan ramah dapur (pecahan `¼`, `⅓`, `½`, `⅔`, `¾` untuk volume; kelipatan `5/10 g` untuk massa; `secukupnya` tidak diskalakan).
   - **Checklist Bahan:** Persisten di `localStorage`, dilengkapi status pantry (`Ada` / `Kurang` / `Bumbu dasar`) dan saran substitusi singkat.
   - **Cook Mode Layar Penuh:** 1 langkah per layar, multi-timer berbasis *epoch timestamp* (tahan saat layar HP tidur), *Floating Active Timer Pill* lintas langkah, chime Web Audio API, *Screen Wake Lock*, drawer daftar bahan terskala, dan toggle tema dapur Terang/Gelap.
5. **Halaman & Skrip Evaluasi Information Retrieval (`/evaluasi` & `npm run ir:eval`):**
   - Minimal 10 query pengujian (target: **12 query** `Q01`–`Q12`) dengan *relevance judgment* penuh.
   - Menghitung otomatis `Precision@5`, `Precision@10`, `Recall@10`, `Average Precision (AP)`, `MAP`, dan `MRR` untuk 4 skenario (VSM Full, BM25, VSM Tanpa Preprocessing / Ablation, dan Boolean Retrieval).

### 1.4 Scope Fase 2 (Di Luar MVP Ini)
Login/autentikasi pengguna, *Personal Cookbook* (bookmark/folder), *Auto Shopping List* mingguan, estimasi kalori/makro lengkap, dan *pgvector semantic embeddings*. **Jangan tampilkan tautan mati di navbar untuk fitur Fase 2.**

### 1.5 Metrik Keberhasilan (KPI)
- **Time-to-Recipe:** `< 30 detik` · **Latensi Pencarian:** `< 200 ms` · **Zero-Result Rate:** `< 5%`
- **Kualitas IR:** `Precision@5 >= 0,80` dan `MAP >= 0,75` pada VSM/BM25, serta validasi perhitungan manual 100% cocok dengan output program.

---

## BAGIAN 2 — SISTEM DESAIN (`DESIGN.md` — WAJIB DIIKUTI SEMUA UI)

### 2.1 Arah Visual & "Uji Dapur"
> **Design Read:** Website pencarian resep *mobile-first* bergaya **Editorial Kuliner Hangat & Kontras Tinggi untuk Dapur**, dial **`ENERGY 2 / RHYTHM 2 / MOTION 1`**.

Empat prinsip wajib:
1. **Terbaca dari jarak 60–80 cm:** Ukuran teks body minimum `16px` (`20–26px` di Cook Mode), batas bawah mutlak `13px`, kontras target **WCAG AAA (`>= 7:1`)** untuk teks utama dan minimal **WCAG AA (`>= 4.5:1`)**.
2. **Ramah tangan basah/berminyak:** Semua *tap target* minimum **`44x44px`** (dan **`48–56px`** untuk scaler porsi, checkbox bahan, tombol timer, dan navigasi langkah Cook Mode) dengan jarak antar tombol `8–12px`.
3. **Nol distraksi:** Tidak ada pop-up, iklan, atau cerita panjang sebelum daftar bahan.
4. **Identitas editorial hangat:** Kanvas kertas linen `#FAF7F2`, garis pemisah tipis buku resep `1px solid #DDD5C9`, satu aksen utama Terakota `#B84323`, serta warna semantik Herba & Kunyit khusus untuk status dapur.

### 2.2 Palet Warna Kontras Tinggi (Terverifikasi WCAG 2.1)

| Peran Token | Hex (Light) | Pasangan Kontras & Rasio | Penggunaan |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#FAF7F2` | Teks `#1C1917` -> **16.37:1 (AAA)** | Latar utama kertas linen hangat (anti silau) |
| `--bg-surface` | `#FFFFFF` | Teks `#1C1917` -> **17.49:1 (AAA)** | Permukaan kartu resep & kotak input |
| `--bg-surface-subtle` | `#F2ECE2` | Teks `#5E564E` -> **6.13:1 (AA)** | Chip bahan cepat, bar info, skeleton |
| `--border-hairline` | `#DDD5C9` | Dekoratif / pemisah struktur | Garis tipis editorial antar bagian |
| `--border-control` | `#7D7469` | Di `#FAF7F2` -> **4.30:1 (UI Pass)** | Outline input, checkbox, tombol sekunder |
| `--text-primary` | `#1C1917` | Cast-iron / espresso | Judul, instruksi, daftar bahan |
| `--text-secondary` | `#4A433C` | Di `#FAF7F2` -> **9.10:1 (AAA)** | Subjudul, deskripsi singkat |
| `--text-muted` | `#5E564E` | Di `#FFFFFF` -> **7.20:1 (AAA)** | Durasi, alat, estimasi biaya |
| `--accent-primary` | `#B84323` | Teks `#FFFFFF` -> **5.43:1 (AA)** | CTA utama (`Cari`, `Mulai Mode Masak`, `Mulai Timer`) |
| `--accent-hover` | `#943318` | Teks `#FFFFFF` -> **7.65:1 (AAA)** | Hover CTA & teks di atas tint `#FCEEE9` (**6.75:1**) |
| `--status-match-solid` | `#1B6B44` | Teks `#FFFFFF` -> **6.50:1 (AA)** | Badge "Siap Masak 100%" di atas gambar |
| `--status-match-bg/text` | `#E7F4EC` / `#155736` | **7.58:1 (AAA)** | Status bahan tersedia & dokumen relevan |
| `--status-partial-bg/text` | `#FEF4E0` / `#7A4400` | **7.24:1 (AAA)** | Status kurang 1–2 bahan & info alergen |
| `--status-error-bg/text` | `#FEECEB` / `#A31E15` | **6.69:1 (AA)** | Pesan error & banner alarm timer selesai |
| **Dark Kitchen Cook Mode** | `#161412` / `#24211D` | Cream `#F7F3EC` -> **16.61:1 (AAA)**; CTA `#F07651` + teks `#161412` -> **6.49:1** | Mode dapur gelap opsional di dalam Cook Mode |

### 2.3 Tipografi, Radius, & Layout 3 Breakpoint
- **Font:** `Fraunces` (Google Fonts, soft serif editorial untuk H1/judul kartu/detail) + `Plus Jakarta Sans` (UI, daftar bahan, instruksi Cook Mode). Seluruh angka takaran, skor similarity, persentase, dan timer wajib menggunakan `font-variant-numeric: tabular-nums lining-nums`.
- **Skala Ukuran:** Hero H1 `clamp(1.75rem, 4.5vw, 2.5rem)` · Judul Kartu `20px` · Instruksi Cook Mode `clamp(1.25rem, 3.4vw, 1.625rem)` · Angka Timer `clamp(2rem, 6vw, 3rem)` · Body `16px` · Label `14px` · Metadata `13px`.
- **Hierarki Radius:** Kartu & panel `12px`, tombol & input `10px`, checkbox `6px`, chip bahan/filter `9999px` (jangan membuat semua elemen berbentuk pill).
- **Responsif 3 State Nyata (0 Horizontal Overflow dari 375px s.d. 1440px):**
  - **Mobile (`< 640px`):** 1 kolom penuh, padding `16px`, filter bar horizontal + `MobileFilterSheet` bottom dialog, sticky CTA bawah dengan `env(safe-area-inset-bottom)`.
  - **Tablet (`640–1023px`):** Grid 2 kolom, filter wrap rapi.
  - **Desktop (`>= 1024px`, max-width `1120px`):** Grid 3 kolom; di halaman detail menggunakan 2 kolom asimetris (kolom kiri `380px` *sticky* untuk Portion Scaler + Checklist, kolom kanan untuk Langkah Memasak).

### 2.4 Sketsa Komponen Kunci

**A. Komposer Pencarian & Kontrol IR:**
```text
+----------------------------------------------------------------------+
| Metode: [v VSM (TF-IDF)] [Boolean] [BM25] [Pantry]  | Top-k: [5][10] |
|----------------------------------------------------------------------|
| [ Cari resep / ketik query...       ] [ Cari ]  | [+ Tambah bahan..] |
| Contoh query: "sup tahu telur jahe"   "lauk pedas cabe brambang"     |
| Bahan di dapurmu: [Telur ayam x] [Tahu putih x] [Kecap manis x]      |
+----------------------------------------------------------------------+
```

**B. Kartu Resep (`RecipeCard` — Dual Mode IR & Pantry):**
```text
+--------------------------------------------------+
| [#1 · Cosine 0.5307]                   [DOC-002] | <- Foto 4:3 (width/height 800x600)
|                (Ilustrasi Hidangan)              |    Badge solid kontras tinggi
|--------------------------------------------------|
| Sup Tahu Telur Jahe Hangat                       | <- Fraunces 20px
| Term cocok: [sup] [tahu] [telur] [jahe]          | <- (Di mode Pantry: progress bar %)
| > Rincian Bobot & Skor (4 term)                  | <- Tabel TF, DF, IDF, Kontribusi
| 12 mnt · 1 Panci · Ekonomis · Rp9.500/porsi      | <- Metadata 13px
| [Halal] [Bebas Susu]                [Buka Resep] | <- Tap target >= 44px
+--------------------------------------------------+
```

**C. Cook Mode Layar Penuh:**
```text
+--------------------------------------------------+
| [x Keluar]     Langkah 2 dari 5    [Bahan] [Gelap]|
| [===========-------------------]                  |
| Timer berjalan: [ (o) Goreng tahu: 03:42 ]        | <- Floating pill multi-timer
|--------------------------------------------------|
|  Langkah 2 · Tumis Tahu Telur Kecap              |
|  Masukkan bawang merah, bawang putih, dan cabai  | <- 20-26px, kontras >= 16:1
|  rawit. Tumis hingga harum dan mulai layu.       |
|  +--------------------------------------------+  |
|  | Tumis bumbu (1 mnt 30 dtk)                 |  |
|  | 01:30    [ Mulai Timer ]  [ +1 mnt ]       |  | <- Tombol 56px tabular-nums
|  +--------------------------------------------+  |
| [ < Sebelumnya ]             [ Langkah Berikut > ]| <- Sticky 56px + safe-area
+--------------------------------------------------+
```

### 2.5 UI States Wajib & Daftar Anti-Pattern
- **3 State Data Wajib:** (1) *Loading Skeleton* berbentuk 4:3 identik (0 CLS), (2) *Helpful Empty State* (rekomendasi hampir cocok + saran substitusi atau saran pindah ke VSM bila Boolean 0 hasil), (3) *Error State* berkontras tinggi dengan tombol `Coba Muat Ulang` (`48px`).
- **Anti-Pattern yang Dilarang Keras:**
  - Cerita panjang sebelum bahan, pop-up, iklan, atau video auto-play.
  - Estetika *AI slop*: gradient biru-ungu, glow di semua elemen, glassmorphism berlapis, latar grid/dot, badge "AI Powered", emoji dekoratif di heading/tombol, tanda em dash (`—`) di teks UI, serta angka statistik atau testimoni fiktif.
  - Teks putih langsung di atas foto terang, tap target `< 44px`, menghapus `outline` fokus keyboard (`:focus-visible` wajib jelas), `<div onClick>` menggantikan `<button>`/`<a href>`, dan link navbar ke fitur Fase 2 yang belum ada.

---

## BAGIAN 3 — ARSITEKTUR TEKNIS, SKEMA DATABASE, & KONTRAK API

### 3.1 Diagram Arsitektur Sistem & Flowchart IR

<!-- DIAGRAM_ARCH -->

<!-- DIAGRAM_FLOW -->

### 3.2 Skema Database PostgreSQL (5 Tabel Relasional + `pg_trgm`)
1. **`ingredients`**: `id (uuid PK)`, `slug (unique)`, `canonical_name`, `category`, `is_pantry_staple (bool)`, `allergens (text[])`, `quick_substitute (text nullable)`.
2. **`ingredient_synonyms`**: `id (uuid PK)`, `ingredient_id (FK)`, `term`, `normalized_term (unique, GIN pg_trgm index)`.
3. **`recipes`**: `id (uuid PK)`, `doc_code (unique, DOC-001..DOC-136)`, `slug (unique)`, `title (GIN pg_trgm)`, `subtitle`, `visual_style`, `image_url`, `image_alt`, `prep_time_min`, `cook_time_min`, `total_time_min`, `default_servings`, `budget_tier`, `estimated_cost_idr`, `equipment (text[])`, `dietary_tags (text[])`, `dish_tags (text[])`, `is_published`.
4. **`recipe_ingredients`**: `id (uuid PK)`, `recipe_id (FK)`, `ingredient_id (FK)`, `display_group`, `quantity (numeric nullable)`, `unit`, `unit_type (MASS|VOLUME|COUNT|TO_TASTE)`, `preparation_note`, `is_optional`, `is_scalable`, `sort_order`.
5. **`recipe_steps`**: `id (uuid PK)`, `recipe_id (FK)`, `step_number`, `instruction`, `timer_seconds (nullable)`, `timer_label (nullable)`, `tip (nullable)`.

### 3.3 Kontrak Enum & 5 Endpoint API (Shared Contract)
- **Enum Wajib Sama:**
  - `RetrievalMethod`: `"VSM" | "BOOLEAN" | "BM25" | "PANTRY"`
  - `TopKOption`: `5 | 10 | 0` (`0` = Semua)
  - `Equipment`: `"ONE_POT" | "RICE_COOKER" | "AIR_FRYER" | "NO_STOVE"`
  - `DietaryTag`: `"HALAL" | "VEGETARIAN" | "DAIRY_FREE" | "LOW_CARB"`
  - `BudgetTier`: `"ECONOMICAL" | "STANDARD" | "SPECIAL"`
  - `DurationBucket`: `"UNDER_15" | "UNDER_30" | "OVER_30"`
  - `UnitType`: `"MASS" | "VOLUME" | "COUNT" | "TO_TASTE"`
  - **Pantry Staples Default (`assumeStaples = true`):** `garam`, `gula-pasir`, `lada-putih`, `minyak-goreng`, `air`.

| Endpoint | Parameter Query | Output Utama (`200 OK`) |
| :--- | :--- | :--- |
| `GET /api/ir/search` | `q`, `method` (`VSM`, `BOOLEAN`, `BM25`), `topK` (`5`, `10`, `0`) | `{ method, rawQuery, normalizedExpression, topK, totalMatched, totalCorpusDocs, queryPreprocessing, hits: IrSearchHit[], elapsedMs }` |
| `GET /api/ir/evaluate` | *(tanpa parameter)* | `{ corpusStats, models: [VSM, BM25, VSM_NO_PREPROC, BOOLEAN], samplePreprocessing }` |
| `GET /api/recipes/search` | `q`, `pantry`, `duration`, `equipment`, `diet`, `budget`, `exclude`, `assumeStaples` | `{ items: RankedRecipe[], fallback, parsedIntent, totalMatches, pagination, elapsedMs }` |
| `GET /api/ingredients/suggest` | `q`, `limit=8` | `{ data: IngredientSuggestion[] }` (memakai `pg_trgm` PostgreSQL) |
| `GET /api/recipes/[slug]` | path `:slug` | `{ data: RecipeDetail }` atau `404 { error: { code, message } }` |

### 3.4 Ringkasan Formula Inti Algoritma
1. **IDF & VSM Cosine Similarity:** `idf(t) = log10(N / df(t)) + 1`, `w(t, d) = tf(t, d) × idf(t)`, `Cosine(q, d) = (q · d) / (‖q‖ × ‖d‖)`.
2. **Okapi BM25 (`k1 = 1.5, b = 0.75`):** `idf_BM25(t) = ln((N - df + 0.5) / (df + 0.5) + 1)`, normalisasi panjang `1 - b + b × (|d| / avgdl)`.
3. **Tie-Breaking Deterministik (4 Tingkat):** `score DESC` -> `matchedTerms.length DESC` -> `totalTimeMin ASC` -> `docCode ASC`.
4. **Pantry Match Score:** `scored = ingredients.filter(i => !i.isOptional && !(assumeStaples && i.isPantryStaple))`, `matchPct = round(matched / scored.length × 100)`. Fallback 3 tingkat **tidak pernah** melonggarkan pantangan diet/alergi/eksklusi (`tanpa santan`).
5. **Portion Scaler (`1–10`):** `VOLUME` dibulatkan ke pecahan `¼, ⅓, ½, ⅔, ¾` (`< 3`), kelipatan `½` (`3–6`), bulat (`> 6`); `MASS` kelipatan `5 g` (`< 100`) atau `10/25 g` (`>= 100`); `TO_TASTE` tetap `"secukupnya"`.
6. **Cook Timer:** Sisa waktu dihitung dari `Math.max(0, endsAtEpochMs - Date.now())` + rekonsiliasi `visibilitychange` agar akurat meski layar tidur.

---

## BAGIAN 4 — PEMBAGIAN TUGAS 3 ORANG & PROMPT SIAP COPAS

### 4.1 Matriks Pembagian File & Tanggung Jawab (Nol Konflik Merge)

| Anggota | Area Kode Eksklusif | Tanggung Jawab Laporan, Video (5–10 mnt), & Presentasi (7 mnt) |
| :--- | :--- | :--- |
| **Orang 1** `[Nama / NIM]` | **Dataset (100+ Dokumen), DB PostgreSQL & Preprocessing 5 Tahap:** `docker-compose.yml`, `drizzle.config.ts`, `src/db/*`, `public/images/recipes/*`, `dataset/*`, `src/ir/stemmer.ts`, `src/ir/preprocessing.ts` | BAB I, BAB III.1–III.3, BAB IV.1 · Demo karakteristik korpus & 5 tahap preprocessing (2 menit). |
| **Orang 2** `[Nama / NIM]` | **Mesin IR (Boolean, VSM, BM25), Pantry Matcher, API & Evaluasi 12 Query:** `src/ir/index-builder.ts`, `boolean-retrieval.ts`, `vsm.ts`, `bm25.ts`, `evaluation.ts`, `service.ts`, `src/domain/synonyms.ts`, `intent-parser.ts`, `pantry-matcher.ts`, `src/app/api/**` | BAB II, BAB III.4, BAB IV.2–IV.3 & IV.6–IV.7, BAB V · Demo hitungan manual TF-IDF/Cosine & tabel evaluasi `/evaluasi` (2,5 menit). |
| **Orang 3** `[Nama / NIM]` | **Frontend Mobile-First, Pencarian, Evaluasi Page, Detail & Cook Mode:** `src/app/globals.css`, `layout.tsx`, `page.tsx`, `evaluasi/page.tsx`, `resep/[slug]/*`, `src/components/**`, `src/domain/portion-scaler.ts`, `cook-timer.ts` | BAB III.5, BAB IV.4–IV.5, `README.md` · Demo langsung UI (VSM/Boolean/BM25, Top-5/Top-10, Pantry-First, Portion Scaler & Cook Mode) (2,5 menit). |

### 4.2 Urutan Kerja & Integrasi (4 Hari)
1. **Hari 1 (Sync 15 menit):** Commit `src/domain/types.ts` dan `src/domain/schemas.ts` ke branch `main` lebih dulu.
2. **Hari 1–3 (Paralel):** Tiap anggota kerja di branch masing-masing (`feat/orang1-db-preproc`, `feat/orang2-ir-api`, `feat/orang3-ui-cookmode`) sambil memakai prompt di bawah.
3. **Hari 4 (Merge & Verifikasi):** Merge berurutan `Orang 1` -> `Orang 2` -> `Orang 3`, jalankan `npm run db:push && npm run db:seed && npm test && npm run ir:eval && npm run build`, lalu rekam video demo.

---

### 4.3 Prompt Siap Copas untuk Masing-Masing Anggota

> **Instruksi Pemakaian:** Lampirkan file **Master Blueprint ini** ke AI coding assistant, lalu tempelkan prompt sesuai peranmu.

#### PROMPT ORANG 1 — Database PostgreSQL, 100+ Dokumen Resep & Text Preprocessing 5 Tahap
```text
Baca dokumen Master Blueprint DapurRacik yang saya lampirkan (khususnya Bagian 1.3, Bagian 3.2, dan Bagian 3.3).
Kamu bertugas mengerjakan bagian ORANG 1: Dataset 100+ Dokumen, PostgreSQL + Drizzle, dan Pipeline Text Preprocessing 5 Tahap.

Kerjakan langkah berikut dengan TDD (Vitest):
1. Buat docker-compose.yml (PostgreSQL 16 alpine), drizzle.config.ts, src/db/schema.ts (5 tabel: ingredients, ingredient_synonyms, recipes dengan doc_code unik DOC-001..DOC-NNN, recipe_ingredients, recipe_steps), dan src/db/index.ts. Aktifkan ekstensi pg_trgm dan buat indeks GIN trigram pada nama bahan, sinonim, dan judul resep.
2. Buat korpus minimal 100 resep kuliner Nusantara terkurasi (target 120–136 resep unik, DOC-001..DOC-NNN) di src/db/seed-data.ts dan src/db/seed-data-extra.ts, mencakup menu cepat < 20 menit, 4 alat masak (ONE_POT, RICE_COOKER, AIR_FRYER, NO_STOVE), 4 tag diet (HALAL, VEGETARIAN, DAIRY_FREE, LOW_CARB), alergen, estimasi biaya IDR/porsi, substitusi cepat, dan timer per langkah.
3. Buat seed script idempotent (src/db/seed.ts) yang juga mengekspor dataset/dapurracik_recipes_corpus.json & .csv serta generator ilustrasi SVG 4:3 offline-reliable (src/db/artwork.ts). Buat repository src/db/repository.ts (getAllPublishedRecipes, getRecipeBySlug, suggestIngredientsFromDb berbasis pg_trgm).
4. Implementasikan text preprocessing 5 tahap Bahasa Indonesia di src/ir/stemmer.ts (rule-based + protected culinary roots) dan src/ir/preprocessing.ts (case folding, normalisasi sinonim lokal seperti cabe->cabai dan brambang->bawang merah, tokenisasi, stopword removal, stemming) yang mengembalikan trace lengkap setiap tahap + flag ablation (useNormalization, useStopwords, useStemming).
5. Tulis unit & integration test Vitest yang memverifikasi: >= 100 dokumen valid, seed idempotent, pg_trgm autocomplete mengenali sinonim ("cabe", "brambang", "telor"), dan 5 tahap preprocessing bekerja sesuai ekspektasi.
```

#### PROMPT ORANG 2 — Mesin IR (Boolean, VSM, BM25), Pantry Matcher, API & Evaluasi 12 Query
```text
Baca dokumen Master Blueprint DapurRacik yang saya lampirkan (khususnya Bagian 1.3, Bagian 3.3, dan Bagian 3.4).
Kamu bertugas mengerjakan bagian ORANG 2: Mesin Information Retrieval, Pantry-First Matcher, API Endpoints, dan Evaluasi 12 Query.

Kerjakan langkah berikut dengan TDD (Vitest):
1. Bangun src/ir/index-builder.ts (inverted index, posting list, df, smoothed idf = log10(N/df) + 1, vektor TF-IDF, norma L2 ||d||, dan avgdl untuk BM25).
2. Implementasikan 3 model IR pada korpus:
   - src/ir/boolean-retrieval.ts: parser & evaluator Boolean mendukung AND, OR, NOT, tanda kurung (...), prioritas NOT > AND > OR, dan operasi himpunan posting list.
   - src/ir/vsm.ts: VSM TF-IDF + Cosine Similarity dengan tie-breaking deterministik 4 tingkat (score DESC -> matchedTerms DESC -> totalTimeMin ASC -> docCode ASC), Top-5/Top-10/Semua, dan rincian kontribusi bobot per term (tfDoc, df, idf, weightDoc, weightQuery, contribution).
   - src/ir/bm25.ts: Okapi BM25 (k1 = 1.5, b = 0.75) dengan tie-breaking yang sama.
3. Implementasikan Pantry-First & Natural Language Search di src/domain/synonyms.ts, src/domain/intent-parser.ts (ekstrak durasi "< 15 menit", eksklusi "tanpa santan", alat, diet, budget), dan src/domain/pantry-matcher.ts (% kecocokan bahan, toggle pantry staples default aktif, fallback 3 tingkat yang tidak pernah melonggarkan diet/alergi/eksklusi).
4. Implementasikan evaluasi otomatis 12 query di src/ir/evaluation.ts + skrip CLI src/scripts/run-evaluation.ts (npm run ir:eval) menghitung P@5, P@10, R@10, AP, MAP, dan MRR untuk 4 skenario (VSM Full, BM25, VSM Tanpa Preprocessing, dan Boolean) dan menyimpan dataset/evaluation_results.json.
5. Buat 5 Route Handler tervalidasi Zod sesuai kontrak Bagian 3.3: GET /api/ir/search, GET /api/ir/evaluate, GET /api/recipes/search, GET /api/ingredients/suggest, GET /api/recipes/[slug]. Tulis unit test Vitest untuk semua algoritma termasuk verifikasi matematis TF-IDF/Cosine dan metrik P@5/MAP/MRR.
```

#### PROMPT ORANG 3 — Frontend Mobile-First, Pencarian IR/Pantry, Halaman `/evaluasi`, Detail & Cook Mode
```text
Baca dokumen Master Blueprint DapurRacik yang saya lampirkan (WAJIB patuhi seluruh Bagian 2 Sistem Desain & Anti-Pattern serta kontrak API Bagian 3.3).
Kamu bertugas mengerjakan bagian ORANG 3: Antarmuka Web Mobile-First (Next.js App Router + Tailwind CSS v4), Portion Scaler, dan Cook Mode.

Kerjakan langkah berikut:
1. Implementasikan token CSS 3 layer (Light Editorial + Dark Kitchen Cook Mode) di src/app/globals.css, muat font Fraunces & Plus Jakarta Sans di src/app/layout.tsx dengan landmark aksesibel & skip link, buat SiteHeader.tsx (hanya 2 link nyata: "Cari Resep" -> "/" dan "Evaluasi IR" -> "/evaluasi"), dan ikon kuliner kustom di src/components/icons.tsx (tanpa emoji dekoratif).
2. Bangun halaman utama src/app/page.tsx (SSR) dan src/components/search/RecipeSearchClient.tsx:
   - Pemilih 4 metode pencarian (VSM, Boolean, BM25, Pantry-First), pemilih Top-k (Top-5, Top-10, Semua), kolom input query + tombol "Cari" eksplisit, dan contoh query per metode.
   - Panel Inspeksi Text Preprocessing Query 5 tahap saat mode IR aktif.
   - Combobox multi-tag bahan pantry (/api/ingredients/suggest, navigasi keyboard), bahan cepat, toggle bumbu dasar, Smart Filter Bar, dan MobileFilterSheet (tutup dengan Escape).
   - RecipeCard.tsx: foto 4:3 (width/height 800x600), badge DOC-XXX, badge peringkat #1 & skor similarity (atau % kecocokan di mode Pantry), term cocok, panel lipat Rincian Bobot & Skor TF-IDF, serta 3 UI state lengkap (Loading Skeleton, Helpful Empty State, Error State).
3. Bangun halaman src/app/evaluasi/page.tsx menampilkan statistik korpus, tabel perbandingan 4 model (P@5, P@10, R@10, MAP, MRR), contoh preprocessing dokumen, dan rincian 12 query uji beserta tautan uji langsung.
4. Implementasikan src/domain/portion-scaler.ts (1-10 porsi, pecahan ¼/⅓/½/⅔/¾, pembulatan gram/ml, secukupnya) dan src/domain/cook-timer.ts (multi-timer berbasis epoch timestamp) beserta unit test Vitest.
5. Bangun halaman detail src/app/resep/[slug]/page.tsx, RecipeDetailClient.tsx (Portion Scaler tombol 48x48px + checklist bahan persisten di localStorage), dan CookModeModal.tsx layar penuh (1 langkah per layar, teks 20-26px, timer per langkah + Floating Active Timer Pill, Web Audio chime, Screen Wake Lock, drawer bahan terskala, toggle tema dapur Terang/Gelap).
6. Pastikan 0 horizontal overflow di 375px, 768px, 1024px, dan 1440px, semua tap target >= 44x44px, kontras WCAG AA/AAA, dan nol anti-pattern AI slop.
```
