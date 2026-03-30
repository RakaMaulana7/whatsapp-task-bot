// ============================================================
// WhatsApp Task Bot - index.js
// Fitur: Auto Reply, Manajemen Tugas, Reminder Harian
// Timezone: Asia/Jakarta (WIB)
// ============================================================

const { Client, LocalAuth } = require("whatsapp-web.js");
const qrcode = require("qrcode-terminal");
const sqlite3 = require("sqlite3").verbose();
const cron = require("node-cron");

// ============================================================
// KONFIGURASI - Ganti dengan nomor WhatsApp OWNER
// Format: 628xxxxxxxxxx@c.us
// ============================================================
const OWNER_NUMBER = "62881027795533";
const OWNER = `${OWNER_NUMBER}@c.us`;
const OWNER_LID = "70313547182280@lid";

// ============================================================
// INISIALISASI DATABASE SQLITE
// ============================================================
const db = new sqlite3.Database("./tasks.db", (err) => {
  if (err) {
    console.error("❌ Gagal membuka database:", err.message);
  } else {
    console.log("✅ Database SQLite terhubung.");
  }
});

// Buat tabel tugas jika belum ada
db.run(`
  CREATE TABLE IF NOT EXISTS tugas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user TEXT NOT NULL,
    nama TEXT NOT NULL,
    deadline TEXT NOT NULL,
    last_reminded TEXT DEFAULT NULL
  )
`);

// ============================================================
// HELPER: Ambil tanggal hari ini dalam format YYYY-MM-DD (WIB)
// ============================================================
function getTodayWIB() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

// ============================================================
// HELPER: Hitung sisa hari dari sekarang ke deadline
// ============================================================
function hitungSisaHari(deadlineStr) {
  const today = new Date(getTodayWIB());
  const deadline = new Date(deadlineStr.split(" ")[0]);
  const diffMs = deadline - today;
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

// ============================================================
// HELPER: Format pesan reminder berdasarkan sisa hari
// ============================================================
function formatReminderMsg(nama, deadline, sisaHari) {
  let status = "";
  if (sisaHari === 0) {
    status = "💀 *HARI INI DEADLINE!*";
  } else if (sisaHari === 1) {
    status = "🚨 *BESOK DEADLINE!*";
  } else {
    status = `⏳ Sisa *${sisaHari} hari* lagi`;
  }

  return (
    `📌 *${nama}*\n` +
    `📅 Deadline: ${deadline}\n` +
    `${status}`
  );
}

// ============================================================
// INISIALISASI WHATSAPP CLIENT
// ============================================================
const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  },
});

// Tampilkan QR Code di terminal saat pertama kali login
client.on("qr", (qr) => {
  console.log("\n📱 Scan QR Code berikut untuk login:\n");
  qrcode.generate(qr, { small: true });
});

// Konfirmasi saat client siap
client.on("ready", () => {
  console.log("✅ Bot WhatsApp siap digunakan!");
  console.log(`👤 OWNER: ${OWNER}`);
  jadwalkanReminder();
});

// ============================================================
// HANDLER PESAN MASUK
// ============================================================
client.on("message", async (msg) => {
  const sender = msg.from;
  const text = msg.body.trim();

  // DEBUG
console.log("📩 Dari:", sender);
console.log("🔢 OWNER_NUMBER:", OWNER_NUMBER);
console.log("🔍 startsWith?", sender.startsWith(OWNER_NUMBER));
  const isOwner = sender === OWNER || sender === OWNER_LID;
  
  console.log("✅ Match?", isOwner);

  if (!isOwner) return;

  // ------------------------------
  // Perintah sederhana
  // ------------------------------
  if (text.toLowerCase() === "halo") {
    return msg.reply("Halo bro, ini bot 😎");
  }

if (text === "!ping") {
    return msg.reply("Pong, Mari Mulai Percakapan");
  }

  // ← TAMBAHKAN DI SINI
  // Test reminder manual
  if (text === "!reminder") {
    const today = getTodayWIB();
    db.all(
      `SELECT * FROM tugas WHERE user = ? AND DATE(deadline) >= DATE('now') ORDER BY deadline ASC`,
      [OWNER],
      async (err, rows) => {
        if (err) return msg.reply("❌ Error: " + err.message);
        if (rows.length === 0) return msg.reply("📭 Tidak ada tugas aktif.");

        let pesan = `🔔 *Reminder !*\n${"─".repeat(28)}\n\n`;
        rows.forEach((row) => {
          const sisaHari = hitungSisaHari(row.deadline);
          pesan += formatReminderMsg(row.nama, row.deadline, sisaHari) + "\n\n";
        });
        pesan += `_Total: ${rows.length} tugas_`;
        msg.reply(pesan);
      }
    );
    return;
  }
  // ------------------------------
  // Perintah: !tambah NamaTugas|YYYY-MM-DD HH:MM
  // ------------------------------
  if (text.startsWith("!tambah ")) {
    const args = text.slice(8).trim();
    const parts = args.split("|");

    if (parts.length !== 2) {
      return msg.reply(
        "❌ Format salah!\nGunakan: `!tambah NamaTugas|YYYY-MM-DD HH:MM`"
      );
    }

    const nama = parts[0].trim();
    const deadline = parts[1].trim();

    // Validasi format deadline sederhana
    const deadlineRegex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;
    if (!deadlineRegex.test(deadline)) {
      return msg.reply(
        "❌ Format deadline salah!\nGunakan format: `YYYY-MM-DD HH:MM`\nContoh: `2025-12-31 23:59`"
      );
    }

    db.run(
      "INSERT INTO tugas (user, nama, deadline) VALUES (?, ?, ?)",
      [OWNER, nama, deadline],
      function (err) {
        if (err) {
          return msg.reply("❌ Gagal menyimpan tugas: " + err.message);
        }
        msg.reply(
          `✅ Tugas berhasil ditambahkan!\n📌 *${nama}*\n📅 Deadline: ${deadline}\n🆔 ID: ${this.lastID}`
        );
      }
    );
    return;
  }

  // ------------------------------
  // Perintah: !list
  // ------------------------------
  if (text === "!list") {
    db.all(
      "SELECT * FROM tugas WHERE user = ? ORDER BY deadline ASC",
      [OWNER],
      (err, rows) => {
        if (err) {
          return msg.reply("❌ Gagal mengambil data: " + err.message);
        }

        if (rows.length === 0) {
          return msg.reply("📭 Belum ada tugas yang tersimpan.");
        }

        let reply = `📋 *Daftar Tugas (${rows.length})*\n${"─".repeat(25)}\n\n`;
        rows.forEach((row) => {
          const sisaHari = hitungSisaHari(row.deadline);
          let badge = sisaHari < 0 ? "✅ Lewat" : sisaHari === 0 ? "💀 Hari ini" : sisaHari === 1 ? "🚨 Besok" : `⏳ ${sisaHari}h lagi`;
          reply += `🆔 *#${row.id}* ${badge}\n📌 ${row.nama}\n📅 ${row.deadline}\n\n`;
        });

        msg.reply(reply.trim());
      }
    );
    return;
  }

  // ------------------------------
  // Perintah: !hapus ID
  // ------------------------------
  if (text.startsWith("!hapus ")) {
    const idStr = text.slice(7).trim();
    const id = parseInt(idStr);

    if (isNaN(id)) {
      return msg.reply("❌ ID tidak valid!\nGunakan: `!hapus 1`");
    }

    // Cek dulu apakah tugas ada dan milik OWNER
    db.get(
      "SELECT * FROM tugas WHERE id = ? AND user = ?",
      [id, OWNER],
      (err, row) => {
        if (err) return msg.reply("❌ Terjadi error: " + err.message);
        if (!row) return msg.reply(`❌ Tugas dengan ID *${id}* tidak ditemukan.`);

        db.run("DELETE FROM tugas WHERE id = ?", [id], (err) => {
          if (err) return msg.reply("❌ Gagal menghapus tugas: " + err.message);
          msg.reply(`🗑️ Tugas *"${row.nama}"* berhasil dihapus.`);
        });
      }
    );
    return;
  }

  // ------------------------------
  // Perintah tidak dikenal (opsional, bisa dihapus)
  // ------------------------------
  // Tidak merespon perintah yang tidak dikenali
});

// ============================================================
// REMINDER HARIAN - Berjalan setiap hari jam 08:00 WIB
// Cron: '0 8 * * *' dengan timezone Asia/Jakarta
// ============================================================
function jadwalkanReminder() {
  cron.schedule(
    "0 8 * * *",
    async () => {
      console.log("⏰ Menjalankan reminder harian...");
      const today = getTodayWIB();

      // Ambil semua tugas OWNER yang belum melewati deadline
      // dan belum dikirim reminder hari ini
      db.all(
        `SELECT * FROM tugas 
         WHERE user = ? 
           AND DATE(deadline) >= DATE('now') 
           AND (last_reminded IS NULL OR last_reminded != ?)
         ORDER BY deadline ASC`,
        [OWNER, today],
        async (err, rows) => {
          if (err) {
            return console.error("❌ Error saat mengambil tugas reminder:", err.message);
          }

          if (rows.length === 0) {
            return console.log("📭 Tidak ada tugas untuk diingatkan hari ini.");
          }

          let pesan = `🔔 *Reminder Tugas Hari Ini* (${today})\n${"─".repeat(28)}\n\n`;
          rows.forEach((row) => {
            const sisaHari = hitungSisaHari(row.deadline);
            pesan += formatReminderMsg(row.nama, row.deadline, sisaHari) + "\n\n";
          });

          pesan += `_Total: ${rows.length} tugas menunggu_`;

          try {
            await client.sendMessage(OWNER, pesan);
            console.log(`✅ Reminder terkirim ke OWNER (${rows.length} tugas)`);

            // Update last_reminded untuk semua tugas yang sudah dikirim
            const ids = rows.map((r) => r.id);
            const placeholders = ids.map(() => "?").join(",");
            db.run(
              `UPDATE tugas SET last_reminded = ? WHERE id IN (${placeholders})`,
              [today, ...ids],
              (err) => {
                if (err) console.error("❌ Gagal update last_reminded:", err.message);
              }
            );
          } catch (e) {
            console.error("❌ Gagal mengirim reminder:", e.message);
          }
        }
      );
    },
    {
      timezone: "Asia/Jakarta",
    }
  );

  console.log("⏰ Scheduler reminder aktif — setiap hari 08:00 WIB");
}

// ============================================================
// JALANKAN CLIENT
// ============================================================
client.initialize();
