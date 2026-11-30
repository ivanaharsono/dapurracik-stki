# DapurRacik — Starter Repo + Bagian Orang 1

Paket ini berisi **pondasi proyek + seluruh hasil kerja Orang 1** (Database PostgreSQL 16 + `pg_trgm`, Korpus 136 Resep `DOC-001..DOC-136`, ilustrasi SVG 4:3, ekspor JSON/CSV, dan Pipeline *Text Preprocessing* 5 Tahap) tanpa kode Orang 2 & Orang 3, sehingga teman kelompok bisa langsung melanjutkan bagian masing-masing.

Panduan lengkap PRD, `DESIGN.md`, kontrak API, dan prompt siap copas untuk Orang 2 & Orang 3 ada di **`MASTER_BLUEPRINT_DAPURRACIK.pdf`**.

## 1. Cara Upload ke Repo GitHub Baru (Orang 1)

1. Buat repo kosong baru di GitHub (contoh nama: `dapurracik-stki`, jangan centang *Add a README*).
2. Extract file ZIP ini, buka terminal di dalam foldernya, lalu jalankan:

```bash
git init
git add .
git commit -m "feat(orang1): setup starter, postgres 136 recipes, pg_trgm & 5-stage preprocessing"
git branch -M main
git remote add origin https://github.com/<USERNAME_KAMU>/dapurracik-stki.git
git push -u origin main
```

3. Undang 2 temanmu di **Settings -> Collaborators**.

## 2. Cara Menjalankan Lokal & Verifikasi Orang 1

```bash
cp .env.example .env
npm install
docker compose up -d
npm run db:push
npm run db:seed
npm run typecheck
npm test
```

## 3. Lanjutan untuk Orang 2 & Orang 3

- **Orang 2:** `git clone` repo ini -> `git checkout -b feat/orang2-ir-api` -> upload `MASTER_BLUEPRINT_DAPURRACIK.pdf` ke AI -> copas **Prompt Orang 2** (halaman 9).
- **Orang 3:** `git clone` repo ini -> `git checkout -b feat/orang3-ui-cookmode` -> upload `MASTER_BLUEPRINT_DAPURRACIK.pdf` ke AI -> copas **Prompt Orang 3** (halaman 10).
