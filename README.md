# Distribusi BBM Fuel Truck (GitHub + Firebase)

Aplikasi web manajemen permintaan distribusi BBM multi-unit per asisten/mandor, database pilihan divisi & asisten/mandor, approval per divisi, serta pengaturan rute fuel truck secara realtime menggunakan **Firebase Firestore**.

## Struktur File
- `index.html` — Halaman utama aplikasi (Form Multi-Unit, Rute & Perintah Kerja, Master & Approval, Database Fuel Truck).
- `styles.css` — Tampilan antarmuka responsif (mendukung mode terang & gelap).
- `firebase-config.js` — Konfigurasi koneksi ke proyek Firebase Anda.
- `app.js` — Logika aplikasi, form dinamis multi-unit, penjadwalan otomatis, dan sinkronisasi Firestore.
- `firestore.rules` — Contoh aturan keamanan database Firestore.

## Cara Setup
1. **Siapkan Firebase Firestore**:
   - Buka [Firebase Console](https://console.firebase.google.com/), buat proyek baru, dan aktifkan **Cloud Firestore**.
   - Buka **Project Settings → Your Apps → Web App**, salin konfigurasi Firebase Anda ke file `firebase-config.js`.
   - Salin isi `firestore.rules` ke tab **Firestore Database → Rules**.
2. **Upload ke GitHub**:
   - Buat repository baru di GitHub.
   - Upload seluruh isi folder ini (`index.html`, `styles.css`, `firebase-config.js`, `app.js`, `firestore.rules`, `README.md`) ke repository tersebut.
   - Aktifkan **Settings → Pages → Deploy from a branch** (`main` / `/root`) agar aplikasi dapat diakses online oleh asisten, approver, dan dispatcher.
