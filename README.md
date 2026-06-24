# KV Face Attendance System

Sistem kehadiran berasaskan pengecaman wajah untuk XAMPP localhost.
Dibina dengan Pure PHP + MySQL + face-api.js.

---

## 📋 Keperluan Sistem

- XAMPP 8.x (PHP 8.1+, MySQL 8.0+, Apache 2.4+)
- Browser moden (Chrome/Edge disyorkan untuk webcam)
- Webcam/kamera
- Internet untuk CDN Bootstrap & face-api.js (atau download lokal)

---

## 🚀 Panduan Setup

### Langkah 1: Salin Folder Projek

```
C:\xampp\htdocs\kv-face-attendance\
```

Struktur folder:
```
kv-face-attendance/
├── app/
│   ├── config.php       ← tetapan DB
│   ├── db.php
│   ├── auth.php
│   └── helpers.php
├── public/
│   ├── index.php        ← halaman login
│   ├── setup.php        ← utiliti setup (padam selepas guna)
│   ├── admin/
│   ├── lecturer/
│   ├── api/
│   ├── assets/css/
│   └── models/          ← ⚠️ LETAKKAN MODEL FACE-API DI SINI
├── sql/
│   └── schema.sql
└── views/
    └── layout/
```

---

### Langkah 2: Import Database

Buka **phpMyAdmin** → `http://localhost/phpmyadmin`

1. Klik tab **Import**
2. Pilih fail: `sql/schema.sql`
3. Klik **Go**

Atau guna command line:
```bash
mysql -u root -p < C:\xampp\htdocs\kv-face-attendance\sql\schema.sql
```

---

### Langkah 3: Kemaskini Kata Laluan Demo

Buka browser: `http://localhost/kv-face-attendance/public/setup.php`

Ini akan kemaskini hash password dalam DB. **Padam `setup.php` selepas selesai!**

---

### Langkah 4: Download & Letak Model Face-API

Model face-api.js **MESTI** diletakkan dalam folder:
```
public/models/
```

#### Cara Download (pilih SATU):

**Cara A – PowerShell (Windows):**
```powershell
$base = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model"
$dest = "C:\xampp\htdocs\kv-face-attendance\public\models"
New-Item -ItemType Directory -Force -Path $dest

$files = @(
    "ssd_mobilenetv1_model-weights_manifest.json",
    "ssd_mobilenetv1_model-shard1",
    "face_landmark_68_model-weights_manifest.json",
    "face_landmark_68_model-shard1",
    "face_recognition_model-weights_manifest.json",
    "face_recognition_model-shard1",
    "face_recognition_model-shard2"
)
foreach ($f in $files) {
    Invoke-WebRequest "$base/$f" -OutFile "$dest\$f"
    Write-Host "Downloaded: $f"
}
```

**Cara B – npm:**
```bash
npm install @vladmandic/face-api
# Salin dari: node_modules/@vladmandic/face-api/model/
# Ke: public/models/
```

**Cara C – Manual:**
Download dari: https://github.com/vladmandic/face-api/tree/master/model

Fail yang diperlukan:
- `ssd_mobilenetv1_model-weights_manifest.json`
- `ssd_mobilenetv1_model-shard1`
- `face_landmark_68_model-weights_manifest.json`
- `face_landmark_68_model-shard1`
- `face_recognition_model-weights_manifest.json`
- `face_recognition_model-shard1`
- `face_recognition_model-shard2`

---

### Langkah 5: Konfigurasi DB (jika perlu)

Edit `app/config.php`:
```php
define('DB_HOST', 'localhost');
define('DB_NAME', 'kv_attendance');
define('DB_USER', 'root');
define('DB_PASS', '');       // ← tukar jika ada password MySQL
```

---

### Langkah 6: Akses Sistem

Buka: `http://localhost/kv-face-attendance/public/`

**Akaun Demo:**
| Role       | Email               | Password     |
|------------|---------------------|--------------|
| Admin      | admin@kv.edu.my     | admin123     |
| Pensyarah  | hafizah@kv.edu.my   | lecturer123  |

---

## 🗂️ Aliran Penggunaan

### Admin Flow:
1. Login → Admin Dashboard
2. **Kelas** – Tambah kelas (cth: DKB2)
3. **Subjek** – Tambah subjek (code + nama)
4. **Pensyarah** – Tambah akaun pensyarah
5. **Pelajar** – Tambah pelajar (student_no + nama + kelas)
6. **Pensyarah → Urus Tugasan Kelas** – Assign pensyarah ke kelas
7. **Jadual** – Buat jadual kelas
8. **Enrol** – Enrol pelajar ke subjek
9. **Pelajar → Daftar Wajah** – Tangkap wajah pelajar (klik ikon kamera)

### Pensyarah Flow:
1. Login → Dashboard (lihat jadual hari ini)
2. **Ambil Kehadiran** → Pilih kelas → Pilih sesi
3. Halaman attendance: Hidupkan kamera → Mula Imbasan Auto
4. Sistem akan kenalpasti wajah & rekod kehadiran
5. **Laporan** – Lihat & export CSV

---

## 🔒 Kawalan Akses

| Halaman                | Admin | Pensyarah |
|------------------------|-------|-----------|
| /admin/*               | ✅    | ❌ (403)  |
| /lecturer/*            | ❌    | ✅        |
| Attendance (kelas sendiri) | ❌ | ✅        |
| Laporan semua kelas    | ✅    | ❌        |

---

## ⚠️ Troubleshooting

### ❌ Model tidak dimuatkan
- Semak folder `public/models/` ada semua 7 fail
- Buka DevTools (F12) → Console → lihat error
- Semak URL: `http://localhost/kv-face-attendance/public/models/ssd_mobilenetv1_model-weights_manifest.json`

### ❌ Kamera tidak berfungsi
- Chrome/Edge: Klik ikon kunci (🔒) di address bar → Kamera → Allow
- XAMPP perlu diakses via `http://localhost`, bukan `http://127.0.0.1` (kadang ada perbezaan)
- Cuba Chrome Incognito mode

### ❌ Wajah tidak dikenali (jarak > 0.5)
- Pastikan pencahayaan baik
- Re-capture wajah pelajar (Admin → Pelajar → Klik ikon kamera)
- Elakkan refleksi cahaya di belakang

### ❌ Password salah selepas import
- Jalankan `http://localhost/kv-face-attendance/public/setup.php`
- Padam `setup.php` selepas selesai

### ❌ "Sudah hadir" muncul walaupun pertama kali
- Attendance UNIQUE (student_id + schedule_id + date)
- Jika ada rekod lama, padam dari DB atau tukar tarikh

### ❌ Error PDO / DB
- Semak `app/config.php` – DB_NAME, DB_USER, DB_PASS
- Pastikan MySQL running di XAMPP Control Panel
- Pastikan DB `kv_attendance` sudah import

### ❌ Jadual luar waktu
- Sistem semak masa sebenar server
- Grace period: 10 minit selepas masa tamat
- Untuk testing: tukar `define('GRACE_MINUTES', 10)` ke nilai besar cth `1440` (24 jam)

---

## 📁 Struktur DB

```
users              → admin & lecturer accounts
classes            → DKB2, DKB3, etc.
subjects           → subject_code + subject_name
students           → student_no + full_name + class_id
face_descriptors   → 128-float JSON per student (UNIQUE per student)
lecturer_classes   → many-to-many lecturer ↔ class
schedules          → class + subject + lecturer + day + time + room
enrollments        → student enrolled in subject per class (UNIQUE)
attendance         → kehadiran (UNIQUE: student + schedule + date)
```

---

## 🔧 Konfigurasi Lanjutan

```php
// app/config.php
define('GRACE_MINUTES', 10);  // Grace period lepas kelas tamat
```

Face threshold (dalam lecturer/attendance.php):
```js
const THRESHOLD = 0.5;  // Turunkan untuk lebih ketat, naik untuk lebih longgar
```

---

## 📝 Nota Keselamatan

- CSRF token pada semua form POST
- PDO prepared statements untuk semua query
- Password disimpan dengan `password_hash()`
- Session regenerate selepas login
- Role-based access control pada semua halaman
- Padam `setup.php` selepas setup selesai

---

*KV Face Attendance © 2024 | Dibina dengan PHP + MySQL + face-api.js*
