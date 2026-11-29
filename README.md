# CEO Simulator: Business Empire (Tahap 1, prototipe)

## Menjalankan
- Termudah: buka `ceo-simulator.html` (satu file) di Chrome, Edge, Firefox, atau Safari.
- Versi modular: buka `index.html`; folder `js/` dan `style.css` harus ikut.
- Tidak perlu server atau instalasi. Tanpa internet game tetap jalan (font berganti ke bawaan).
- Menggabungkan ulang setelah mengubah kode: `python3 build.py`.

Progres tersimpan otomatis di browser. Sebelum pindah perangkat atau menghapus data browser,
buka Perusahaan → Simpan & pengaturan → unduh file save.

## Yang sudah berfungsi
- Layar awal: 6 industri (modal, kesulitan, risiko, potensi laba berbeda), identitas perusahaan, editor karakter CEO.
- Peta kota isometrik: gedung Anda, kantor yang disewakan, pesaing, fasilitas industri, warga, kendaraan.
- Kantor: 6 tipe (coworking sampai business tower), sewa/beli/pindah, tambah lantai, tata ruang, furnitur,
  fasilitas, perbaikan, dan 5 fasilitas industri yang berubah tampilan saat di-upgrade.
- Karyawan: lowongan, wawancara, tawar gaji, 39 profesi, pohon keahlian, produktivitas dari banyak faktor,
  stamina/stres/burnout, promosi, bonus, training, pindah departemen, resign, PHK.
- Keuangan: laporan harian/mingguan/bulanan/tahunan, EBITDA, arus kas, neraca, valuasi, ROI, burn rate,
  pinjaman, restrukturisasi, bangkrut.
- Pencapaian, level, kejadian acak, toko kosmetik dengan pratinjau.
- Simpan otomatis, 3 slot, ekspor/impor.

## Belum ada (sesuai urutan tahap)
| Tahap | Isi |
|---|---|
| 2 | Klien & kontrak, produk & R&D, divisi dengan anggaran/target, mekanik khas tiap industri, pesaing lanjutan |
| 3 | Top up, paket gems, membership, season pass, daily login & event, sandbox pembayaran + backend |
| 4 | Holding, investor, IPO, merger/akuisisi, ekspansi global, prestige, endgame |

## Batasan prototipe
- Semua data, termasuk CEO Gems, disimpan di perangkat pemain dan bisa diubah oleh orang yang paham teknis.
  Untuk transaksi sungguhan gem dan pembayaran harus divalidasi server.
- Saat ini pekerjaan pelanggan dihitung sebagai jumlah permintaan vs kemampuan tim (klien per kontrak: tahap 2).
- Perbedaan industri tahap 1: modal, harga, biaya, risiko, profesi, dan fasilitas khusus.
- Pesaing hanya memengaruhi pangsa pasar dan tampil di kota.
- Peta memakai Canvas 2D isometrik, bukan Three.js.
- Diuji dengan Chromium otomatis (ukuran HP dan desktop), belum di HP fisik, Safari, atau Firefox.

## Struktur kode
| Folder | Isi |
|---|---|
| `js/core/` | util, data (angka keseimbangan ada di `data.js`), state, save/load |
| `js/systems/` | kantor, karyawan, keuangan, pasar & progres |
| `js/render/` | isometrik, karakter, kamera, interior, kota |
| `js/ui/` | HUD dan panel menu |
| `js/main.js` | titik masuk dan loop utama |

Urutan `<script>` di `index.html` penting.
