# 🤖 WhatsApp Task Bot

Bot WhatsApp berbasis Node.js dengan fitur manajemen tugas dan reminder otomatis harian. Bot hanya merespons pesan dari nomor OWNER yang ditentukan.

---

## ✨ Fitur

- ✅ Auto reply khusus OWNER
- 📋 Manajemen tugas (tambah, list, hapus) dengan database SQLite
- ⏰ Reminder otomatis setiap hari jam 08:00 WIB
- 🔒 Filter pesan — hanya OWNER yang bisa mengontrol bot
- 🕐 Timezone Asia/Jakarta (WIB)

---

## 📦 Teknologi

| Library | Fungsi |
|---|---|
| `whatsapp-web.js` | WhatsApp Web client |
| `qrcode-terminal` | Tampilkan QR Code di terminal |
| `sqlite3` | Database lokal |
| `node-cron` | Scheduler reminder harian |

---

## 🚀 Cara Menjalankan

### Prasyarat
- Node.js >= 18.0.0
- npm

---

### Langkah 1 — Clone / Download project

```bash
git clone https://github.com/RakaMaulana7/whatsapp-task-bot.git
cd whatsapp-task-bot
```

> Atau download ZIP lalu ekstrak dan buka foldernya di terminal.

---

### Langkah 2 — Install dependencies

```bash
npm install
```

Tunggu hingga selesai. Akan muncul folder `node_modules` secara otomatis.

---

### Langkah 3 — Konfigurasi nomor OWNER

Buka file `index.js`, cari bagian ini dan ganti nomormu:

```js
const OWNER_NUMBER = "628xxxxxxxxxx"; // Ganti dengan nomor HP kamu (tanpa +)
const OWNER = `${OWNER_NUMBER}@c.us`;
const OWNER_LID = "xxxxxxxxxxxx@lid"; // Isi nanti setelah langkah 6
```

> Format nomor: `628` + nomor HP tanpa angka `0` di depan.
> Contoh: `+62 881-0277-95533` → `62881027795533`

---

### Langkah 4 — Jalankan bot

```bash
npm start
```

---

### Langkah 5 — Scan QR Code

QR Code akan muncul di terminal seperti ini:

```
📱 Scan QR Code berikut untuk login:

█▀▀▀▀▀█ ▀▄▀ ▄▀ █▀▀▀▀▀█
█ ███ █ ▀▄█▄▀▄ █ ███ █
█ ▀▀▀ █ ▀▄▀▄▀  █ ▀▀▀ █
▀▀▀▀▀▀▀ ▀ █ ▀ ▀▀▀▀▀▀▀
```

Cara scan:
1. Buka WhatsApp di HP **nomor bot** (nomor temanmu / nomor kedua)
2. Ketuk **titik tiga** → **Perangkat Tertaut** → **Tautkan Perangkat**
3. Arahkan kamera ke QR Code di terminal
4. Tunggu hingga muncul di terminal:

```
✅ Bot WhatsApp siap digunakan!
```

> ⚠️ **Penting:** Yang scan QR adalah **nomor bot** (HP teman / nomor kedua), **bukan** nomor OWNER kamu.

---

### Langkah 6 — Dapatkan OWNER_LID

Kirim pesan apapun dari HP kamu ke nomor bot. Di terminal akan muncul log seperti ini:

```
📩 Dari: 70313547182280@lid
```

Salin angka tersebut, lalu isi di `index.js`:

```js
const OWNER_LID = "70313547182280@lid"; // ← ganti dengan nilai dari terminal
```

---

### Langkah 7 — Hapus session & restart

Karena `index.js` sudah diedit, perlu login ulang agar perubahan tersimpan:

**Windows:**
```bash
Ctrl+C
rmdir /s /q .wwebjs_auth
npm start
```

**Linux / VPS:**
```bash
Ctrl+C
rm -rf .wwebjs_auth
npm start
```

Scan QR sekali lagi, setelah itu bot sudah siap digunakan! 🎉

> Setelah scan berhasil, session tersimpan otomatis di folder `.wwebjs_auth`.
> Bot akan **login otomatis** tanpa scan ulang setiap kali `npm start` dijalankan.

---

## 💬 Perintah Bot

| Perintah | Fungsi |
|---|---|
| `halo` | Bot menyapa balik |
| `!ping` | Bot membalas "pong!" |
| `!tambah NamaTugas\|YYYY-MM-DD HH:MM` | Tambah tugas baru |
| `!list` | Lihat semua tugas |
| `!hapus ID` | Hapus tugas berdasarkan ID |
| `!reminder` | Test reminder manual |

### Contoh penggunaan

```
!tambah Tugas Kuliah|2025-12-31 23:59
!list
!hapus 1
!reminder
```

---

## ⏰ Reminder Otomatis

Bot mengirim reminder setiap hari jam **08:00 WIB** secara otomatis dengan kondisi:
- Deadline belum lewat
- Hari ini belum pernah dikirim reminder untuk tugas tersebut

### Contoh pesan reminder

```
🔔 Reminder Tugas Hari Ini

📌 Tugas Kuliah
📅 Deadline: 2025-12-31 23:59
⏳ Sisa 5 hari lagi

📌 Tugas Lain
📅 Deadline: 2025-04-01 08:00
🚨 BESOK DEADLINE!
```

| Kondisi | Tampilan |
|---|---|
| Lebih dari 1 hari | ⏳ Sisa N hari lagi |
| H-1 | 🚨 BESOK DEADLINE! |
| Hari H | 💀 HARI INI DEADLINE! |

---

## 📁 Struktur Folder

```
whatsapp-task-bot/
├── index.js          # File utama bot
├── package.json      # Konfigurasi npm
├── tasks.db          # Database SQLite (auto-generated)
├── .wwebjs_auth/     # Session WhatsApp (auto-generated)
├── .wwebjs_cache/    # Cache browser (auto-generated)
└── README.md
```

> File dan folder bertanda `auto-generated` dibuat otomatis saat bot dijalankan, tidak perlu dibuat manual.

---

## ⚠️ Catatan Penting

- **Jangan hapus** folder `.wwebjs_auth` — berisi session login WhatsApp, jika dihapus harus scan QR ulang
- **Jangan hapus** file `tasks.db` — berisi semua data tugas kamu
- Folder `.wwebjs_cache` **aman dihapus** jika storage penuh, akan dibuat ulang otomatis
- Bot menggunakan WhatsApp Web, pastikan nomor bot tidak dibuka di WhatsApp Web browser secara bersamaan

---

## 🔄 Login Ulang (Jika Diperlukan)

Jika bot tiba-tiba logout atau QR tidak muncul saat restart:

**Windows:**
```bash
rmdir /s /q .wwebjs_auth
npm start
```

**Linux / VPS:**
```bash
rm -rf .wwebjs_auth
npm start
```

---

## 🌐 Deploy ke VPS (Opsional)

Agar bot berjalan 24/7, deploy ke VPS menggunakan PM2:

```bash
# Install PM2
npm install -g pm2

# Jalankan bot dengan PM2
pm2 start index.js --name "botwa"

# Simpan agar otomatis jalan saat VPS restart
pm2 save
pm2 startup
```

---

## 📄 Lisensi

MIT License
