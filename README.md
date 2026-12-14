# Absensi Santri Digital

Disiplin, Tertib, dan Terpantau. React + Vite + TypeScript + Tailwind + Firebase.

## 1. Menjalankan di komputer
```
npm install
npm run dev
```
Buka http://localhost:5173

## 2. Menyiapkan Firebase (sekali saja)
1. Buka https://console.firebase.google.com → **Add project**.
2. **Build → Authentication → Get started → Email/Password → Enable**.
3. **Build → Firestore Database → Create database** (mode production).
4. **Build → Storage → Get started** (butuh paket Blaze; boleh dilewati, hanya untuk upload foto).
5. **Project settings (ikon roda gigi) → Your apps → ikon </> (Web)** → daftarkan app → salin `firebaseConfig`.
6. Salin nilainya ke file `.env` (contoh ada di `.env.example`), lalu jalankan ulang `npm run dev`.

## 3. Membuat admin pertama
1. Authentication → Users → **Add user** (email + sandi). Salin **User UID**-nya.
2. Firestore → **Start collection** `users` → Document ID = UID tadi → field `role` (string) = `admin`.
   Petugas: sama, tetapi `role` = `petugas`.

## 4. Pasang aturan keamanan dan deploy
```
npm install -g firebase-tools
firebase login
firebase init        # pilih Firestore, Storage, Hosting; pakai file yang sudah ada, public dir = dist, single-page app = Yes
firebase deploy --only firestore:rules,storage
npm run build
firebase deploy --only hosting
```
Setelah hosting aktif (HTTPS), buka dari Chrome Android untuk memakai NFC dan kamera.

## 5. Urutan pemakaian
Kelas/Kamar/Halaqah → Jadwal absensi → Data santri → daftarkan wajah / kartu NFC → Scan.

## Keterbatasan
- Web NFC: hanya Chrome Android + HTTPS, hanya membaca UID. iPhone/desktop: pakai NFC reader USB (kolom input UID).
- Liveness (kedip mata) mengurangi, tidak menghilangkan, risiko foto/video.
- Pencocokan wajah berjalan di browser, jadi staf login boleh membaca vektor wajah (bukan foto). Untuk keamanan lebih tinggi, pindahkan pencocokan ke Cloud Functions (paket Blaze).
- Status hadir/terlambat dihitung dari jam perangkat, sedangkan waktu tersimpan dari server dan dipaksa oleh Security Rules. Untuk validasi penuh di server, gunakan Cloud Functions.
