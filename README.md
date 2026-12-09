# DapurRacik

DapurRacik adalah website resep Nusantara mobile-first untuk mencari ide masakan dan menemukan resep berdasarkan bahan yang tersedia.

## Fitur

- Pencarian resep berdasarkan judul, bahan, dan kata kunci
- Filter durasi, alat masak, diet, budget, bumbu dasar, dan bahan yang dihindari
- Saran bahan pantry dengan autocomplete
- Detail resep dengan Portion Scaler, checklist bahan tersimpan di browser, dan Cook Mode dengan beberapa timer

## Menjalankan lokal

```bash
npm ci
Copy-Item .env.example .env
docker compose up -d
npm run db:push
npm run db:seed
npm run dev
```

`.env.example` berisi URL PostgreSQL pengembangan yang sesuai dengan konfigurasi `docker-compose.yml`. Mesin pencari dapat memakai korpus seed sebagai fallback jika PostgreSQL belum tersedia.

## Validasi

```bash
npm run typecheck
npm test
npm run build
```

Test repository PostgreSQL memerlukan service dari Docker Compose beserta skema dan seed yang sudah diterapkan.

## Rute utama

- `/` untuk pencarian resep
- `/evaluasi` untuk ringkasan evaluasi IR
- `/resep/[slug]` untuk bahan, penskalaan porsi, langkah, dan Cook Mode

## Proses data dan IR

- Corpus seed 136 resep digunakan sebagai fallback; evaluasi memilih korpus PostgreSQL published bila tersedia dan konsisten, kemudian kembali ke seed bila database kosong atau tidak dapat dijangkau.
- Jalankan `npm run ir:eval` untuk menghitung ulang 12 query dan menyimpan `dataset/evaluation_results.json`.
- Statistik dan metrik pada halaman `/evaluasi` berasal dari `GET /api/ir/evaluate`, bukan nilai yang ditulis manual.
- Dokumentasi provenance tersedia di `dataset/recipe_sources.csv`. Entri yang belum dapat ditelusuri ditandai belum terverifikasi.
- Catatan dan batasan relevance judgment tersedia di `dataset/relevance_judgments.md`.
- Boolean retrieval mendukung AND, OR, NOT, tanda kurung, dan implicit AND. Frasa berindikasi kutip diperlakukan sebagai konjungsi token, bukan pencocokan posisi kata persis.
- Indeks IR dan laporan evaluasi disimpan sebagai cache proses. Panggil `resetIrServiceCache()` setelah korpus eksternal berubah atau lakukan restart proses.
