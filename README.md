# ArsipTU: Sistem Arsip Tata Usaha Sekolah

Aplikasi web untuk mengelola arsip digital bagian Tata Usaha sekolah: surat masuk, surat keluar, SK kepegawaian, keuangan BOS, dan lembar disposisi. Dibuat sebagai tugas mata kuliah **[isi nama mata kuliah]** dengan bantuan AI (Google AI Studio).

- **Pengembang:** [isi nama] ([isi NIM])
- **Dosen pengampu:** [isi nama dosen]
- **Demo online:** https://untitled-7616.ai.studio

> Nama sekolah (SMK Negeri 8 Padjajaran), nama pejabat, nomor surat, dan seluruh isi arsip contoh adalah **data fiktif** untuk keperluan tugas.

## Akun untuk mencoba

Aplikasi memakai login dan **persetujuan administrator**, jadi gunakan akun demo di bawah ini.

| Peran | Email | Kata sandi |
|---|---|---|
| [isi peran, misalnya Admin] | [isi email demo] | [isi kata sandi demo] |
| [isi peran, misalnya Operator] | [isi email demo] | [isi kata sandi demo] |

## Fitur

| Menu | Keterangan |
|---|---|
| Login | Masuk dengan email dan kata sandi atau akun Google, verifikasi email, dan pengajuan akses yang disetujui administrator |
| Beranda | Ringkasan arsip dan notifikasi unit |
| Buku Agenda & Arsip | Daftar arsip dengan pencarian, formulir dokumen, pratinjau, detail, lampiran, dan pemindaian dokumen lewat kamera |
| Antrean Disposisi | Lembar disposisi digital beserta cetak lembar disposisi |
| Klasifikasi & Retensi | Kode klasifikasi arsip dan ketentuan retensi (permanen, musnah, dinilai kembali) |
| Pengguna & Akses | Pengelolaan pengguna dan peran (admin, operator, viewer), permintaan akses, dan catatan akses |
| Profil & Cadangan | Pengaturan data sekolah dan cadangan |
| Dokumen resmi | Pembuatan dokumen resmi dan ekspor PDF, serta halaman contoh berkas dan indeks arsip |

## Teknologi

React, TypeScript, Vite, Tailwind CSS, Firebase (Authentication dan Firestore). Dibuat dengan bantuan Google AI Studio.

## Menjalankan di komputer sendiri

1. Pasang Node.js.
2. Jalankan `npm install`.
3. Jalankan `npm run dev`, lalu buka alamat yang tampil (port 3000).

## Struktur singkat

- `index.html`: pintu masuk aplikasi
- `src/`: kode aplikasi (komponen, data contoh, utilitas)
- `public/`: halaman contoh berkas, indeks arsip, dan aset
- `firestore.rules`: aturan keamanan database
- `security_spec.md`: catatan keamanan

## Batasan versi ini

- Aplikasi memakai layanan Firebase milik pengembang, jadi hanya berjalan penuh bila layanan itu aktif.
- Data contoh bersifat fiktif dan hanya untuk demonstrasi.
