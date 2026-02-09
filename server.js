const express = require("express");
const cors = require("cors");
const path = require("path");
const db = require("./database");

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ============================================================
// HELPER: Generate Invoice Number
// ============================================================
function generateInvoice() {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, "");
  const last = db
    .prepare(
      "SELECT no_invoice FROM transaksi WHERE no_invoice LIKE ? ORDER BY id DESC LIMIT 1",
    )
    .get(`INV${dateStr}%`);
  let seq = 1;
  if (last) {
    seq = parseInt(last.no_invoice.slice(-4)) + 1;
  }
  return `INV${dateStr}${String(seq).padStart(4, "0")}`;
}

// ============================================================
// API: DASHBOARD / LAPORAN
// ============================================================
app.get("/api/dashboard", (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);

    const penjualanHariIni = db
      .prepare(
        `
      SELECT COALESCE(SUM(total), 0) as total, COUNT(*) as jumlah 
      FROM transaksi WHERE DATE(tanggal) = ? AND status = 'selesai'
    `,
      )
      .get(today);

    const penjualanBulan = db
      .prepare(
        `
      SELECT COALESCE(SUM(total), 0) as total, COUNT(*) as jumlah 
      FROM transaksi WHERE strftime('%Y-%m', tanggal) = ? AND status = 'selesai'
    `,
      )
      .get(today.slice(0, 7));

    const totalProduk = db
      .prepare("SELECT COUNT(*) as total FROM produk WHERE is_active = 1")
      .get();
    const stokRendah = db
      .prepare(
        "SELECT COUNT(*) as total FROM produk WHERE stok <= stok_minimum AND is_active = 1",
      )
      .get();

    const produkTerlaris = db
      .prepare(
        `
      SELECT p.nama, SUM(td.qty) as total_qty, SUM(td.subtotal) as total_penjualan
      FROM transaksi_detail td
      JOIN produk p ON td.produk_id = p.id
      JOIN transaksi t ON td.transaksi_id = t.id
      WHERE t.status = 'selesai' AND strftime('%Y-%m', t.tanggal) = ?
      GROUP BY td.produk_id
      ORDER BY total_qty DESC
      LIMIT 10
    `,
      )
      .all(today.slice(0, 7));

    const penjualanPerHari = db
      .prepare(
        `
      SELECT DATE(tanggal) as tanggal, SUM(total) as total, COUNT(*) as jumlah
      FROM transaksi 
      WHERE tanggal >= DATE('now', '-7 days') AND status = 'selesai'
      GROUP BY DATE(tanggal)
      ORDER BY tanggal ASC
    `,
      )
      .all();

    const penjualanPerKategori = db
      .prepare(
        `
      SELECT k.nama as kategori, SUM(td.subtotal) as total
      FROM transaksi_detail td
      JOIN produk p ON td.produk_id = p.id
      JOIN kategori k ON p.kategori_id = k.id
      JOIN transaksi t ON td.transaksi_id = t.id
      WHERE t.status = 'selesai' AND strftime('%Y-%m', t.tanggal) = ?
      GROUP BY k.id
      ORDER BY total DESC
    `,
      )
      .all(today.slice(0, 7));

    const metodeBayar = db
      .prepare(
        `
      SELECT metode_bayar, COUNT(*) as jumlah, SUM(total) as total
      FROM transaksi 
      WHERE strftime('%Y-%m', tanggal) = ? AND status = 'selesai'
      GROUP BY metode_bayar
    `,
      )
      .all(today.slice(0, 7));

    res.json({
      penjualanHariIni,
      penjualanBulan,
      totalProduk: totalProduk.total,
      stokRendah: stokRendah.total,
      produkTerlaris,
      penjualanPerHari,
      penjualanPerKategori,
      metodeBayar,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// API: PRODUK
// ============================================================
app.get("/api/produk", (req, res) => {
  try {
    const { search, kategori, page = 1, limit = 50, stok_rendah } = req.query;
    let sql = `SELECT p.*, k.nama as kategori_nama FROM produk p LEFT JOIN kategori k ON p.kategori_id = k.id WHERE p.is_active = 1`;
    const params = [];

    if (search) {
      sql += ` AND (p.nama LIKE ? OR p.barcode LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }
    if (kategori) {
      sql += ` AND p.kategori_id = ?`;
      params.push(kategori);
    }
    if (stok_rendah === "1") {
      sql += ` AND p.stok <= p.stok_minimum`;
    }

    const countSql = sql.replace(
      "p.*, k.nama as kategori_nama",
      "COUNT(*) as total",
    );
    const total = db.prepare(countSql).get(...params).total;

    sql += ` ORDER BY p.nama ASC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const produk = db.prepare(sql).all(...params);
    res.json({
      data: produk,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/produk/search/:query", (req, res) => {
  try {
    const q = `%${req.params.query}%`;
    const produk = db
      .prepare(
        `
      SELECT p.*, k.nama as kategori_nama 
      FROM produk p LEFT JOIN kategori k ON p.kategori_id = k.id
      WHERE p.is_active = 1 AND (p.nama LIKE ? OR p.barcode LIKE ?)
      LIMIT 20
    `,
      )
      .all(q, q);
    res.json(produk);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/produk/barcode/:barcode", (req, res) => {
  try {
    const produk = db
      .prepare(
        `
      SELECT p.*, k.nama as kategori_nama 
      FROM produk p LEFT JOIN kategori k ON p.kategori_id = k.id
      WHERE p.barcode = ? AND p.is_active = 1
    `,
      )
      .get(req.params.barcode);
    if (!produk)
      return res.status(404).json({ error: "Produk tidak ditemukan" });
    res.json(produk);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/produk/:id", (req, res) => {
  try {
    const produk = db
      .prepare(
        `
      SELECT p.*, k.nama as kategori_nama 
      FROM produk p LEFT JOIN kategori k ON p.kategori_id = k.id
      WHERE p.id = ?
    `,
      )
      .get(req.params.id);
    if (!produk)
      return res.status(404).json({ error: "Produk tidak ditemukan" });
    res.json(produk);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/produk", (req, res) => {
  try {
    const {
      barcode,
      nama,
      kategori_id,
      harga_beli,
      harga_jual,
      stok,
      stok_minimum,
      satuan,
    } = req.body;
    const result = db
      .prepare(
        `
      INSERT INTO produk (barcode, nama, kategori_id, harga_beli, harga_jual, stok, stok_minimum, satuan)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
      )
      .run(
        barcode,
        nama,
        kategori_id,
        harga_beli || 0,
        harga_jual,
        stok || 0,
        stok_minimum || 5,
        satuan || "pcs",
      );
    res.json({
      id: result.lastInsertRowid,
      message: "Produk berhasil ditambahkan",
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/produk/:id", (req, res) => {
  try {
    const {
      barcode,
      nama,
      kategori_id,
      harga_beli,
      harga_jual,
      stok,
      stok_minimum,
      satuan,
    } = req.body;
    db.prepare(
      `
      UPDATE produk SET barcode=?, nama=?, kategori_id=?, harga_beli=?, harga_jual=?, stok=?, stok_minimum=?, satuan=?, updated_at=CURRENT_TIMESTAMP
      WHERE id=?
    `,
    ).run(
      barcode,
      nama,
      kategori_id,
      harga_beli,
      harga_jual,
      stok,
      stok_minimum,
      satuan,
      req.params.id,
    );
    res.json({ message: "Produk berhasil diupdate" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/produk/:id", (req, res) => {
  try {
    db.prepare("UPDATE produk SET is_active = 0 WHERE id = ?").run(
      req.params.id,
    );
    res.json({ message: "Produk berhasil dihapus" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// API: KATEGORI
// ============================================================
app.get("/api/kategori", (req, res) => {
  try {
    const kategori = db
      .prepare("SELECT * FROM kategori ORDER BY nama ASC")
      .all();
    res.json(kategori);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/kategori", (req, res) => {
  try {
    const { nama, deskripsi } = req.body;
    const result = db
      .prepare("INSERT INTO kategori (nama, deskripsi) VALUES (?, ?)")
      .run(nama, deskripsi);
    res.json({
      id: result.lastInsertRowid,
      message: "Kategori berhasil ditambahkan",
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// API: TRANSAKSI
// ============================================================
app.get("/api/transaksi", (req, res) => {
  try {
    const { search, dari, sampai, page = 1, limit = 25, status } = req.query;
    let sql = `SELECT t.*, u.nama_lengkap as kasir_nama, p.nama as pelanggan_nama
      FROM transaksi t 
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN pelanggan p ON t.pelanggan_id = p.id
      WHERE 1=1`;
    const params = [];

    if (search) {
      sql += ` AND (t.no_invoice LIKE ?)`;
      params.push(`%${search}%`);
    }
    if (dari) {
      sql += ` AND DATE(t.tanggal) >= ?`;
      params.push(dari);
    }
    if (sampai) {
      sql += ` AND DATE(t.tanggal) <= ?`;
      params.push(sampai);
    }
    if (status) {
      sql += ` AND t.status = ?`;
      params.push(status);
    }

    const countSql = sql.replace(
      "t.*, u.nama_lengkap as kasir_nama, p.nama as pelanggan_nama",
      "COUNT(*) as total",
    );
    const total = db.prepare(countSql).get(...params).total;

    sql += ` ORDER BY t.tanggal DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const transaksi = db.prepare(sql).all(...params);
    res.json({
      data: transaksi,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/transaksi/:id", (req, res) => {
  try {
    const transaksi = db
      .prepare(
        `
      SELECT t.*, u.nama_lengkap as kasir_nama, pl.nama as pelanggan_nama
      FROM transaksi t
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN pelanggan pl ON t.pelanggan_id = pl.id
      WHERE t.id = ?
    `,
      )
      .get(req.params.id);

    if (!transaksi)
      return res.status(404).json({ error: "Transaksi tidak ditemukan" });

    const detail = db
      .prepare("SELECT * FROM transaksi_detail WHERE transaksi_id = ?")
      .all(req.params.id);
    res.json({ ...transaksi, items: detail });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/transaksi", (req, res) => {
  try {
    const {
      items,
      bayar,
      metode_bayar,
      pelanggan_id,
      diskon_persen,
      catatan,
      user_id,
    } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ error: "Keranjang kosong" });
    }

    const no_invoice = generateInvoice();
    let subtotal = 0;

    // Validate stock and calculate subtotal
    items.forEach((item) => {
      const produk = db
        .prepare("SELECT * FROM produk WHERE id = ? AND is_active = 1")
        .get(item.produk_id);
      if (!produk)
        throw new Error(`Produk ID ${item.produk_id} tidak ditemukan`);
      if (produk.stok < item.qty)
        throw new Error(
          `Stok ${produk.nama} tidak mencukupi (sisa: ${produk.stok})`,
        );
      subtotal += produk.harga_jual * item.qty;
    });

    const diskonPersen = diskon_persen || 0;
    const diskonNominal = (subtotal * diskonPersen) / 100;
    const total = subtotal - diskonNominal;
    const bayarAmount = bayar || total;
    const kembalian = bayarAmount - total;

    if (bayarAmount < total) {
      return res.status(400).json({ error: "Pembayaran kurang" });
    }

    const trxResult = db
      .prepare(
        `
      INSERT INTO transaksi (no_invoice, user_id, pelanggan_id, subtotal, diskon_persen, diskon_nominal, total, bayar, kembalian, metode_bayar, catatan)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
      )
      .run(
        no_invoice,
        user_id || 1,
        pelanggan_id || null,
        subtotal,
        diskonPersen,
        diskonNominal,
        total,
        bayarAmount,
        kembalian,
        metode_bayar || "tunai",
        catatan || null,
      );

    const trxId = trxResult.lastInsertRowid;

    items.forEach((item) => {
      const produk = db
        .prepare("SELECT * FROM produk WHERE id = ?")
        .get(item.produk_id);
      const itemSubtotal = produk.harga_jual * item.qty;

      db.prepare(
        `
        INSERT INTO transaksi_detail (transaksi_id, produk_id, barcode, nama_produk, harga_beli, harga_jual, qty, subtotal)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      ).run(
        trxId,
        item.produk_id,
        produk.barcode,
        produk.nama,
        produk.harga_beli,
        produk.harga_jual,
        item.qty,
        itemSubtotal,
      );

      // Kurangi stok
      db.prepare("UPDATE produk SET stok = stok - ? WHERE id = ?").run(
        item.qty,
        item.produk_id,
      );
    });

    res.json({
      id: trxId,
      no_invoice,
      subtotal,
      diskon_persen: diskonPersen,
      diskon_nominal: diskonNominal,
      total,
      bayar: bayarAmount,
      kembalian,
      metode_bayar: metode_bayar || "tunai",
      message: "Transaksi berhasil",
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Batalkan transaksi
app.put("/api/transaksi/:id/batal", (req, res) => {
  try {
    const trx = db
      .prepare("SELECT * FROM transaksi WHERE id = ? AND status = ?")
      .get(req.params.id, "selesai");
    if (!trx)
      return res
        .status(404)
        .json({ error: "Transaksi tidak ditemukan atau sudah dibatalkan" });

    // Kembalikan stok
    const details = db
      .prepare("SELECT * FROM transaksi_detail WHERE transaksi_id = ?")
      .all(req.params.id);
    details.forEach((d) => {
      db.prepare("UPDATE produk SET stok = stok + ? WHERE id = ?").run(
        d.qty,
        d.produk_id,
      );
    });

    db.prepare("UPDATE transaksi SET status = 'batal' WHERE id = ?").run(
      req.params.id,
    );
    res.json({ message: "Transaksi berhasil dibatalkan" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// API: PELANGGAN
// ============================================================
app.get("/api/pelanggan", (req, res) => {
  try {
    const pelanggan = db
      .prepare("SELECT * FROM pelanggan WHERE is_active = 1 ORDER BY nama ASC")
      .all();
    res.json(pelanggan);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/pelanggan", (req, res) => {
  try {
    const { kode_member, nama, telepon, alamat } = req.body;
    const result = db
      .prepare(
        "INSERT INTO pelanggan (kode_member, nama, telepon, alamat) VALUES (?, ?, ?, ?)",
      )
      .run(kode_member, nama, telepon, alamat);
    res.json({
      id: result.lastInsertRowid,
      message: "Pelanggan berhasil ditambahkan",
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// API: SUPPLIER
// ============================================================
app.get("/api/supplier", (req, res) => {
  try {
    const supplier = db
      .prepare("SELECT * FROM supplier WHERE is_active = 1 ORDER BY nama ASC")
      .all();
    res.json(supplier);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// API: USERS
// ============================================================
app.get("/api/users", (req, res) => {
  try {
    const users = db
      .prepare(
        "SELECT id, username, nama_lengkap, role, is_active, created_at FROM users ORDER BY nama_lengkap ASC",
      )
      .all();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/login", (req, res) => {
  try {
    const { username, password } = req.body;
    const user = db
      .prepare(
        "SELECT id, username, nama_lengkap, role FROM users WHERE username = ? AND password = ? AND is_active = 1",
      )
      .get(username, password);
    if (!user)
      return res.status(401).json({ error: "Username atau password salah" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// API: LAPORAN
// ============================================================
app.get("/api/laporan/penjualan", (req, res) => {
  try {
    const { dari, sampai } = req.query;
    let whereClause = "WHERE t.status = 'selesai'";
    const params = [];

    if (dari) {
      whereClause += " AND DATE(t.tanggal) >= ?";
      params.push(dari);
    }
    if (sampai) {
      whereClause += " AND DATE(t.tanggal) <= ?";
      params.push(sampai);
    }

    const ringkasan = db
      .prepare(
        `
      SELECT 
        COUNT(*) as total_transaksi,
        COALESCE(SUM(t.subtotal), 0) as total_penjualan,
        COALESCE(SUM(t.diskon_nominal), 0) as total_diskon,
        COALESCE(SUM(t.total), 0) as total_bersih,
        COALESCE(AVG(t.total), 0) as rata_rata
      FROM transaksi t ${whereClause}
    `,
      )
      .get(...params);

    const perHari = db
      .prepare(
        `
      SELECT DATE(t.tanggal) as tanggal, COUNT(*) as jumlah, SUM(t.total) as total
      FROM transaksi t ${whereClause}
      GROUP BY DATE(t.tanggal) ORDER BY tanggal ASC
    `,
      )
      .all(...params);

    const perProduk = db
      .prepare(
        `
      SELECT td.nama_produk, SUM(td.qty) as total_qty, SUM(td.subtotal) as total_penjualan,
             SUM(td.qty * (td.harga_jual - td.harga_beli)) as laba_kotor
      FROM transaksi_detail td
      JOIN transaksi t ON td.transaksi_id = t.id
      ${whereClause}
      GROUP BY td.produk_id ORDER BY total_qty DESC LIMIT 50
    `,
      )
      .all(...params);

    res.json({ ringkasan, perHari, perProduk });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/laporan/laba", (req, res) => {
  try {
    const { dari, sampai } = req.query;
    let whereClause = "WHERE t.status = 'selesai'";
    const params = [];

    if (dari) {
      whereClause += " AND DATE(t.tanggal) >= ?";
      params.push(dari);
    }
    if (sampai) {
      whereClause += " AND DATE(t.tanggal) <= ?";
      params.push(sampai);
    }

    const laba = db
      .prepare(
        `
      SELECT 
        SUM(td.qty * td.harga_jual) as total_penjualan,
        SUM(td.qty * td.harga_beli) as total_modal,
        SUM(td.qty * (td.harga_jual - td.harga_beli)) as laba_kotor
      FROM transaksi_detail td
      JOIN transaksi t ON td.transaksi_id = t.id
      ${whereClause}
    `,
      )
      .get(...params);

    res.json(laba);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// SPA Fallback
// ============================================================
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ============================================================
// START SERVER
// ============================================================
app.listen(PORT, () => {
  console.log(`\n🏪 =============================================`);
  console.log(`   POS MINIMARKET - Sistem Penjualan`);
  console.log(`   Server berjalan di http://localhost:${PORT}`);
  console.log(`   =============================================`);
  console.log(`\n📋 Menu:`);
  console.log(`   🖥️  Kasir POS  : http://localhost:${PORT}/`);
  console.log(`   📦 Produk     : http://localhost:${PORT}/produk`);
  console.log(`   📋 Transaksi  : http://localhost:${PORT}/transaksi`);
  console.log(`   📊 Dashboard  : http://localhost:${PORT}/dashboard`);
  console.log(`   📈 Laporan    : http://localhost:${PORT}/laporan`);
  console.log("");
});
