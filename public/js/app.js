/* ============================================================
   POS MINIMARKET - Main Application JavaScript
   ============================================================ */

const API = "";

// ============================================================
// STATE
// ============================================================
let cart = [];
let currentPage = "kasir";
let produkList = [];
let kategoriList = [];
let selectedPaymentMethod = "tunai";
let produkPageNum = 1;
let transaksiPageNum = 1;
let showStokRendah = false;

// ============================================================
// INIT
// ============================================================
document.addEventListener("DOMContentLoaded", () => {
  loadKategori();
  loadProdukGrid();
  setupNavigation();
  setupKasir();
  setupModals();

  // Check URL hash
  const hash = window.location.hash.replace("#", "");
  if (hash) navigateTo(hash);
});

// ============================================================
// NAVIGATION
// ============================================================
function setupNavigation() {
  document.querySelectorAll(".nav-item").forEach((item) => {
    item.addEventListener("click", (e) => {
      e.preventDefault();
      const page = item.dataset.page;
      navigateTo(page);
    });
  });

  // Sidebar toggle
  const toggle = document.getElementById("sidebarToggle");
  toggle.addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("show");
  });
}

function navigateTo(page) {
  currentPage = page;

  // Update nav
  document
    .querySelectorAll(".nav-item")
    .forEach((n) => n.classList.remove("active"));
  document
    .querySelector(`.nav-item[data-page="${page}"]`)
    ?.classList.add("active");

  // Update pages
  document
    .querySelectorAll(".page")
    .forEach((p) => p.classList.remove("active"));
  document.getElementById(`page-${page}`)?.classList.add("active");

  // Close sidebar on mobile
  document.getElementById("sidebar").classList.remove("show");

  // Load page data
  switch (page) {
    case "dashboard":
      loadDashboard();
      break;
    case "produk":
      loadProdukTable();
      break;
    case "transaksi":
      loadTransaksiTable();
      break;
    case "laporan":
      break;
    case "pelanggan":
      loadPelanggan();
      break;
    case "kasir":
      document.getElementById("searchProduk").focus();
      break;
  }

  window.location.hash = page;
}

// ============================================================
// FORMAT HELPERS
// ============================================================
function formatRupiah(num) {
  return "Rp " + Number(num || 0).toLocaleString("id-ID");
}

function formatDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDateShort(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
}

// ============================================================
// TOAST NOTIFICATION
// ============================================================
function showToast(message, type = "success") {
  const container = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  const icons = {
    success: "check-circle",
    error: "exclamation-circle",
    warning: "exclamation-triangle",
    info: "info-circle",
  };
  toast.innerHTML = `<i class="fas fa-${icons[type] || "info-circle"}"></i> ${message}`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ============================================================
// LOAD KATEGORI
// ============================================================
async function loadKategori() {
  try {
    const res = await fetch(`${API}/api/kategori`);
    kategoriList = await res.json();

    // Populate filters
    const selects = ["filterKategori", "filterKategoriPage", "inputKategori"];
    selects.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const defaultOption =
        id === "inputKategori"
          ? '<option value="">Pilih Kategori</option>'
          : '<option value="">Semua Kategori</option>';
      el.innerHTML =
        defaultOption +
        kategoriList
          .map((k) => `<option value="${k.id}">${k.nama}</option>`)
          .join("");
    });
  } catch (err) {
    console.error("Error loading kategori:", err);
  }
}

// ============================================================
// KASIR - PRODUCT GRID
// ============================================================
async function loadProdukGrid(search = "", kategori = "") {
  try {
    let url = `${API}/api/produk?limit=200`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (kategori) url += `&kategori=${kategori}`;

    const res = await fetch(url);
    const data = await res.json();
    produkList = data.data;

    const grid = document.getElementById("productGrid");
    if (produkList.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-light)">
        <i class="fas fa-search" style="font-size:2rem;opacity:0.3;margin-bottom:10px;display:block"></i>
        Produk tidak ditemukan
      </div>`;
      return;
    }

    grid.innerHTML = produkList
      .map(
        (p) => `
      <div class="product-card" onclick="addToCart(${p.id})" data-id="${p.id}">
        <span class="product-category">${p.kategori_nama || "Umum"}</span>
        <span class="product-name">${p.nama}</span>
        <span class="product-price">${formatRupiah(p.harga_jual)}</span>
        <span class="product-stock ${p.stok <= p.stok_minimum ? "low" : ""}">
          Stok: ${p.stok} ${p.satuan}
        </span>
      </div>
    `,
      )
      .join("");
  } catch (err) {
    console.error("Error loading products:", err);
  }
}

// ============================================================
// KASIR - SETUP
// ============================================================
function setupKasir() {
  // Search
  let searchTimeout;
  document.getElementById("searchProduk").addEventListener("input", (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      loadProdukGrid(
        e.target.value,
        document.getElementById("filterKategori").value,
      );
    }, 300);
  });

  // Enter key on search = scan barcode
  document
    .getElementById("searchProduk")
    .addEventListener("keypress", async (e) => {
      if (e.key === "Enter") {
        const val = e.target.value.trim();
        if (val) {
          try {
            const res = await fetch(`${API}/api/produk/barcode/${val}`);
            if (res.ok) {
              const produk = await res.json();
              addToCart(produk.id, produk);
              e.target.value = "";
              loadProdukGrid();
              return;
            }
          } catch {}
          // If not found by barcode, search normally
          loadProdukGrid(val, document.getElementById("filterKategori").value);
        }
      }
    });

  // Filter kategori
  document.getElementById("filterKategori").addEventListener("change", (e) => {
    loadProdukGrid(
      document.getElementById("searchProduk").value,
      e.target.value,
    );
  });

  // Clear cart
  document.getElementById("btnClearCart").addEventListener("click", () => {
    if (cart.length === 0) return;
    if (confirm("Kosongkan semua item di keranjang?")) {
      cart = [];
      renderCart();
    }
  });

  // Discount
  document
    .getElementById("discountPercent")
    .addEventListener("input", updateCartTotals);

  // Payment method
  document.querySelectorAll(".method-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document
        .querySelectorAll(".method-btn")
        .forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      selectedPaymentMethod = btn.dataset.method;

      const paySection = document.getElementById("paymentInputSection");
      if (selectedPaymentMethod === "tunai") {
        paySection.style.display = "block";
      } else {
        paySection.style.display = "none";
      }
    });
  });

  // Payment amount
  document.getElementById("paymentAmount").addEventListener("input", () => {
    const bayar =
      parseFloat(document.getElementById("paymentAmount").value) || 0;
    const total = getCartTotal();
    const kembalian = bayar - total;
    const display = document.getElementById("kembalianDisplay");
    if (bayar > 0) {
      display.style.display = "block";
      document.getElementById("kembalianAmount").textContent = formatRupiah(
        Math.max(0, kembalian),
      );
      document.getElementById("kembalianAmount").style.color =
        kembalian >= 0 ? "var(--success-dark)" : "var(--danger)";
    } else {
      display.style.display = "none";
    }
  });

  // Pay button
  document.getElementById("btnPay").addEventListener("click", processPayment);

  // Laporan filter
  document
    .getElementById("btnFilterLaporan")
    ?.addEventListener("click", loadLaporan);

  // Set default dates for laporan
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .slice(0, 10);
  const today = now.toISOString().slice(0, 10);
  const laporanDari = document.getElementById("laporanDari");
  const laporanSampai = document.getElementById("laporanSampai");
  if (laporanDari) laporanDari.value = firstDay;
  if (laporanSampai) laporanSampai.value = today;
}

// ============================================================
// CART MANAGEMENT
// ============================================================
function addToCart(produkId, produkData = null) {
  const produk = produkData || produkList.find((p) => p.id === produkId);
  if (!produk) return;

  if (produk.stok <= 0) {
    showToast("Stok produk habis!", "error");
    return;
  }

  const existing = cart.find((c) => c.produk_id === produkId);
  if (existing) {
    if (existing.qty >= produk.stok) {
      showToast("Stok tidak mencukupi!", "warning");
      return;
    }
    existing.qty++;
    existing.subtotal = existing.qty * existing.harga_jual;
  } else {
    cart.push({
      produk_id: produk.id,
      nama: produk.nama,
      harga_jual: produk.harga_jual,
      harga_beli: produk.harga_beli,
      stok: produk.stok,
      qty: 1,
      subtotal: produk.harga_jual,
    });
  }

  renderCart();
  showToast(`${produk.nama} ditambahkan`, "success");
}

function updateCartQty(produkId, delta) {
  const item = cart.find((c) => c.produk_id === produkId);
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter((c) => c.produk_id !== produkId);
  } else if (item.qty > item.stok) {
    showToast("Stok tidak mencukupi!", "warning");
    item.qty = item.stok;
  }
  item.subtotal = item.qty * item.harga_jual;
  renderCart();
}

function removeFromCart(produkId) {
  cart = cart.filter((c) => c.produk_id !== produkId);
  renderCart();
}

function renderCart() {
  const container = document.getElementById("cartItems");

  if (cart.length === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <i class="fas fa-shopping-basket"></i>
        <p>Keranjang masih kosong</p>
        <small>Scan barcode atau klik produk</small>
      </div>`;
    updateCartTotals();
    updateQuickPayButtons(0);
    return;
  }

  container.innerHTML = cart
    .map(
      (item) => `
    <div class="cart-item">
      <div class="cart-item-info">
        <div class="cart-item-name">${item.nama}</div>
        <div class="cart-item-price">${formatRupiah(item.harga_jual)}</div>
      </div>
      <div class="cart-item-qty">
        <button onclick="updateCartQty(${item.produk_id}, -1)">-</button>
        <span>${item.qty}</span>
        <button onclick="updateCartQty(${item.produk_id}, 1)">+</button>
      </div>
      <div class="cart-item-subtotal">${formatRupiah(item.subtotal)}</div>
      <button class="cart-item-remove" onclick="removeFromCart(${item.produk_id})">
        <i class="fas fa-times"></i>
      </button>
    </div>
  `,
    )
    .join("");

  updateCartTotals();
}

function getCartTotal() {
  const subtotal = cart.reduce((sum, item) => sum + item.subtotal, 0);
  const discountPct =
    parseFloat(document.getElementById("discountPercent").value) || 0;
  const discount = (subtotal * discountPct) / 100;
  return subtotal - discount;
}

function updateCartTotals() {
  const subtotal = cart.reduce((sum, item) => sum + item.subtotal, 0);
  const discountPct =
    parseFloat(document.getElementById("discountPercent").value) || 0;
  const discount = (subtotal * discountPct) / 100;
  const total = subtotal - discount;

  document.getElementById("cartSubtotal").textContent = formatRupiah(subtotal);
  document.getElementById("cartDiscount").textContent =
    `- ${formatRupiah(discount)}`;
  document.getElementById("cartTotal").textContent = formatRupiah(total);

  updateQuickPayButtons(total);
}

function updateQuickPayButtons(total) {
  const container = document.getElementById("quickPayButtons");
  if (total <= 0) {
    container.innerHTML = "";
    return;
  }

  const amounts = [];
  const rounded = Math.ceil(total / 1000) * 1000;
  amounts.push(rounded);

  const steps = [5000, 10000, 20000, 50000, 100000];
  steps.forEach((step) => {
    const val = Math.ceil(total / step) * step;
    if (val > total && !amounts.includes(val)) amounts.push(val);
  });

  // Sort and take first 6
  const unique = [...new Set(amounts)].sort((a, b) => a - b).slice(0, 6);

  container.innerHTML = unique
    .map(
      (a) =>
        `<button class="quick-pay-btn" onclick="document.getElementById('paymentAmount').value=${a};document.getElementById('paymentAmount').dispatchEvent(new Event('input'))">${formatRupiah(a)}</button>`,
    )
    .join("");
}

// ============================================================
// PROCESS PAYMENT
// ============================================================
async function processPayment() {
  if (cart.length === 0) {
    showToast("Keranjang masih kosong!", "error");
    return;
  }

  const total = getCartTotal();
  let bayar = total;

  if (selectedPaymentMethod === "tunai") {
    bayar = parseFloat(document.getElementById("paymentAmount").value) || 0;
    if (bayar < total) {
      showToast("Jumlah pembayaran kurang!", "error");
      return;
    }
  }

  try {
    const res = await fetch(`${API}/api/transaksi`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: cart.map((c) => ({ produk_id: c.produk_id, qty: c.qty })),
        bayar: bayar,
        metode_bayar: selectedPaymentMethod,
        diskon_persen:
          parseFloat(document.getElementById("discountPercent").value) || 0,
        user_id: 1,
      }),
    });

    const result = await res.json();
    if (!res.ok) {
      showToast(result.error || "Gagal memproses transaksi", "error");
      return;
    }

    // Show receipt
    showReceipt(result, cart);
    showToast("Transaksi berhasil!", "success");

    // Reset
    cart = [];
    renderCart();
    document.getElementById("paymentAmount").value = "";
    document.getElementById("discountPercent").value = "0";
    document.getElementById("kembalianDisplay").style.display = "none";
    loadProdukGrid();
  } catch (err) {
    showToast("Error: " + err.message, "error");
  }
}

// ============================================================
// RECEIPT
// ============================================================
function showReceipt(trx, items) {
  const now = new Date();
  const receiptHTML = `
    <div class="receipt-header">
      <h3>MiniMart POS</h3>
      <p>Jl. Contoh Alamat No. 123<br>Telp: (021) 1234567</p>
    </div>
    <div class="receipt-info">
      <div>No: ${trx.no_invoice}</div>
      <div>Tgl: ${now.toLocaleDateString("id-ID")} ${now.toLocaleTimeString("id-ID")}</div>
      <div>Kasir: Administrator</div>
      <div>Bayar: ${trx.metode_bayar.toUpperCase()}</div>
    </div>
    <div class="receipt-items">
      ${items
        .map(
          (item) => `
        <div class="receipt-item">
          <span class="item-name">${item.nama}</span>
        </div>
        <div class="receipt-item">
          <span>&nbsp;&nbsp;${item.qty} x ${formatRupiah(item.harga_jual)}</span>
          <span>${formatRupiah(item.subtotal)}</span>
        </div>
      `,
        )
        .join("")}
    </div>
    <div class="receipt-totals">
      <div class="receipt-row"><span>Subtotal</span><span>${formatRupiah(trx.subtotal)}</span></div>
      ${trx.diskon_nominal > 0 ? `<div class="receipt-row"><span>Diskon (${trx.diskon_persen}%)</span><span>-${formatRupiah(trx.diskon_nominal)}</span></div>` : ""}
      <div class="receipt-row receipt-total"><span>TOTAL</span><span>${formatRupiah(trx.total)}</span></div>
      <div class="receipt-row"><span>Bayar</span><span>${formatRupiah(trx.bayar)}</span></div>
      <div class="receipt-row"><span>Kembali</span><span>${formatRupiah(trx.kembalian)}</span></div>
    </div>
    <div class="receipt-footer">
      <p>Terima kasih atas kunjungan Anda!</p>
      <p>Barang yang sudah dibeli tidak dapat dikembalikan</p>
    </div>
  `;

  document.getElementById("receiptContent").innerHTML = receiptHTML;
  document.getElementById("modalReceiptOverlay").classList.add("show");
}

// ============================================================
// DASHBOARD
// ============================================================
async function loadDashboard() {
  try {
    const res = await fetch(`${API}/api/dashboard`);
    const data = await res.json();

    // Stats cards
    document.getElementById("statsGrid").innerHTML = `
      <div class="stat-card">
        <div class="stat-icon blue"><i class="fas fa-shopping-cart"></i></div>
        <div class="stat-info">
          <h4>Penjualan Hari Ini</h4>
          <div class="stat-value">${formatRupiah(data.penjualanHariIni.total)}</div>
          <div class="stat-sub">${data.penjualanHariIni.jumlah} transaksi</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green"><i class="fas fa-chart-line"></i></div>
        <div class="stat-info">
          <h4>Penjualan Bulan Ini</h4>
          <div class="stat-value">${formatRupiah(data.penjualanBulan.total)}</div>
          <div class="stat-sub">${data.penjualanBulan.jumlah} transaksi</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon purple"><i class="fas fa-box"></i></div>
        <div class="stat-info">
          <h4>Total Produk Aktif</h4>
          <div class="stat-value">${data.totalProduk}</div>
          <div class="stat-sub">produk terdaftar</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon ${data.stokRendah > 0 ? "red" : "cyan"}"><i class="fas fa-exclamation-triangle"></i></div>
        <div class="stat-info">
          <h4>Stok Rendah</h4>
          <div class="stat-value">${data.stokRendah}</div>
          <div class="stat-sub">produk perlu restock</div>
        </div>
      </div>
    `;

    // Chart - Penjualan Harian (bar chart)
    if (data.penjualanPerHari.length > 0) {
      const maxVal = Math.max(...data.penjualanPerHari.map((d) => d.total));
      document.getElementById("chartPenjualanHarian").innerHTML = `
        <div class="daily-chart">
          ${data.penjualanPerHari
            .map((d) => {
              const height = maxVal > 0 ? (d.total / maxVal) * 100 : 0;
              return `<div class="daily-bar" style="height:${Math.max(height, 3)}%">
              <div class="bar-tooltip">${formatRupiah(d.total)} (${d.jumlah} trx)</div>
              <div class="bar-date">${formatDateShort(d.tanggal)}</div>
            </div>`;
            })
            .join("")}
        </div>
      `;
    } else {
      document.getElementById("chartPenjualanHarian").innerHTML =
        '<p style="text-align:center;color:var(--text-light);padding:40px">Belum ada data penjualan</p>';
    }

    // Chart - Produk Terlaris
    if (data.produkTerlaris.length > 0) {
      const maxQty = Math.max(...data.produkTerlaris.map((p) => p.total_qty));
      const colors = [
        "#3b82f6",
        "#22c55e",
        "#f59e0b",
        "#ef4444",
        "#8b5cf6",
        "#06b6d4",
        "#ec4899",
        "#14b8a6",
        "#f97316",
        "#6366f1",
      ];
      document.getElementById("chartProdukTerlaris").innerHTML = `
        <div class="chart-bar-container">
          ${data.produkTerlaris
            .map((p, i) => {
              const width = maxQty > 0 ? (p.total_qty / maxQty) * 100 : 0;
              return `<div class="chart-bar-item">
              <span class="chart-bar-label" title="${p.nama}">${p.nama}</span>
              <div class="chart-bar-track">
                <div class="chart-bar-fill" style="width:${Math.max(width, 5)}%;background:${colors[i % colors.length]}">${p.total_qty}</div>
              </div>
              <span class="chart-bar-value">${formatRupiah(p.total_penjualan)}</span>
            </div>`;
            })
            .join("")}
        </div>
      `;
    } else {
      document.getElementById("chartProdukTerlaris").innerHTML =
        '<p style="text-align:center;color:var(--text-light);padding:40px">Belum ada data</p>';
    }

    // Chart - Kategori
    if (data.penjualanPerKategori.length > 0) {
      const maxKat = Math.max(...data.penjualanPerKategori.map((k) => k.total));
      const colors2 = [
        "#2563eb",
        "#16a34a",
        "#d97706",
        "#dc2626",
        "#7c3aed",
        "#0891b2",
        "#db2777",
        "#0d9488",
        "#ea580c",
        "#4f46e5",
      ];
      document.getElementById("chartKategori").innerHTML = `
        <div class="chart-bar-container">
          ${data.penjualanPerKategori
            .map((k, i) => {
              const width = maxKat > 0 ? (k.total / maxKat) * 100 : 0;
              return `<div class="chart-bar-item">
              <span class="chart-bar-label" title="${k.kategori}">${k.kategori}</span>
              <div class="chart-bar-track">
                <div class="chart-bar-fill" style="width:${Math.max(width, 5)}%;background:${colors2[i % colors2.length]}"></div>
              </div>
              <span class="chart-bar-value">${formatRupiah(k.total)}</span>
            </div>`;
            })
            .join("")}
        </div>
      `;
    } else {
      document.getElementById("chartKategori").innerHTML =
        '<p style="text-align:center;color:var(--text-light);padding:40px">Belum ada data</p>';
    }

    // Chart - Metode Bayar
    if (data.metodeBayar.length > 0) {
      document.getElementById("chartMetodeBayar").innerHTML = `
        <div class="method-card-grid">
          ${data.metodeBayar
            .map(
              (m) => `
            <div class="method-stat-card">
              <div class="method-name">${m.metode_bayar}</div>
              <div class="method-count">${m.jumlah} trx</div>
              <div class="method-total">${formatRupiah(m.total)}</div>
            </div>
          `,
            )
            .join("")}
        </div>
      `;
    } else {
      document.getElementById("chartMetodeBayar").innerHTML =
        '<p style="text-align:center;color:var(--text-light);padding:40px">Belum ada data</p>';
    }
  } catch (err) {
    console.error("Error loading dashboard:", err);
    showToast("Gagal memuat dashboard", "error");
  }
}

// ============================================================
// PRODUK TABLE
// ============================================================
async function loadProdukTable(page = 1) {
  try {
    produkPageNum = page;
    const search = document.getElementById("searchProdukPage")?.value || "";
    const kategori = document.getElementById("filterKategoriPage")?.value || "";

    let url = `${API}/api/produk?page=${page}&limit=20`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (kategori) url += `&kategori=${kategori}`;
    if (showStokRendah) url += `&stok_rendah=1`;

    const res = await fetch(url);
    const data = await res.json();

    const tbody = document.getElementById("produkTableBody");
    tbody.innerHTML = data.data
      .map(
        (p, i) => `
      <tr>
        <td>${(page - 1) * 20 + i + 1}</td>
        <td><code>${p.barcode || "-"}</code></td>
        <td><strong>${p.nama}</strong></td>
        <td>${p.kategori_nama || "-"}</td>
        <td class="text-right">${formatRupiah(p.harga_beli)}</td>
        <td class="text-right">${formatRupiah(p.harga_jual)}</td>
        <td class="text-right">
          <span class="${p.stok <= p.stok_minimum ? "badge badge-danger" : ""}">${p.stok}</span>
        </td>
        <td>${p.satuan}</td>
        <td>
          <button class="btn btn-primary btn-sm" onclick="editProduk(${p.id})"><i class="fas fa-edit"></i></button>
          <button class="btn btn-danger btn-sm" onclick="deleteProduk(${p.id}, '${p.nama}')"><i class="fas fa-trash"></i></button>
        </td>
      </tr>
    `,
      )
      .join("");

    // Pagination
    const totalPages = Math.ceil(data.total / 20);
    renderPagination("produkPagination", totalPages, page, (p) =>
      loadProdukTable(p),
    );

    // Setup search/filter events
    setupProdukFilters();
  } catch (err) {
    console.error("Error loading products:", err);
  }
}

function setupProdukFilters() {
  const searchInput = document.getElementById("searchProdukPage");
  const kategoriSelect = document.getElementById("filterKategoriPage");

  // Remove old listeners by cloning
  const newSearch = searchInput.cloneNode(true);
  searchInput.parentNode.replaceChild(newSearch, searchInput);
  const newKategori = kategoriSelect.cloneNode(true);
  kategoriSelect.parentNode.replaceChild(newKategori, kategoriSelect);

  let timeout;
  newSearch.addEventListener("input", () => {
    clearTimeout(timeout);
    timeout = setTimeout(() => loadProdukTable(1), 300);
  });
  newKategori.addEventListener("change", () => loadProdukTable(1));

  // Stok rendah button
  const btn = document.getElementById("btnStokRendah");
  btn.onclick = () => {
    showStokRendah = !showStokRendah;
    btn.classList.toggle("active");
    btn.style.background = showStokRendah ? "#dc2626" : "";
    loadProdukTable(1);
  };
}

function renderPagination(containerId, totalPages, currentPage, callback) {
  const container = document.getElementById(containerId);
  if (totalPages <= 1) {
    container.innerHTML = "";
    return;
  }

  let html = "";
  if (currentPage > 1)
    html += `<button onclick="void(0)" data-page="${currentPage - 1}">&laquo;</button>`;

  for (let i = 1; i <= totalPages; i++) {
    if (
      i === 1 ||
      i === totalPages ||
      (i >= currentPage - 2 && i <= currentPage + 2)
    ) {
      html += `<button class="${i === currentPage ? "active" : ""}" data-page="${i}">${i}</button>`;
    } else if (i === currentPage - 3 || i === currentPage + 3) {
      html += `<button disabled>...</button>`;
    }
  }

  if (currentPage < totalPages)
    html += `<button data-page="${currentPage + 1}">&raquo;</button>`;

  container.innerHTML = html;
  container.querySelectorAll("button[data-page]").forEach((btn) => {
    btn.addEventListener("click", () => callback(parseInt(btn.dataset.page)));
  });
}

// ============================================================
// PRODUK CRUD
// ============================================================
async function editProduk(id) {
  try {
    const res = await fetch(`${API}/api/produk/${id}`);
    const p = await res.json();

    document.getElementById("modalTitle").textContent = "Edit Produk";
    document.getElementById("produkId").value = p.id;
    document.getElementById("inputBarcode").value = p.barcode || "";
    document.getElementById("inputNamaProduk").value = p.nama;
    document.getElementById("inputKategori").value = p.kategori_id || "";
    document.getElementById("inputSatuan").value = p.satuan;
    document.getElementById("inputHargaBeli").value = p.harga_beli;
    document.getElementById("inputHargaJual").value = p.harga_jual;
    document.getElementById("inputStok").value = p.stok;
    document.getElementById("inputStokMin").value = p.stok_minimum;

    document.getElementById("modalOverlay").classList.add("show");
  } catch (err) {
    showToast("Gagal memuat data produk", "error");
  }
}

async function deleteProduk(id, nama) {
  if (!confirm(`Hapus produk "${nama}"?`)) return;
  try {
    await fetch(`${API}/api/produk/${id}`, { method: "DELETE" });
    showToast("Produk berhasil dihapus", "success");
    loadProdukTable(produkPageNum);
    loadProdukGrid();
  } catch (err) {
    showToast("Gagal menghapus produk", "error");
  }
}

// ============================================================
// TRANSAKSI TABLE
// ============================================================
async function loadTransaksiTable(page = 1) {
  try {
    transaksiPageNum = page;
    const search = document.getElementById("searchTransaksi")?.value || "";
    const dari = document.getElementById("filterDari")?.value || "";
    const sampai = document.getElementById("filterSampai")?.value || "";
    const status = document.getElementById("filterStatus")?.value || "";

    let url = `${API}/api/transaksi?page=${page}&limit=20`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (dari) url += `&dari=${dari}`;
    if (sampai) url += `&sampai=${sampai}`;
    if (status) url += `&status=${status}`;

    const res = await fetch(url);
    const data = await res.json();

    const tbody = document.getElementById("transaksiTableBody");
    tbody.innerHTML = data.data
      .map(
        (t, i) => `
      <tr>
        <td>${(page - 1) * 20 + i + 1}</td>
        <td><strong>${t.no_invoice}</strong></td>
        <td>${formatDate(t.tanggal)}</td>
        <td>${t.kasir_nama || "-"}</td>
        <td class="text-right"><strong>${formatRupiah(t.total)}</strong></td>
        <td><span class="badge badge-info">${t.metode_bayar}</span></td>
        <td><span class="badge ${t.status === "selesai" ? "badge-success" : "badge-danger"}">${t.status}</span></td>
        <td>
          <button class="btn btn-primary btn-sm" onclick="viewTransaksi(${t.id})"><i class="fas fa-eye"></i></button>
          ${t.status === "selesai" ? `<button class="btn btn-danger btn-sm" onclick="batalTransaksi(${t.id})"><i class="fas fa-ban"></i></button>` : ""}
        </td>
      </tr>
    `,
      )
      .join("");

    const totalPages = Math.ceil(data.total / 20);
    renderPagination("transaksiPagination", totalPages, page, (p) =>
      loadTransaksiTable(p),
    );

    // Filter button
    document.getElementById("btnFilterTransaksi").onclick = () =>
      loadTransaksiTable(1);
  } catch (err) {
    console.error("Error loading transaksi:", err);
  }
}

async function viewTransaksi(id) {
  try {
    const res = await fetch(`${API}/api/transaksi/${id}`);
    const t = await res.json();

    document.getElementById("transaksiDetailContent").innerHTML = `
      <div class="trx-detail-header">
        <div class="trx-detail-group"><span>No. Invoice</span><strong>${t.no_invoice}</strong></div>
        <div class="trx-detail-group"><span>Tanggal</span><strong>${formatDate(t.tanggal)}</strong></div>
        <div class="trx-detail-group"><span>Kasir</span><strong>${t.kasir_nama || "-"}</strong></div>
        <div class="trx-detail-group"><span>Status</span><strong><span class="badge ${t.status === "selesai" ? "badge-success" : "badge-danger"}">${t.status}</span></strong></div>
        <div class="trx-detail-group"><span>Metode Bayar</span><strong>${t.metode_bayar}</strong></div>
        <div class="trx-detail-group"><span>Pelanggan</span><strong>${t.pelanggan_nama || "Umum"}</strong></div>
      </div>
      <table class="trx-items-table">
        <thead><tr><th>Produk</th><th>Harga</th><th>Qty</th><th>Subtotal</th></tr></thead>
        <tbody>
          ${t.items
            .map(
              (item) => `
            <tr>
              <td>${item.nama_produk}</td>
              <td>${formatRupiah(item.harga_jual)}</td>
              <td>${item.qty}</td>
              <td>${formatRupiah(item.subtotal)}</td>
            </tr>
          `,
            )
            .join("")}
        </tbody>
      </table>
      <table class="trx-summary-table">
        <tr><td>Subtotal</td><td style="text-align:right">${formatRupiah(t.subtotal)}</td></tr>
        ${t.diskon_nominal > 0 ? `<tr><td>Diskon (${t.diskon_persen}%)</td><td style="text-align:right">-${formatRupiah(t.diskon_nominal)}</td></tr>` : ""}
        <tr class="total-row"><td>TOTAL</td><td style="text-align:right">${formatRupiah(t.total)}</td></tr>
        <tr><td>Bayar</td><td style="text-align:right">${formatRupiah(t.bayar)}</td></tr>
        <tr><td>Kembalian</td><td style="text-align:right">${formatRupiah(t.kembalian)}</td></tr>
      </table>
    `;

    document
      .getElementById("modalTransaksiDetailOverlay")
      .classList.add("show");
  } catch (err) {
    showToast("Gagal memuat detail transaksi", "error");
  }
}

async function batalTransaksi(id) {
  if (!confirm("Batalkan transaksi ini? Stok akan dikembalikan.")) return;
  try {
    const res = await fetch(`${API}/api/transaksi/${id}/batal`, {
      method: "PUT",
    });
    const result = await res.json();
    if (res.ok) {
      showToast("Transaksi berhasil dibatalkan", "success");
      loadTransaksiTable(transaksiPageNum);
    } else {
      showToast(result.error, "error");
    }
  } catch (err) {
    showToast("Gagal membatalkan transaksi", "error");
  }
}

// ============================================================
// LAPORAN
// ============================================================
async function loadLaporan() {
  try {
    const dari = document.getElementById("laporanDari").value;
    const sampai = document.getElementById("laporanSampai").value;

    let url = `${API}/api/laporan/penjualan?`;
    if (dari) url += `dari=${dari}&`;
    if (sampai) url += `sampai=${sampai}&`;

    const res = await fetch(url);
    const data = await res.json();

    // Also get laba
    let labaUrl = `${API}/api/laporan/laba?`;
    if (dari) labaUrl += `dari=${dari}&`;
    if (sampai) labaUrl += `sampai=${sampai}&`;
    const labaRes = await fetch(labaUrl);
    const labaData = await labaRes.json();

    // Summary
    document.getElementById("laporanSummary").innerHTML = `
      <div class="laporan-card">
        <h4>Total Transaksi</h4>
        <div class="laporan-value">${data.ringkasan.total_transaksi}</div>
      </div>
      <div class="laporan-card">
        <h4>Total Penjualan</h4>
        <div class="laporan-value">${formatRupiah(data.ringkasan.total_penjualan)}</div>
      </div>
      <div class="laporan-card">
        <h4>Total Diskon</h4>
        <div class="laporan-value">${formatRupiah(data.ringkasan.total_diskon)}</div>
      </div>
      <div class="laporan-card">
        <h4>Pendapatan Bersih</h4>
        <div class="laporan-value">${formatRupiah(data.ringkasan.total_bersih)}</div>
      </div>
      <div class="laporan-card">
        <h4>Rata-rata / Transaksi</h4>
        <div class="laporan-value">${formatRupiah(data.ringkasan.rata_rata)}</div>
      </div>
      <div class="laporan-card">
        <h4>Laba Kotor</h4>
        <div class="laporan-value" style="color:var(--success)">${formatRupiah(labaData.laba_kotor || 0)}</div>
      </div>
    `;

    // Detail per produk
    document.getElementById("laporanProdukBody").innerHTML = data.perProduk
      .map(
        (p, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${p.nama_produk}</td>
        <td class="text-right">${p.total_qty}</td>
        <td class="text-right">${formatRupiah(p.total_penjualan)}</td>
        <td class="text-right" style="color:var(--success);font-weight:600">${formatRupiah(p.laba_kotor)}</td>
      </tr>
    `,
      )
      .join("");
  } catch (err) {
    showToast("Gagal memuat laporan", "error");
  }
}

// ============================================================
// PELANGGAN
// ============================================================
async function loadPelanggan() {
  try {
    const res = await fetch(`${API}/api/pelanggan`);
    const data = await res.json();

    document.getElementById("pelangganTableBody").innerHTML = data
      .map(
        (p, i) => `
      <tr>
        <td>${i + 1}</td>
        <td><strong>${p.kode_member}</strong></td>
        <td>${p.nama}</td>
        <td>${p.telepon || "-"}</td>
        <td>${p.alamat || "-"}</td>
        <td><span class="badge badge-success">${p.poin}</span></td>
      </tr>
    `,
      )
      .join("");
  } catch (err) {
    console.error("Error loading pelanggan:", err);
  }
}

// ============================================================
// MODALS SETUP
// ============================================================
function setupModals() {
  // Produk modal
  document.getElementById("btnTambahProduk").addEventListener("click", () => {
    document.getElementById("modalTitle").textContent = "Tambah Produk Baru";
    document.getElementById("formProduk").reset();
    document.getElementById("produkId").value = "";
    document.getElementById("modalOverlay").classList.add("show");
  });

  document.getElementById("modalClose").addEventListener("click", () => {
    document.getElementById("modalOverlay").classList.remove("show");
  });

  document.getElementById("btnCancelProduk").addEventListener("click", () => {
    document.getElementById("modalOverlay").classList.remove("show");
  });

  // Form produk submit
  document
    .getElementById("formProduk")
    .addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = document.getElementById("produkId").value;
      const payload = {
        barcode: document.getElementById("inputBarcode").value,
        nama: document.getElementById("inputNamaProduk").value,
        kategori_id: document.getElementById("inputKategori").value || null,
        harga_beli:
          parseFloat(document.getElementById("inputHargaBeli").value) || 0,
        harga_jual: parseFloat(document.getElementById("inputHargaJual").value),
        stok: parseInt(document.getElementById("inputStok").value) || 0,
        stok_minimum:
          parseInt(document.getElementById("inputStokMin").value) || 5,
        satuan: document.getElementById("inputSatuan").value || "pcs",
      };

      try {
        const url = id ? `${API}/api/produk/${id}` : `${API}/api/produk`;
        const method = id ? "PUT" : "POST";
        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          showToast(
            id ? "Produk berhasil diupdate" : "Produk berhasil ditambahkan",
            "success",
          );
          document.getElementById("modalOverlay").classList.remove("show");
          loadProdukTable(produkPageNum);
          loadProdukGrid();
        } else {
          const err = await res.json();
          showToast(err.error || "Gagal menyimpan", "error");
        }
      } catch (err) {
        showToast("Error: " + err.message, "error");
      }
    });

  // Pelanggan modal
  document
    .getElementById("btnTambahPelanggan")
    .addEventListener("click", () => {
      document.getElementById("formPelanggan").reset();
      document.getElementById("modalPelangganOverlay").classList.add("show");
    });

  document
    .getElementById("modalPelangganClose")
    .addEventListener("click", () => {
      document.getElementById("modalPelangganOverlay").classList.remove("show");
    });

  document
    .getElementById("btnCancelPelanggan")
    .addEventListener("click", () => {
      document.getElementById("modalPelangganOverlay").classList.remove("show");
    });

  document
    .getElementById("formPelanggan")
    .addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const res = await fetch(`${API}/api/pelanggan`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kode_member: document.getElementById("inputKodeMember").value,
            nama: document.getElementById("inputNamaPelanggan").value,
            telepon: document.getElementById("inputTeleponPelanggan").value,
            alamat: document.getElementById("inputAlamatPelanggan").value,
          }),
        });
        if (res.ok) {
          showToast("Pelanggan berhasil ditambahkan", "success");
          document
            .getElementById("modalPelangganOverlay")
            .classList.remove("show");
          loadPelanggan();
        }
      } catch (err) {
        showToast("Gagal menambah pelanggan", "error");
      }
    });

  // Receipt modal
  document.getElementById("modalReceiptClose").addEventListener("click", () => {
    document.getElementById("modalReceiptOverlay").classList.remove("show");
  });

  document.getElementById("btnNewTransaction").addEventListener("click", () => {
    document.getElementById("modalReceiptOverlay").classList.remove("show");
    document.getElementById("searchProduk").focus();
  });

  document.getElementById("btnPrintReceipt").addEventListener("click", () => {
    window.print();
  });

  // Transaksi detail modal
  document
    .getElementById("modalTransaksiDetailClose")
    .addEventListener("click", () => {
      document
        .getElementById("modalTransaksiDetailOverlay")
        .classList.remove("show");
    });

  // Close modals on overlay click
  document.querySelectorAll(".modal-overlay").forEach((overlay) => {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) overlay.classList.remove("show");
    });
  });

  // Keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document
        .querySelectorAll(".modal-overlay")
        .forEach((o) => o.classList.remove("show"));
    }
    // F2 = focus search
    if (e.key === "F2") {
      e.preventDefault();
      document.getElementById("searchProduk")?.focus();
    }
    // F9 = process payment
    if (e.key === "F9") {
      e.preventDefault();
      processPayment();
    }
  });
}
