const db = require("./database");

console.log("🌱 Seeding database...\n");

// ============================================================
// SEED KATEGORI
// ============================================================
const kategoriData = [
  ["Makanan Ringan", "Snack, keripik, kacang, dll"],
  ["Minuman", "Air mineral, jus, susu, kopi, teh"],
  ["Mie Instan", "Mie instan berbagai merek"],
  ["Roti & Kue", "Roti tawar, roti isi, kue kemasan"],
  ["Beras & Sembako", "Beras, gula, minyak, tepung"],
  ["Bumbu Dapur", "Kecap, saos, bumbu masak"],
  ["Susu & Dairy", "Susu kotak, yogurt, keju"],
  ["Es Krim", "Es krim berbagai merek"],
  ["Rokok", "Rokok filter dan kretek"],
  ["Toiletries", "Sabun, shampoo, pasta gigi"],
  ["Obat & Vitamin", "Obat ringan, vitamin, suplemen"],
  ["Alat Tulis", "Pulpen, pensil, buku tulis"],
  ["Perlengkapan Rumah", "Deterjen, pewangi, pembersih"],
  ["Frozen Food", "Nugget, sosis, bakso beku"],
  ["Permen & Coklat", "Permen, coklat, gula-gula"],
];

const insertKategori = db.prepare(
  "INSERT OR IGNORE INTO kategori (nama, deskripsi) VALUES (?, ?)",
);
kategoriData.forEach((k) => insertKategori.run(k[0], k[1]));
console.log(`✅ ${kategoriData.length} kategori berhasil ditambahkan`);

// ============================================================
// SEED USERS
// ============================================================
const usersData = [
  ["admin", "admin123", "Administrator", "admin"],
  ["kasir1", "kasir123", "Siti Nurhaliza", "kasir"],
  ["kasir2", "kasir123", "Budi Santoso", "kasir"],
  ["manager", "manager123", "Pak Joko Widodo", "manager"],
];

const insertUser = db.prepare(
  "INSERT OR IGNORE INTO users (username, password, nama_lengkap, role) VALUES (?, ?, ?, ?)",
);
usersData.forEach((u) => insertUser.run(u[0], u[1], u[2], u[3]));
console.log(`✅ ${usersData.length} users berhasil ditambahkan`);

// ============================================================
// SEED PRODUK (100+ produk minimarket)
// ============================================================
const produkData = [
  // Makanan Ringan (1)
  ["8991102111010", "Chitato Sapi Panggang 68g", 1, 7000, 10500, 50, 10, "pcs"],
  ["8991102111027", "Chitato Keju 68g", 1, 7000, 10500, 45, 10, "pcs"],
  ["8886008101053", "Lays Classic 68g", 1, 7500, 11000, 40, 10, "pcs"],
  ["8996001600146", "Qtela Tempe 55g", 1, 5000, 7500, 60, 10, "pcs"],
  ["8992775311103", "Taro Net BBQ 36g", 1, 3000, 5000, 80, 15, "pcs"],
  ["8992388133017", "Potabee Ayam Bakar 68g", 1, 7000, 10000, 35, 10, "pcs"],
  ["8996001355053", "Pringles Original 107g", 1, 18000, 25000, 25, 5, "pcs"],
  ["8992775221105", "Cheetos Jagung Bakar 40g", 1, 4000, 6500, 55, 10, "pcs"],

  // Minuman (2)
  ["8991002101011", "Aqua 600ml", 2, 2500, 4000, 200, 50, "botol"],
  ["8991002101028", "Aqua 1500ml", 2, 5000, 7500, 80, 20, "botol"],
  ["8992761132019", "Teh Botol Sosro 450ml", 2, 3000, 5000, 120, 30, "botol"],
  ["8996006850010", "Pocari Sweat 500ml", 2, 5500, 8000, 60, 15, "botol"],
  ["8888166333017", "Coca Cola 390ml", 2, 5000, 7500, 70, 15, "botol"],
  ["8888166334014", "Fanta Strawberry 390ml", 2, 5000, 7000, 65, 15, "botol"],
  ["8888166335011", "Sprite 390ml", 2, 5000, 7000, 60, 15, "botol"],
  ["8996001600320", "Teh Pucuk Harum 350ml", 2, 2500, 4000, 150, 30, "botol"],
  ["8993175544016", "Ultra Milk Coklat 250ml", 2, 4500, 6500, 80, 20, "kotak"],
  [
    "8993175544023",
    "Ultra Milk Strawberry 250ml",
    2,
    4500,
    6500,
    75,
    20,
    "kotak",
  ],
  [
    "8992388130016",
    "Good Day Cappuccino 250ml",
    2,
    4000,
    6000,
    90,
    20,
    "botol",
  ],
  ["8997035600017", "Kopi ABC Susu 250ml", 2, 4000, 6000, 85, 20, "kotak"],
  ["8886008101077", "Le Minerale 600ml", 2, 2500, 4000, 180, 40, "botol"],
  ["8998009010101", "Yakult 65ml", 2, 2000, 3000, 100, 30, "botol"],

  // Mie Instan (3)
  ["8996001010112", "Indomie Goreng", 3, 2200, 3500, 200, 50, "pcs"],
  ["8996001010129", "Indomie Soto", 3, 2200, 3500, 180, 50, "pcs"],
  ["8996001010136", "Indomie Ayam Bawang", 3, 2200, 3500, 170, 50, "pcs"],
  ["8996001010143", "Indomie Kari Ayam", 3, 2200, 3500, 160, 50, "pcs"],
  ["89686010105", "Mie Sedaap Goreng", 3, 2200, 3500, 150, 40, "pcs"],
  ["89686010112", "Mie Sedaap Soto", 3, 2200, 3500, 140, 40, "pcs"],
  ["8998866105017", "Pop Mie Ayam", 3, 4500, 7000, 80, 20, "pcs"],
  ["8998866105024", "Pop Mie Baso", 3, 4500, 7000, 75, 20, "pcs"],
  ["8996001610282", "Sarimi Ayam Bawang", 3, 1800, 3000, 120, 30, "pcs"],

  // Roti & Kue (4)
  ["8996001355160", "Sari Roti Tawar", 4, 10000, 15000, 30, 10, "pcs"],
  ["8996001355177", "Sari Roti Coklat", 4, 5500, 8500, 40, 10, "pcs"],
  ["8996001355184", "Sari Roti Sobek Coklat", 4, 12000, 18000, 25, 8, "pcs"],
  ["8992388133130", "Oreo Original 133g", 4, 6000, 9500, 50, 10, "pcs"],
  ["8992388133147", "Biskuat Energi 120g", 4, 4500, 7000, 60, 15, "pcs"],
  ["8996001355191", "Roma Kelapa 300g", 4, 7000, 10000, 45, 10, "pcs"],
  ["8997035610016", "Good Time Chocochips", 4, 5000, 8000, 55, 10, "pcs"],

  // Beras & Sembako (5)
  ["88880001", "Beras Premium 5kg", 5, 55000, 72000, 30, 10, "karung"],
  ["88880002", "Gula Pasir 1kg", 5, 12000, 16000, 50, 15, "pcs"],
  ["88880003", "Minyak Goreng Bimoli 1L", 5, 15000, 19500, 40, 10, "botol"],
  ["88880004", "Minyak Goreng Tropical 2L", 5, 28000, 36000, 25, 8, "pouch"],
  ["88880005", "Tepung Triga Biru 1kg", 5, 8000, 12000, 35, 10, "pcs"],
  ["88880006", "Garam Kapal 250g", 5, 2000, 4000, 60, 15, "pcs"],
  ["88880007", "Telur Ayam 1kg", 5, 22000, 28000, 30, 10, "kg"],

  // Bumbu Dapur (6)
  ["88990001", "Kecap Manis ABC 135ml", 6, 5000, 8000, 60, 15, "botol"],
  ["88990002", "Kecap Manis Bango 135ml", 6, 5500, 8500, 55, 15, "botol"],
  ["88990003", "Saos Sambal ABC 135ml", 6, 4000, 6500, 65, 15, "botol"],
  ["88990004", "Saos Tomat ABC 135ml", 6, 4000, 6500, 55, 15, "botol"],
  ["88990005", "Royco Ayam 100g", 6, 4500, 7000, 80, 20, "pcs"],
  ["88990006", "Masako Ayam 100g", 6, 4000, 6500, 75, 20, "pcs"],
  ["88990007", "Bawang Goreng 100g", 6, 8000, 12000, 30, 10, "pcs"],

  // Susu & Dairy (7)
  ["89930001", "Susu Bear Brand 189ml", 7, 7000, 10000, 60, 15, "kaleng"],
  ["89930002", "Susu Indomilk Coklat 190ml", 7, 4000, 6500, 70, 15, "kotak"],
  [
    "89930003",
    "Susu Frisian Flag Coklat 225ml",
    7,
    4500,
    7000,
    65,
    15,
    "kotak",
  ],
  [
    "89930004",
    "Susu Kental Manis Frisian Flag 370g",
    7,
    9000,
    13000,
    40,
    10,
    "kaleng",
  ],
  ["89930005", "Yogurt Cimory 250ml", 7, 6000, 9000, 35, 10, "botol"],
  ["89930006", "Keju Kraft Singles 5 lembar", 7, 8000, 12000, 30, 10, "pcs"],

  // Es Krim (8)
  ["89940001", "Magnum Classic", 8, 10000, 15000, 25, 8, "pcs"],
  ["89940002", "Cornetto Disc Vanilla", 8, 5000, 8000, 30, 10, "pcs"],
  ["89940003", "Paddle Pop Rainbow", 8, 3000, 5000, 40, 10, "pcs"],
  ["89940004", "Walls Feast Chocolate", 8, 3500, 5500, 35, 10, "pcs"],
  ["89940005", "Aice Mochi", 8, 2000, 3500, 50, 15, "pcs"],

  // Rokok (9)
  ["89950001", "Gudang Garam Filter 12", 9, 18000, 23000, 100, 20, "bungkus"],
  ["89950002", "Sampoerna Mild 16", 9, 22000, 28500, 90, 20, "bungkus"],
  ["89950003", "Marlboro Filter 20", 9, 30000, 38000, 60, 15, "bungkus"],
  ["89950004", "Djarum Super 12", 9, 16000, 21000, 80, 20, "bungkus"],
  ["89950005", "Surya 12", 9, 15000, 20000, 70, 15, "bungkus"],
  ["89950006", "LA Light 16", 9, 18000, 24000, 75, 15, "bungkus"],

  // Toiletries (10)
  ["89960001", "Lifebuoy Sabun Mandi 100g", 10, 3000, 5000, 80, 20, "pcs"],
  ["89960002", "Sunsilk Shampoo 170ml", 10, 15000, 21000, 40, 10, "botol"],
  ["89960003", "Pepsodent Pasta Gigi 120g", 10, 7000, 11000, 60, 15, "pcs"],
  ["89960004", "Dove Shampoo 160ml", 10, 18000, 25000, 35, 10, "botol"],
  ["89960005", "Clear Men 160ml", 10, 17000, 24000, 30, 10, "botol"],
  ["89960006", "Rexona Deo Roll On 45ml", 10, 12000, 18000, 40, 10, "pcs"],
  ["89960007", "Tissue Paseo 250 sheets", 10, 10000, 15000, 50, 15, "pcs"],
  ["89960008", "Pembalut Charm 10 pcs", 10, 8000, 13000, 40, 10, "pack"],

  // Obat & Vitamin (11)
  ["89970001", "Paracetamol 500mg 10 tab", 11, 3000, 5000, 50, 15, "strip"],
  ["89970002", "Promag 10 tab", 11, 4000, 7000, 45, 15, "strip"],
  ["89970003", "Tolak Angin Cair", 11, 5000, 8000, 60, 15, "sachet"],
  ["89970004", "Hansaplast 10 pcs", 11, 5000, 8500, 40, 10, "box"],
  ["89970005", "Vitamin C 1000 Ener-C", 11, 6000, 9500, 50, 10, "sachet"],
  ["89970006", "Antangin", 11, 2000, 3500, 80, 20, "sachet"],

  // Alat Tulis (12)
  ["89980001", "Pulpen Faster C600", 12, 2000, 3500, 100, 25, "pcs"],
  ["89980002", "Pensil 2B Faber Castell", 12, 2500, 4000, 80, 20, "pcs"],
  ["89980003", "Buku Tulis 38 lembar", 12, 2500, 4500, 60, 15, "pcs"],
  ["89980004", "Penghapus Staedtler", 12, 2000, 3500, 70, 15, "pcs"],
  ["89980005", "Tip-Ex Kenko", 12, 4000, 7000, 40, 10, "pcs"],

  // Perlengkapan Rumah (13)
  ["89990001", "Rinso Anti Noda 800g", 13, 12000, 17000, 35, 10, "pcs"],
  ["89990002", "Molto Pewangi 800ml", 13, 10000, 15000, 30, 10, "pouch"],
  ["89990003", "Sunlight 400ml", 13, 6000, 9500, 50, 15, "botol"],
  ["89990004", "Baygon Spray 600ml", 13, 28000, 38000, 20, 5, "kaleng"],
  ["89990005", "Super Pell 770ml", 13, 8000, 12000, 40, 10, "botol"],
  ["89990006", "Kain Lap Serbaguna", 13, 3000, 5500, 50, 10, "pcs"],

  // Frozen Food (14)
  ["88870001", "Fiesta Nugget 500g", 14, 22000, 32000, 25, 8, "pcs"],
  ["88870002", "So Good Sosis Ayam 375g", 14, 18000, 26000, 30, 8, "pcs"],
  ["88870003", "Bernardi Bakso Sapi 250g", 14, 15000, 22000, 20, 8, "pcs"],
  ["88870004", "Champ Nugget 250g", 14, 14000, 20000, 25, 8, "pcs"],
  ["88870005", "Belfoods Kentang 500g", 14, 16000, 23000, 20, 8, "pcs"],

  // Permen & Coklat (15)
  ["88860001", "Silverqueen Cashew 65g", 15, 8000, 13000, 50, 10, "pcs"],
  ["88860002", "Cadbury Dairy Milk 65g", 15, 8500, 13500, 45, 10, "pcs"],
  ["88860003", "Kit Kat 2F 17g", 15, 3000, 5000, 80, 20, "pcs"],
  ["88860004", "Mentos Roll", 15, 4000, 6500, 60, 15, "pcs"],
  ["88860005", "Kopiko Coffee Candy", 15, 1000, 2000, 150, 30, "pcs"],
  ["88860006", "Relaxa", 15, 1000, 2000, 120, 25, "pcs"],
  ["88860007", "Yupi Gummy", 15, 3000, 5000, 70, 15, "pcs"],
];

const insertProduk = db.prepare(`
  INSERT OR IGNORE INTO produk (barcode, nama, kategori_id, harga_beli, harga_jual, stok, stok_minimum, satuan) 
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);

produkData.forEach((p) =>
  insertProduk.run(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7]),
);
console.log(`✅ ${produkData.length} produk berhasil ditambahkan`);

// ============================================================
// SEED PELANGGAN
// ============================================================
const pelangganData = [
  ["MBR001", "Andi Wijaya", "081234567890", "Jl. Merdeka No. 10", 150],
  ["MBR002", "Dewi Sartika", "082345678901", "Jl. Sudirman No. 25", 320],
  ["MBR003", "Rudi Hartono", "083456789012", "Jl. Gatot Subroto No. 5", 80],
  ["MBR004", "Maya Putri", "084567890123", "Jl. Diponegoro No. 15", 200],
  ["MBR005", "Agus Salim", "085678901234", "Jl. Ahmad Yani No. 30", 50],
];

const insertPelanggan = db.prepare(`
  INSERT OR IGNORE INTO pelanggan (kode_member, nama, telepon, alamat, poin)
  VALUES (?, ?, ?, ?, ?)
`);

pelangganData.forEach((p) => insertPelanggan.run(p[0], p[1], p[2], p[3], p[4]));
console.log(`✅ ${pelangganData.length} pelanggan berhasil ditambahkan`);

// ============================================================
// SEED SUPPLIER
// ============================================================
const supplierData = [
  [
    "PT Indofood Sukses Makmur",
    "02154678900",
    "Jl. Jenderal Sudirman, Jakarta",
    "supply@indofood.co.id",
  ],
  [
    "PT Unilever Indonesia",
    "02154321000",
    "Jl. BSD, Tangerang",
    "order@unilever.co.id",
  ],
  [
    "PT Wings Surya",
    "03154789012",
    "Jl. Rungkut, Surabaya",
    "dist@wings.co.id",
  ],
  [
    "PT Mayora Indah",
    "02154890123",
    "Jl. Daan Mogot, Tangerang",
    "sales@mayora.co.id",
  ],
  [
    "PT Garudafood",
    "02154901234",
    "Jl. Bintaro, Jakarta Selatan",
    "order@garudafood.co.id",
  ],
];

const insertSupplier = db.prepare(`
  INSERT OR IGNORE INTO supplier (nama, telepon, alamat, email)
  VALUES (?, ?, ?, ?)
`);

supplierData.forEach((s) => insertSupplier.run(s[0], s[1], s[2], s[3]));
console.log(`✅ ${supplierData.length} supplier berhasil ditambahkan`);

// ============================================================
// SEED SAMPLE TRANSAKSI
// ============================================================
const today = new Date();
const generateInvoice = (i) => {
  const d = new Date(today);
  d.setDate(d.getDate() - Math.floor(Math.random() * 30));
  const dateStr = d.toISOString().slice(0, 10).replace(/-/g, "");
  return {
    invoice: `INV${dateStr}${String(i).padStart(4, "0")}`,
    date: d.toISOString(),
  };
};

const insertTransaksi = db.prepare(`
  INSERT INTO transaksi (no_invoice, tanggal, user_id, subtotal, diskon_nominal, pajak_nominal, total, bayar, kembalian, metode_bayar)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const insertDetail = db.prepare(`
  INSERT INTO transaksi_detail (transaksi_id, produk_id, barcode, nama_produk, harga_beli, harga_jual, qty, subtotal)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);

const getProduk = db.prepare("SELECT * FROM produk WHERE id = ?");
const methods = ["tunai", "debit", "qris", "ewallet"];

for (let i = 1; i <= 25; i++) {
  const { invoice, date } = generateInvoice(i);
  const numItems = Math.floor(Math.random() * 5) + 1;
  let subtotal = 0;
  const items = [];

  for (let j = 0; j < numItems; j++) {
    const prodId = Math.floor(Math.random() * produkData.length) + 1;
    const prod = getProduk.get(prodId);
    if (!prod) continue;
    const qty = Math.floor(Math.random() * 3) + 1;
    const itemSubtotal = prod.harga_jual * qty;
    subtotal += itemSubtotal;
    items.push({ prodId, prod, qty, itemSubtotal });
  }

  const total = subtotal;
  const bayar = Math.ceil(total / 5000) * 5000;
  const kembalian = bayar - total;
  const metode = methods[Math.floor(Math.random() * methods.length)];

  try {
    const result = insertTransaksi.run(
      invoice,
      date,
      Math.random() > 0.5 ? 1 : 2,
      subtotal,
      0,
      0,
      total,
      bayar,
      kembalian,
      metode,
    );
    const trxId = result.lastInsertRowid;

    items.forEach((item) => {
      insertDetail.run(
        trxId,
        item.prodId,
        item.prod.barcode,
        item.prod.nama,
        item.prod.harga_beli,
        item.prod.harga_jual,
        item.qty,
        item.itemSubtotal,
      );
    });
  } catch (e) {
    // skip duplicate
  }
}

console.log(`✅ Sample transaksi berhasil ditambahkan`);
console.log("\n🎉 Database seeding selesai!");
console.log(`📁 Database file: pos_minimarket.db\n`);
