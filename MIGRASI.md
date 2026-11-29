# Analisis fondasi dan rencana migrasi

Fondasi: **Juragan Kos** (simulasi bisnis kos, HTML5/Canvas), dianggap sebagai "Kosan Simulator".
CEO Simulator dibuat sebagai proyek terpisah. Kode Juragan Kos tidak diubah dan tidak dihapus.

## Dipakai ulang atau diadaptasi
| Juragan Kos | CEO Simulator | Perubahan |
|---|---|---|
| core/util.js | core/util.js | format Rupiah, util acak, event bus |
| core/save.js | core/save.js | validasi baru, kunci penyimpanan terpisah |
| render/iso.js | render/iso.js | primitif gambar yang sama, disesuaikan |
| render/renderer.js | render/renderer.js | kamera terpisah untuk kota dan kantor |
| ui/core.js, ui/hud.js | ui/core.js, ui/hud.js | kerangka panel sama, tema dan komponen baru |
| index.html, loop main.js | index.html, main.js | alur layar awal dan krisis keuangan |

## Diganti
| Sistem lama | Pengganti |
|---|---|
| Kamar & gedung kos (kos.js) | Kantor & fasilitas industri (office.js) |
| Penghuni (tenants.js) | Pelanggan sebagai permintaan harian (company.js); klien penuh di tahap 2 |
| Pegawai (staff.js) | Karyawan, rekrutmen, keahlian (people.js) |
| Usaha tambahan (business.js) | Pilihan 6 industri (data.js) |
| Ekonomi (economy.js) | Laporan akrual, arus kas, valuasi (finance.js) |
| Kota (world.js, city.js) | Kota bisnis (cityview.js) dan interior (interior.js) |
| NPC (actors.js) | Karakter kartun bergaya 3D (chara.js) |
| Misi & level (progress.js) | Level dan pencapaian (company.js); misi/season di tahap 3 |

## Fitur lama yang dipertahankan
Waktu dengan jeda/1×/3×/8×, simpan otomatis + slot + ekspor/impor, pinjaman, kejadian acak,
peta geser/zoom/ketuk, tampilan HP dan desktop.

## Urutan migrasi
1. Tahap 1 (selesai): tema UI, kota, perusahaan awal, kantor, karyawan, keuangan, save/load.
2. Tahap 2: klien, produk, divisi, mekanik industri, pesaing.
3. Tahap 3: backend + gateway sandbox, lalu top up, toko, membership, season pass.
4. Tahap 4: holding, investor, IPO, global, prestige, endgame.

Save Juragan Kos tidak dikonversi karena model datanya berbeda.
