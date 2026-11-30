# DESIGN.md: Sistem Desain Platform Pencarian Resep Mobile-First

**Versi:** 1.0 (Draft untuk Persetujuan)  
**Referensi PRD:** `prd_recipe_search.md`  
**Status Brand:** `[NAMA PRODUK]` (Placeholder sementara sampai nama & logo final ditetapkan; jangan generate logo/maskot final tanpa konfirmasi pemilik produk)

---

## 1. Arah Visual & Design Read

> **Design Read:** Website pencarian resep *pantry-first* untuk pekerja sibuk, pengguna dengan pantangan diet, dan pemula memasak, dengan gaya **Editorial Kuliner Hangat & Kontras Tinggi untuk Dapur**, dial **`ENERGY 2 / RHYTHM 2 / MOTION 1`**.

### Prinsip Inti ("Uji Dapur")
Setiap keputusan visual wajib lolos empat kondisi nyata saat memasak di dapur:
1. **Terbaca dari jarak 60–80 cm:** Ponsel sering disandarkan di meja dapur. Ukuran teks minimum 16px (18–20px di Cook Mode) dengan rasio kontras target **WCAG AAA (>= 7:1)** untuk teks utama dan **WCAG AA (>= 4.5:1)** sebagai batas bawah mutlak.
2. **Nyaman disentuh tangan basah atau berminyak:** Semua *tap target* minimum **44x44px** (dan **48–56px** untuk kontrol aktif di dapur seperti scaler porsi, checkbox bahan, tombol timer, dan navigasi langkah), dengan jarak antar target minimum **8–12px**.
3. **Nol distraksi visual:** Tidak ada pop-up, banner promosi yang mendorong konten turun, atau cerita panjang sebelum daftar bahan. Foto makanan dan informasi kecocokan bahan adalah pusat perhatian.
4. **Identitas editorial yang hangat, bukan aplikasi SaaS generik:** Permukaan dasar kertas linen hangat (`#FAF7F2`), garis pemisah tipis bergaya buku resep cetak (`1px`), satu aksen utama rempah terakota (`#B84323`), serta warna semantik herba dan kunyit khusus untuk status ketersediaan bahan.

### Tiga Dial Visual
| Dial | Nilai | Implementasi Konkret |
|---|---|---|
| **ENERGY** | **2 (Hangat & Seimbang)** | Kehangatan datang dari fotografi makanan autentik, latar kertas linen, dan serif editorial lembut, bukan dari gradient mencolok atau efek neon. |
| **RHYTHM** | **2 (Terstruktur dengan Variasi Terarah)** | Area pencarian pantry di atas tenang dan fokus; resep teratas dengan kecocokan 100% mendapat perlakuan *featured* lebih lega, diikuti daftar kartu resep yang mudah dipindai cepat. |
| **MOTION** | **1 (Fungsional Saja)** | Transisi mikro cepat (`120–180ms ease-out`) untuk chip bahan, perubahan angka porsi, centang bahan, dan pergantian langkah Cook Mode. Bebas animasi melayang/berdenyut terus-menerus; wajib menghormati `prefers-reduced-motion: reduce`. |

### Motif Identitas
- **Garis Cetak Buku Resep (*Editorial Hairline Rule*):** Pemisah `1px solid` bernuansa batu hangat (`#DDD5C9`) untuk memisahkan kelompok bahan dan seksi detail resep, alih-alih membungkus semuanya dengan bayangan tebal.
- **Satu Aksen Terarah:** Warna Terakota (`#B84323`) hanya dipakai pada aksi paling menentukan di layar (CTA "Cari Resep", tombol "Mulai Mode Masak", tombol aktif timer, dan indikator fokus/pilihan primer).

---

## 2. Arsitektur Token Warna (Kontras Tinggi & Terverifikasi WCAG)

Palet dibatasi secara disiplin: **netral kertas hangat & tinta besi cor** + **1 warna aksen utama (Terakota)** + **warna semantik khusus status dapur** (Herba untuk bahan tersedia, Kunyit untuk kurang 1–2 bahan, Cabai untuk error/alarm).

### 2.1 Layer 1: Primitive Tokens

```css
:root {
  /* Warm Neutrals (Kertas Linen & Besi Cor) */
  --stone-50:  #FAF7F2; /* Kanvas utama: putih kertas hangat, mengurangi silau lampu dapur */
  --stone-0:   #FFFFFF; /* Permukaan kartu & input agar foto makanan tetap natural */
  --stone-100: #F2ECE2; /* Permukaan sekunder: chip default, bar info, skeleton */
  --stone-200: #DDD5C9; /* Garis pemisah struktural (non-interaktif) */
  --stone-500: #7D7469; /* Border kontrol interaktif (kontras UI >= 3:1) */
  --stone-600: #5E564E; /* Teks metadata / muted */
  --stone-700: #4A433C; /* Teks sekunder / deskripsi */
  --stone-950: #1C1917; /* Teks utama: espresso / cast-iron */

  /* Brand Accent: Roasted Terracotta (Cabai Panggang) */
  --terracotta-50:  #FCEEE9;
  --terracotta-600: #B84323;
  --terracotta-700: #943318;
  --terracotta-400: #F07651; /* Khusus Dark Kitchen Cook Mode */

  /* Semantic: Pantry Match (Daun Pandan / Herba) */
  --herb-50:  #E7F4EC;
  --herb-600: #1B6B44;
  --herb-700: #155736;
  --herb-400: #52C98A; /* Khusus Dark Kitchen Cook Mode */

  /* Semantic: Near Match / Missing 1-2 Ingredients (Kunyit) */
  --turmeric-50:  #FEF4E0;
  --turmeric-700: #7A4400;

  /* Semantic: Error & Timer Alert (Cabai Merah) */
  --chili-50:  #FEECEB;
  --chili-700: #A31E15;

  /* Dark Kitchen Mode Surfaces (Opsional di Cook Mode untuk dapur redup) */
  --iron-950: #161412;
  --iron-900: #24211D;
  --iron-500: #7D756C;
  --cream-50: #F7F3EC;
  --cream-300: #C8BFB3;
}
```

### 2.2 Layer 2: Semantic Tokens

```css
:root {
  --bg-canvas:          var(--stone-50);
  --bg-surface:         var(--stone-0);
  --bg-surface-subtle:  var(--stone-100);

  --text-primary:       var(--stone-950);
  --text-secondary:     var(--stone-700);
  --text-muted:         var(--stone-600);
  --text-on-accent:     #FFFFFF;

  --border-hairline:    var(--stone-200);
  --border-control:     var(--stone-500);

  --accent-primary:     var(--terracotta-600);
  --accent-hover:       var(--terracotta-700);
  --accent-tint:        var(--terracotta-50);
  --accent-tint-text:   var(--terracotta-700);

  --status-match-bg:    var(--herb-50);
  --status-match-solid: var(--herb-600);
  --status-match-text:  var(--herb-700);

  --status-partial-bg:   var(--turmeric-50);
  --status-partial-text: var(--turmeric-700);

  --status-error-bg:    var(--chili-50);
  --status-error-text:  var(--chili-700);

  --focus-ring:         var(--stone-950);
}

[data-cook-theme="dark"] {
  --bg-canvas:          var(--iron-950);
  --bg-surface:         var(--iron-900);
  --bg-surface-subtle:  #2E2A25;

  --text-primary:       var(--cream-50);
  --text-secondary:     var(--cream-300);
  --text-muted:         var(--cream-300);
  --text-on-accent:     var(--iron-950);

  --border-hairline:    #38332D;
  --border-control:     var(--iron-500);

  --accent-primary:     var(--terracotta-400);
  --accent-hover:       #F58E6E;
  --status-match-solid: var(--herb-400);
  --focus-ring:         var(--cream-50);
}
```

### 2.3 Matriks Verifikasi Kontras WCAG 2.1 (Terhitung)

Seluruh pasangan warna di bawah telah dihitung dengan formula luminansi relatif WCAG 2.1:

| Pasangan (Foreground di atas Background) | Hex | Rasio | Status WCAG | Penggunaan |
|---|---|---:|---|---|
| Teks Utama di Kanvas Kertas | `#1C1917` / `#FAF7F2` | **16.37:1** | AAA Pass | Judul, instruksi, daftar bahan |
| Teks Utama di Kartu Putih | `#1C1917` / `#FFFFFF` | **17.49:1** | AAA Pass | Judul kartu resep, input teks |
| Teks Sekunder di Kanvas Kertas | `#4A433C` / `#FAF7F2` | **9.10:1** | AAA Pass | Subjudul, deskripsi singkat |
| Teks Muted di Kartu Putih | `#5E564E` / `#FFFFFF` | **7.20:1** | AAA Pass | Durasi, alat masak, porsi |
| Teks Muted di Permukaan Oat | `#5E564E` / `#F2ECE2` | **6.13:1** | AA Pass | Label chip tidak aktif |
| Teks Putih di Tombol Terakota | `#FFFFFF` / `#B84323` | **5.43:1** | AA Pass | CTA primer & tombol timer |
| Teks Putih di Terakota Hover | `#FFFFFF` / `#943318` | **7.65:1** | AAA Pass | State hover/pressed CTA |
| Teks Terakota di Tint Terakota | `#943318` / `#FCEEE9` | **6.75:1** | AA Pass | Filter aktif & tag terpilih |
| Teks Putih di Badge Cocok 100% | `#FFFFFF` / `#1B6B44` | **6.50:1** | AA Pass | Badge "Cocok 100%" di kartu |
| Teks Herba di Tint Herba | `#155736` / `#E7F4EC` | **7.58:1** | AAA Pass | Bahan tersedia di pantry |
| Teks Kunyit di Tint Kunyit | `#7A4400` / `#FEF4E0` | **7.24:1** | AAA Pass | Info "Kurang 1–2 bahan" |
| Teks Cabai di Tint Error | `#A31E15` / `#FEECEB` | **6.69:1** | AA Pass | Pesan error & alarm timer |
| Border Kontrol di Kanvas | `#7D7469` / `#FAF7F2` | **4.30:1** | UI >= 3:1 Pass | Outline input, checkbox, tombol sekunder |
| Dark Cook Mode: Cream di Cast-Iron | `#F7F3EC` / `#161412` | **16.61:1** | AAA Pass | Instruksi Cook Mode gelap |
| Dark Cook Mode: Cast-Iron di Terakota | `#161412` / `#F07651` | **6.49:1** | AA Pass | Tombol "Lanjut" / Timer di Cook Mode gelap |
| Dark Cook Mode: Cast-Iron di Herba | `#161412` / `#52C98A` | **8.82:1** | AAA Pass | Timer selesai / status siap di Cook Mode gelap |

> **Aturan Teks di Atas Foto Makanan:** Foto masakan Indonesia (nasi, tahu, santan, kuah bening) sering memiliki area sangat terang. Teks **dilarang** diletakkan langsung di atas foto tanpa latar solid. Badge kecocokan di atas foto wajib memakai latar solid berkontras tinggi (`#1B6B44` atau `#1C1917` dengan teks `#FAF7F2` = 16.37:1).

---

## 3. Tipografi Editorial & Skala Responsif

### Pemilihan Font (Beralasan, Bukan Default AI)
- **Display & Judul Resep (`--font-display`):** **`Fraunces`** (Variable Soft Serif dengan `opsz`, Google Fonts; fallback `Georgia, serif`).
  - *Alasan:* Memberi karakter editorial majalah kuliner yang hangat dan menggugah selera tanpa terlihat kaku, dengan *optical sizing* yang menjaga keterbacaan pada layar kecil 360px.
- **UI, Bahan, & Instruksi (`--font-sans`):** **`Plus Jakarta Sans`** (Google Fonts; fallback `system-ui, -apple-system, sans-serif`).
  - *Alasan:* Dirancang dengan *x-height* lega dan *open counters* yang sangat tajam untuk teks bahasa Indonesia di layar ponsel, serta tetap jelas dibaca sambil berdiri di depan kompor.
- **Angka Takaran & Timer:** Gunakan `font-variant-numeric: tabular-nums lining-nums` pada seluruh jumlah bahan (`1½ sdm`, `250 g`), persentase kecocokan (`80%`), dan hitung mundur timer (`03:00`) agar angka tidak bergeser (*jitter*) saat porsi diskalakan atau timer berdetak.

### Skala Tipe (Fluid & Mobile-First)

| Peran | Font | Ukuran (Mobile -> Desktop) | Berat | Line-Height | Penggunaan |
|---|---|---|---:|---:|---|
| `display-hero` | Fraunces | `clamp(1.75rem, 4.5vw, 2.5rem)` (28–40px) | 600 | 1.15 | Headline pencarian utama (1 `h1` per halaman) |
| `title-recipe` | Fraunces | `clamp(1.5rem, 3.5vw, 2.125rem)` (24–34px) | 600 | 1.2 | Judul halaman detail resep |
| `title-card` | Fraunces | `1.25rem` (20px) | 600 | 1.25 | Judul kartu resep (maks 2 baris) |
| `title-section` | Plus Jakarta Sans | `1.125rem` (18px) | 700 | 1.3 | Judul bagian ("Bahan", "Langkah Memasak") |
| `cook-step` | Plus Jakarta Sans | `clamp(1.25rem, 3.2vw, 1.625rem)` (20–26px) | 500 | 1.55 | Teks instruksi utama di Cook Mode |
| `cook-timer` | Plus Jakarta Sans (`tnum`) | `clamp(2rem, 6vw, 3rem)` (32–48px) | 700 | 1.0 | Angka countdown timer aktif di Cook Mode |
| `body` | Plus Jakarta Sans | `1rem` (16px) | 400 | 1.6 | Daftar bahan, langkah detail, deskripsi |
| `label` | Plus Jakarta Sans | `0.875rem` (14px) | 600 | 1.35 | Label filter, badge kecocokan, tombol |
| `caption` | Plus Jakarta Sans | `0.8125rem` (13px) | 500 | 1.4 | Metadata durasi/alat/budget (batas bawah keterbacaan dapur) |

> Tidak ada teks fungsional di bawah `13px`. Teks panjang (instruksi/deskripsi) dibatasi maksimum `60–65ch` pada desktop agar nyaman dipindai.

---

## 4. Spasi, Radius, Elevasi, & Breakpoint Responsif

### Skala Spasi (`4px` base)
`4px` (`1`) · `8px` (`2`) · `12px` (`3`) · `16px` (`4`) · `20px` (`5`) · `24px` (`6`) · `32px` (`8`) · `48px` (`12`) · `64px` (`16`)

### Hierarki Border Radius (Tidak Seragam Pill Semua)
- **Kartu Resep & Panel Konten:** `12px` (rapi seperti kartu resep editorial).
- **Input Pencarian, Tombol Utama, & Kotak Timer:** `10px` (jelas terbaca sebagai kontrol aksi, bukan tag).
- **Checkbox Bahan:** `6px` (terbedakan secara bentuk dari radio/chip).
- **Chip Bahan Pantry & Filter Pill:** `9999px` (khusus elemen *token/tag* yang bisa ditambah atau dilepas).

### Elevasi (Datar Secara Default)
- Sebagian besar elemen duduk datar dengan border `1px solid var(--border-hairline)`.
- Bayangan halus (`0 2px 8px rgba(28, 25, 23, 0.08)`) hanya dipakai pada: (1) dropdown autocomplete bahan, (2) *floating timer pill* di Cook Mode, dan (3) bottom sheet filter/bahan di mobile.

### Tiga State Layout Responsif (Tanpa "Middle-Band" Rusak)
1. **Mobile (`< 640px`, Primer):**
   - 1 kolom penuh dengan padding sisi `16px`.
   - Pantry composer + search bar menempel rapi di atas; filter utama berupa bar horizontal *scrollable* + tombol `"Filter (N)"` yang membuka *bottom sheet* penuh (bebas tabrakan jari).
   - Padding bawah ekstra + `env(safe-area-inset-bottom)` pada halaman detail dan Cook Mode agar konten tidak pernah tertutup bar bawah.
2. **Tablet (`640px – 1023px`):**
   - Grid kartu resep **2 kolom** (`gap: 20px`), padding sisi `24px`.
   - Kartu teratas (jika 100% cocok) dapat melebar 2 kolom (*editorial split* foto kiri, ringkasan kanan).
3. **Desktop (`>= 1024px`, max-width `1120px`):**
   - Pencarian & filter terpadu di bagian atas (tanpa sidebar kaku yang memakan lebar); grid hasil **3 kolom** (`gap: 24px`).
   - Halaman detail resep berubah menjadi **2 kolom asimetris**: kolom kiri `380px` *sticky* untuk Portion Scaler + Checklist Bahan, kolom kanan untuk Langkah Memasak & tombol masuk Cook Mode.

---

## 5. Spesifikasi Komponen Kunci

### 5.1 Pantry-First Search & Intent Composer
Komponen titik masuk utama yang menggabungkan input bahan (chip) dan kueri bahasa sehari-hari dalam satu kotak komposer yang tidak membingungkan.

```text
+--------------------------------------------------+
| [Cari resep atau ketik bahan yang ada...]   (Q)  |
|--------------------------------------------------|
| Bahan di dapurmu:                                |
| [ Telur  x ]  [ Tahu  x ]  [ Kecap  x ]  [+ Tambah]
+--------------------------------------------------+
  Cepat pilih:  + Bawang merah   + Cabai   + Ayam
```

- **Perilaku:** Mengetik `"telor"` memunculkan saran autocomplete yang menormalisasi sinonim (`Telur ayam · cocok dengan "telor"`). Menekan Enter atau mengetuk saran menambahkan chip bahan; mengetik kalimat natural (`"berkuah hangat < 15 menit tanpa santan"`) memicu pencarian langsung dan menampilkan chip filter hasil interpretasi yang bisa dilepas dengan 1 ketukan.
- **Debouncing:** `180ms` agar pencarian terasa instan (`< 200ms`).
- **Aksesibilitas:** `<label>` terlihat jelas, autocomplete mengikuti pola WAI-ARIA Combobox (`role="combobox"`, `aria-expanded`, `aria-activedescendant`), tombol hapus `x` pada tiap chip punya area sentuh minimum `44x44px` atau padding internal penuh dengan `aria-label="Hapus bahan Telur"`.

### 5.2 Smart Filter Bar & Mobile Filter Sheet
- **Filter Cepat (1 ketukan di atas hasil):** Durasi (`< 15 mnt`, `< 30 mnt`), Alat (`1 Panci`, `Rice Cooker`, `Air Fryer`, `Tanpa Kompor`), Diet (`Halal`, `Vegetarian`, `Bebas Susu`, `Rendah Karbo`), Budget (`Ekonomis`, `Standar`, `Spesial`).
- **Di Mobile:** Baris atas menampilkan 3–4 filter tersering + tombol `"Semua Filter"` (`44px` tinggi) yang membuka Bottom Sheet (tutup via `Escape`, tap backdrop, atau tombol "Tampilkan X Resep").
- **State Aktif:** Tidak hanya berubah warna, tetapi juga menampilkan ikon centang dan ketebalan border `1.5px` + latar `--accent-tint` / `--accent-tint-text`.

### 5.3 Komponen Kartu Resep (`RecipeCard`)

```text
+--------------------------------------------------+
| +----------------------------------------------+ |
| | [v Cocok 4/5 bahan]                          | |  <- Foto 4:3, badge solid kontras tinggi
| |              (Foto Hidangan)                 | |     (width/height eksplisit, 0 CLS)
| +----------------------------------------------+ |
|                                                  |
| Tumis Tahu Telur Kecap Pedas Manis               |  <- Fraunces 20px, max 2 baris
|                                                  |
| [========--] 80% · Kurang: daun bawang           |  <- Baris status pantry (hanya saat ada bahan)
|                                                  |
| 15 mnt  ·  1 Panci  ·  Ekonomis                  |  <- Metadata ringkas 13px (#5E564E)
| [Halal]  [Tinggi Protein]                        |  <- Maks 2 tag relevan
+--------------------------------------------------+
```

| Properti | Default | Hover (Pointer) | Active (Tap) | Focus-Visible |
|---|---|---|---|---|
| Latar | `--bg-surface` (`#FFFFFF`) | `--bg-surface` | `--bg-surface-subtle` | `--bg-surface` |
| Border | `1px solid #DDD5C9` | `1px solid #7D7469` | `1px solid #1C1917` | `2px solid #1C1917` |
| Judul | `#1C1917` | `#943318` (terakota gelap) | `#943318` | `#1C1917` |
| Elevasi | Tidak ada | `0 4px 12px rgba(28,25,23,0.08)` | Tidak ada | Outline offset `2px` |
| Kursor | `pointer` (seluruh kartu via stretched `<a href>`) | `pointer` | `pointer` | `pointer` |

**Aturan Penting Kartu Resep:**
1. Seluruh kartu dinavigasikan lewat elemen semantik `<a href="/resep/[slug]">` (bukan `<div onClick>`).
2. Jika **tidak ada bahan pantry** yang dimasukkan, baris status pantry & badge kecocokan disembunyikan agar kartu lebih bersih dan fokus pada foto, judul, durasi, alat, dan budget.
3. Jika **hasil 100% cocok** ada di urutan pertama, kartu #1 memakai badge solid Herba (`#1B6B44`) `"Siap Masak · 100% cocok"`.
4. **Loading Skeleton:** Bentuk dan tinggi foto (`4:3`) + 3 baris teks identik dengan kartu asli untuk mencegah *layout shift* (CLS = 0).

### 5.4 Dynamic Portion Scaler & Checklist Bahan
```text
Porsi Memasak                   [  -  ]   2 porsi   [  +  ]
(Resep asli: 2 porsi)                       [Reset]

[x]  4 butir    Telur ayam (kocok lepas)         [Ada]
[x]  1 buah     Tahu putih, potong dadu 2 cm     [Ada]
[ ]  2 sdm      Kecap manis                      [Kurang]
[ ]  secukupnya Garam & lada putih               [Bumbu dasar]
```
- Tombol `-` dan `+` berukuran **48x48px** dengan jarak `12px`, `disabled` pada batas `1` dan `10` (dengan `cursor: not-allowed` dan kontras jelas).
- Setiap baris bahan adalah `<label>` penuh selebar layar dengan tinggi minimum **48px** agar mudah dicentang pakai buku jari/jempol basah.
- Bahan yang sudah dicentang mendapat coretan lembut + ikon centang terisi + perubahan opasitas terukur (tetap >= 4.5:1 agar tetap bisa dibaca ulang).

### 5.5 Cook Mode (Mode Masak Layar Penuh + Timer per Langkah)
```text
+--------------------------------------------------+
| [X Keluar]     Langkah 2 dari 5    [Bahan] [Gelap]|
| [===========-------------------]                  |
| [ (o) Timer Langkah 1: 06:42  (Jeda) ]            | <- Floating pill jika ada timer lain aktif
+--------------------------------------------------+
|                                                  |
|  LANGKAH 2                                       |
|                                                  |
|  Tumis bawang merah dan bawang putih dengan      | <- 22-26px, kontras >= 16:1
|  api sedang hingga harum dan keemasan.           |
|                                                  |
|  +--------------------------------------------+  |
|  |  (o)  03:00   [   Mulai Timer 3 Menit   ]  |  | <- Tap target 56px, tabular-nums
|  +--------------------------------------------+  |
|                                                  |
|  Tips: Jangan gunakan api besar agar bawang      |
|  tidak cepat pahit.                              |
|                                                  |
+--------------------------------------------------+
| [ <- Sebelumnya ]           [ Langkah Berikut -> ]| <- Sticky bottom bar 56px + safe-area
+--------------------------------------------------+
```
- **Screen Wake Lock:** Aktif otomatis selama Cook Mode terbuka, dengan indikator teks kecil `"Layar tetap menyala"` (atau info jujur jika browser tidak mendukung).
- **Timer Selesai:** Banner kontras tinggi di atas + suara lembut (Web Audio API) + getar (jika tersedia) + tombol besar `"Selesai / Matikan"` (`56px`).

---

## 6. UI States Wajib (Empty, Loading, Error)

| State | Kondisi | Perilaku & Copy Bahasa Indonesia |
|---|---|---|
| **Loading** | Pencarian atau buka detail resep | Skeleton berbentuk identik (`aria-busy="true"`, teks screen-reader `"Mencari resep yang cocok..."`). |
| **Helpful Empty State (Pantry 0 Cocok 100%)** | Kombinasi bahan/filter tidak punya hasil 100% | Tampilkan penjelasan singkat penyebabnya + **rekomendasi "Hampir Cocok (Kurang 1–2 bahan)"** beserta saran substitusi cepat + tombol 1-ketukan `"Hapus 1 filter"` atau `"Reset filter"`. |
| **True Empty State** | Tidak ada hasil sama sekali | Pesan jujur (*"Belum ada resep yang cocok dengan kombinasi filter ini"*), tampilkan chip filter aktif untuk dilepas satu per satu, plus tombol `"Lihat semua resep cepat < 15 menit"`. |
| **Error State** | Gagal memuat data / jaringan terputus | Panel berkontras tinggi (`#FEECEB` / `#A31E15`), jelaskan apa yang gagal dalam 1 kalimat, sediakan tombol `"Coba Muat Ulang"` (`48px`). |

---

## 7. Daftar Anti-Pattern yang Harus Dihindari

| Kategori | Anti-Pattern (DILARANG) | Solusi dalam Sistem Desain Ini |
|---|---|---|
| **UX Kuliner** | Cerita panjang/SEO bloat sebelum bahan dan cara masak | Resep langsung menampilkan ringkasan, scaler porsi, bahan, dan tombol "Mulai Mode Masak". |
| **UX Dapur** | Pop-up newsletter, iklan melayang, atau video auto-play | Nol pop-up; layar bersih agar pengguna tidak perlu menutup jendela dengan tangan basah. |
| **Sentuhan Mobile** | Tombol kecil (`< 44px`), chip berdempetan tanpa jarak, atau interaksi *hover-only* | Minimum `44x44px` (`48–56px` di dapur), gap >= `8px`, seluruh fitur berjalan lewat tap & keyboard. |
| **Warna & Kontras** | Teks putih langsung di atas foto makanan terang; abu-abu muda di atas putih | Badge solid berkontras tinggi (`>= 6.5:1`) di atas foto; seluruh teks lolos WCAG AA/AAA. |
| **Estetika AI Slop** | Gradient biru-ungu, glow di semua elemen, glassmorphism berlapis, latar grid/dot, badge "AI Powered" | Palet hangat kertas linen + terakota + herba; datar dengan garis tipis editorial; nol buzzword AI. |
| **Tipografi & Copy** | Font default tanpa alasan, huruf kapital renggang berlebihan, tanda em dash (`—`), emoji dekoratif di tombol/heading, angka/testimoni palsu | `Fraunces` + `Plus Jakarta Sans` (`tabular-nums`), bahasa Indonesia natural, ikon fungsional saja, hanya data nyata. |
| **Performa & Layout** | Gambar tanpa dimensi (CLS lompat saat scroll), hero image `loading="lazy"`, horizontal overflow di layar 320–390px | Rasio `4:3` terkunci dengan `width`/`height`, gambar utama `fetchpriority="high"`, teruji dari 320px hingga 1440px. |
| **Status & Aksesibilitas** | Indikator status hanya warna (tanpa teks/ikon), menghapus `outline` fokus, `<div onClick>` menggantikan `<button>`/`<a>` | Warna selalu berpasangan dengan teks & ikon, `:focus-visible` kontras tinggi, elemen HTML semantik native. |
| **Navigasi & Scope** | Link navbar ke fitur Fase 2 yang belum jadi (Shopping List, Personal Cookbook) tanpa destinasi nyata | Navbar MVP Fase 1 hanya memuat rute yang benar-benar berfungsi (`Cari Resep` / Beranda). |
