# Buildora — 3D Buildings for Mapbox

Website portofolio dan viewer lokasi gedung 3D yang siap digunakan langsung dari VS Code.

## Menjalankan proyek

Cara termudah adalah memakai ekstensi **Live Server** di VS Code:

1. Buka folder ini di VS Code.
2. Klik kanan `index.html`.
3. Pilih **Open with Live Server**.
4. Klik **Open live map** dan masukkan public access token Mapbox (`pk...`).

Alternatif tanpa ekstensi, jalankan `python -m http.server 5500`, lalu buka `http://localhost:5500`.

## Mengganti data proyek

Edit array `projects` di `js/app.js`. Setiap proyek berisi nama, kota, kategori, tahun, warna, dan koordinat `[longitude, latitude]`.

## Struktur aset

- `css/style.css` — seluruh styling dan layout responsif.
- `js/app.js` — data proyek, filter, dialog detail, dan integrasi Mapbox.
- `models/` — tempatkan model asli seperti `building-01.glb`.
- `images/` — tempatkan thumbnail asli seperti `building-01.jpg`.

Folder model dan gambar sengaja belum berisi aset contoh palsu. Salin file `.glb` dan `.jpg` asli Anda ke folder tersebut sebelum menghubungkannya ke data proyek.

Token Mapbox hanya disimpan di `localStorage` browser dan tidak ditulis ke source code. Untuk produksi, tambahkan backend/CMS, autentikasi, penyimpanan model `.glb/.gltf`, serta pipeline optimasi aset.

## Publikasi dengan GitHub Pages

1. Isi public token Mapbox pada `js/config.js` agar pengunjung tidak perlu memasukkan token sendiri.
2. Buat repository GitHub, misalnya `3d-building-portfolio`.
3. Upload seluruh isi folder ini ke root repository.
4. Di GitHub buka **Settings → Pages**.
5. Pada **Build and deployment**, pilih **Deploy from a branch**.
6. Pilih branch `main`, folder `/ (root)`, lalu simpan.

URL publik akan berbentuk `https://USERNAME.github.io/3d-building-portfolio/`.

Sebelum publikasi, batasi public token Mapbox ke URL tersebut melalui bagian **URL restrictions** di dashboard Mapbox.
