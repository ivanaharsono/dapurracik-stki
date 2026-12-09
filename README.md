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
- `/resep/[slug]` untuk bahan, penskalaan porsi, langkah, dan Cook Mode
