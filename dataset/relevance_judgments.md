# Relevance Judgment Evaluasi IR

Dokumentasi ini menjelaskan cara membaca relevance judgment yang dipakai oleh evaluasi 12 query DapurRacik. Daftar relevance tidak klaim mencakup penilaian manual seluruh 136 dokumen kecuali bukti di masa depan tersedia.

## Kriteria penilaian

Dokumen dianggap relevan jika judul, bahan utama, atau karakteristik masakan sesuai tujuan query dan tidak bertentangan dengan kondisi penting query. Penilaian didasarkan pada artefak korpus resep; tidak ada klaim bahwa setiap pasangan query-dokumen telah dinilai satu per satu.

## 12 query

| Query | Tujuan | DOC-ID relevan |
|---|---|---|
| Q01 — sup tahu telur jahe bening | Sup bening hangat dengan tahu, telur, atau jahe | DOC-002, DOC-033, DOC-039, DOC-046, DOC-048, DOC-114, DOC-122, DOC-129 |
| Q02 — telor brambang cabe kecap | Olahan telur dengan ejaan/sinonim lokal dan kecap | DOC-001, DOC-004, DOC-008, DOC-009, DOC-032, DOC-060, DOC-070 |
| Q03 — nasi rice cooker gurih | Nasi atau bubur praktis dengan rice cooker | DOC-021, DOC-022, DOC-023, DOC-030, DOC-072, DOC-073, DOC-074, DOC-075, DOC-076, DOC-083 |
| Q04 — panggang renyah air fryer | Hidangan renyah berbahan pemanggangan air fryer | DOC-017, DOC-018, DOC-019, DOC-020, DOC-085, DOC-086, DOC-089, DOC-090, DOC-131 |
| Q05 — salad segar timun tanpa kompor | Menu segar tanpa kompor berbahan mentimun | DOC-015, DOC-016, DOC-096, DOC-097, DOC-100, DOC-101, DOC-105, DOC-132 |
| Q06 — kuah santan tradisional gurih | Masakan tradisional berkuah santan | DOC-027, DOC-028, DOC-037, DOC-044, DOC-072, DOC-073, DOC-112, DOC-115, DOC-133 |
| Q07 — tempe tahu kecap manis | Lauk tempe atau tahu berbumbu kecap manis | DOC-001, DOC-007, DOC-055, DOC-108, DOC-127 |
| Q08 — jamur tiram tumis sup | Olahan jamur tiram tumis atau berkuah | DOC-012, DOC-046, DOC-047, DOC-075, DOC-083, DOC-090, DOC-120, DOC-125, DOC-134 |
| Q09 — mi kwetiau bihun kuah goreng | Aneka mi, kwetiau, atau bihun | DOC-008, DOC-024, DOC-031, DOC-041, DOC-047, DOC-049, DOC-077, DOC-078, DOC-079, DOC-080, DOC-084 |
| Q10 — ikan tongkol kembung kemangi | Aneka masakan ikan Nusantara | DOC-040, DOC-051, DOC-064, DOC-074, DOC-081, DOC-086, DOC-087, DOC-107, DOC-129 |
| Q11 — udang cumi saus tiram | Seafood udang/cumi tanpa santan | DOC-025, DOC-030, DOC-047, DOC-052, DOC-054, DOC-065, DOC-077, DOC-118, DOC-121, DOC-134, DOC-135 |
| Q12 — pisang alpukat madu oatmeal tanpa kompor | Sarapan/camilan buah atau oatmeal tanpa kompor | DOC-013, DOC-014, DOC-098, DOC-099, DOC-102, DOC-132 |

## Proses dan batasan

Daftar relevan dipertahankan pada `src/ir/evaluation.ts` agar evaluasi deterministik. Judgments dibuat sebagai aset benchmark proyek; pihak penilai, tanggal penilaian, dan bukti penilaian manual tidak dapat dikonfirmasi dari artefak repository saat ini, sehingga tidak diklaim sebagai penilaian seluruh korpus. Seluruh dokumen dan query harus dipertimbangkan kembali sebelum menggunakannya sebagai hasil ilmiah formal.
