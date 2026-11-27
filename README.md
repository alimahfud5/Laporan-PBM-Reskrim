# Posko PBM Reskrim Polsek Semarang Selatan

Formulir laporan rekapitulasi kegiatan harian Unit Reskrim Polsek Semarang Selatan (Patroli Pagar & QW3.1) siap kirim ke WhatsApp, dilengkapi pilihan jam digital 24 jam dan pemilihan lokasi melalui Google Maps.

## Cara Deploy ke GitHub Pages

1. **Simpan / Push ke GitHub**
   - Dari Google AI Studio, klik ikon **GitHub / Save to GitHub** (atau unduh ZIP lalu upload ke repository GitHub baru dengan branch `main`).

2. **Tambahkan API Key Google Maps di GitHub Secrets**
   - Buka repository GitHub Anda -> **Settings** -> **Secrets and variables** -> **Actions**.
   - Klik **New repository secret**.
   - Isi Name: `VITE_GOOGLE_MAPS_API_KEY`
   - Isi Secret: masukkan API Key Google Maps Anda, lalu simpan.

3. **Aktifkan GitHub Pages**
   - Buka **Settings** -> **Pages** di repository GitHub Anda.
   - Pada bagian **Build and deployment -> Source**, pilih **GitHub Actions**.

4. **Jalankan Deploy**
   - Workflow `.github/workflows/deploy.yml` akan otomatis berjalan setiap kali ada push ke branch `main`/`master`, atau bisa dijalankan manual melalui tab **Actions** -> **Deploy ke GitHub Pages** -> **Run workflow**.
   - Setelah selesai, link publik `https://<username-github>.github.io/<nama-repo>/` siap dibagikan ke anggota melalui WhatsApp.
