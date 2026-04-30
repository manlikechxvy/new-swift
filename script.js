
// ═══════════════════════════════════════════════════════════════
//  UTILITIES
// ═══════════════════════════════════════════════════════════════

function formatPrice(n) {
  return "₦" + Number(n).toLocaleString();
}

function uuid() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : "_" + Math.random().toString(36).slice(2, 11);
}

async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + "swiftcharge_salt_2024");
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

function sanitizeUser(user) {
  const { password, passwordHash, ...safe } = user;
  return safe;
}

function byId(id) { return document.getElementById(id); }

function showToast(msg) {
  let t = byId("toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.className = "toast show";
  clearTimeout(t._timer);
  t._timer = setTimeout(() => { t.className = "toast"; }, 3000);
}

// ═══════════════════════════════════════════════════════════════
//  BACKEND ABSTRACTION LAYER
// ═══════════════════════════════════════════════════════════════

const db = {
  async getProducts() { return PRODUCTS; },

  async saveOrder(order) {
    const orders = this._loadOrders();
    orders.unshift(order);
    localStorage.setItem("sc_orders", JSON.stringify(orders));
    return order;
  },
  async getOrders(userEmail) {
    const orders = this._loadOrders();
    return userEmail ? orders.filter(o => o.userEmail === userEmail) : orders;
  },
  _loadOrders() {
    return JSON.parse(localStorage.getItem("sc_orders") || "[]");
  },

  async register(name, email, password, phone) {
    const users = this._loadUsers();
    if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
      throw new Error("An account with this email already exists.");
    }
    const hashed = await hashPassword(password);
    const user = {
      id: uuid(), name, email: email.toLowerCase(),
      passwordHash: hashed, phone, role: "customer",
      createdAt: new Date().toISOString()
    };
    users.push(user);
    localStorage.setItem("sc_users", JSON.stringify(users));
    return sanitizeUser(user);
  },

  async login(email, password) {
    const users = this._loadUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) throw new Error("No account found with that email.");
    const hashed = await hashPassword(password);
    const match = user.passwordHash ? user.passwordHash === hashed : user.password === password;
    if (!match) throw new Error("Incorrect password. Please try again.");
    if (!user.passwordHash) {
      user.passwordHash = hashed;
      delete user.password;
      const all = this._loadUsers();
      const idx = all.findIndex(u => u.id === user.id);
      if (idx !== -1) { all[idx] = user; localStorage.setItem("sc_users", JSON.stringify(all)); }
    }
    return sanitizeUser(user);
  },

  async getAdminUsers() { return this._loadUsers().map(sanitizeUser); },

  _loadUsers() {
    return JSON.parse(localStorage.getItem("sc_users") || localStorage.getItem("users") || "[]");
  },

  async addProduct(product) {
    const custom = this._loadCustom();
    const p = { ...product, id: uuid(), createdAt: new Date().toISOString(), custom: true };
    custom.push(p);
    localStorage.setItem("sc_custom_products", JSON.stringify(custom));
    return p;
  },
  async updateProduct(id, updates) {
    const custom = this._loadCustom();
    const idx = custom.findIndex(p => p.id === id);
    if (idx !== -1) { custom[idx] = { ...custom[idx], ...updates }; localStorage.setItem("sc_custom_products", JSON.stringify(custom)); }
  },
  async deleteProduct(id) {
    localStorage.setItem("sc_custom_products", JSON.stringify(this._loadCustom().filter(p => p.id !== id)));
  },
  getCustomProducts() { return this._loadCustom(); },
  _loadCustom() { return JSON.parse(localStorage.getItem("sc_custom_products") || "[]"); },

  async updateOrderStatus(orderId, status) {
    const orders = this._loadOrders();
    const o = orders.find(o => o.id === orderId);
    if (o) { o.status = status; localStorage.setItem("sc_orders", JSON.stringify(orders)); }
  }
};

// ═══════════════════════════════════════════════════════════════
//  PRODUCT CATALOGUE
// ═══════════════════════════════════════════════════════════════

const PRODUCTS = [
  { id: "pb-oraimo-20000",       name: "Oraimo Power Bank 20,000mAh",                  category: "powerbank",         price: 28999,  img: "images/oraimo_powerbank2.jpg",      description: "Slim dual-output power bank with fast charging." },
  { id: "earbuds-havit-i96",     name: "HAVIT-i96 True Wireless Earbuds",              category: "earbuds",           price: 33000,  img: "images/HAVIT-i96-True-Earbuds.png", description: "True wireless stereo earbuds with touch controls and charging case." },
  { id: "ear-piece-samsung",     name: "Samsung Earpiece Type-C",                      category: "ear-piece",         price: 4500,   img: "images/samsung_earpiece1.jpg",      description: "Official Samsung wired earpiece with USB-C connector." },
  { id: "mifi-unlocked",         name: "MiFi Device (Unlocked)",                       category: "mifi",              price: 48000,  img: "images/mifi.jpg",                   description: "Unlocked 4G MiFi router. Works with all Nigerian SIM cards." },
  { id: "watch-smart-s7",        name: "Smart Watch Series 7",                         category: "smartwatch",        price: 38999,  img: "images/smartwatch.jpg",             description: "Smartwatch with heart rate, notifications, and fitness tracking." },
  { id: "iphone-powerbank",      name: "iPhone Power Bank Case",                       category: "powerbank",         price: 10000,  img: "images/iphone_powerbank1.jpg",      description: "All-in-one protective case and power bank for iPhone." },
  { id: "oraimo-powerdock-15w",  name: "Oraimo PowerDock Magnetic Wireless Pad 15W",  category: "wireless charger",  price: 32000,  img: "images/wireless_charging_pad.jpg",  description: "15W Qi magnetic wireless charging pad." },
  { id: "oraimo-freepod",        name: "Oraimo Freepod Wireless Earbuds",              category: "earbuds",           price: 24500,  img: "images/oraimo_freepod.jpg",         description: "Lightweight true wireless earbuds with 24hr total battery life." },
  { id: "airtel-4g-router",      name: "Airtel 4G Universal WiFi Router LTE",         category: "wifi",              price: 52999,  img: "images/airtel_mifi.jpg",            description: "Airtel LTE router. Supports up to 10 simultaneous connections." },
  { id: "zealot-s32-speaker",    name: "Zealot S32 Wireless Bluetooth Speaker",       category: "bluetooth speaker", price: 23500,  img: "images/bluetooth-speaker.jpg",      description: "Compact waterproof speaker with rich bass and 8-hour battery." },
  { id: "car-charger-dual-usb",  name: "Car Charger Dual USB",                        category: "car charger",       price: 3000,   img: "images/car_charger.jpg",            description: "Dual USB car charger. Charges two devices simultaneously." },
  { id: "silicon-iphone-case",   name: "Silicon Pro iPhone Case Pouch",               category: "phone-case",        price: 5500,   img: "images/phone_case.jpg",             description: "Premium silicone case with microfibre lining. Drop-tested." },
  { id: "phone-stand-rotatable", name: "Rotatable Cell Phone Stand Adjustable",       category: "phone stand",       price: 9000,   img: "images/phone_stand.jpg",            description: "360° rotatable stand adjustable for all phone sizes." },
  { id: "itel-pb-a148",          name: "itel PowerPulse 27,000mAh + 18W Charger",    category: "powerbank",         price: 25999,  img: "images/itel_powerbank.jpg",         description: "High-capacity power bank with 18W fast charging included." },
  { id: "earpiece-white",        name: "Wired Earpiece",                              category: "ear-piece",         price: 2999,   img: "images/earpiece.jpg",               description: "Universal 3.5mm wired earpiece with inline microphone." },
  { id: "sony-wf1000xm5",        name: "Sony WF-1000XM5 Noise-Cancelling Earbuds",  category: "earbuds",           price: 350000, img: "images/sony_earbuds.jpg",           description: "Industry-leading noise cancellation with premium sound quality." },
  { id: "oraimo-powerbank-1",    name: "Oraimo Power Bank (Compact)",                category: "powerbank",         price: 23500,  img: "images/oraimo_powerbank1.jpg",      description: "Compact everyday power bank. Fits in any pocket." },
  { id: "samsung-wireless-pad",  name: "10W Fast Qi Wireless Pad for Samsung Galaxy",category: "wireless charger",  price: 38000,  img: "images/samsung_wireless_pad.jpg",   description: "10W fast wireless charging pad for Samsung Galaxy." },
  { id: "airpods-pro-2",         name: "Apple AirPods Pro 2nd Gen",                  category: "earbuds",           price: 499999, img: "images/airpods_pro.jpg",            description: "Apple AirPods Pro with Active Noise Cancellation." },
  { id: "apple-watch-se-44",     name: "Apple Watch SE 44mm",                        category: "smartwatch",        price: 120000, img: "images/smartwatch.jpg",             description: "Apple Watch SE with fitness tracking and fall detection." },
  { id: "hifi-earphone",         name: "HiFi Wired Earphone",                        category: "ear-piece",         price: 7999,   img: "images/hifi_earphone.jpg",          description: "High-fidelity earphone with balanced sound." },
  { id: "oraimo-pb-10000",       name: "Oraimo Power Bank 10,000mAh",               category: "powerbank",         price: 19500,  img: "images/oraimo_powerbank3.jpg",      description: "Slim 10,000mAh daily driver. Charges a phone twice over." },
  ];

// ═══════════════════════════════════════════════════════════════
//  APP STATE  (global — accessible by all functions above)
// ═══════════════════════════════════════════════════════════════

const PER_PAGE = 16;
let allProducts    = [];
let filtered       = [];
let currentPage    = 1;
let activeCategory = "all";
let sortOrder      = "default";
let cart           = JSON.parse(localStorage.getItem("sc_cart") || "[]");
let currentUser    = JSON.parse(localStorage.getItem("sc_user") || "null");

function saveCart() { localStorage.setItem("sc_cart", JSON.stringify(cart)); }
function saveUser() { localStorage.setItem("sc_user", JSON.stringify(currentUser)); }

// ═══════════════════════════════════════════════════════════════
//  FILTER / SORT
// ═══════════════════════════════════════════════════════════════

function applyFilters() {
  const searchEl = byId("siteSearch");
  const q = searchEl ? searchEl.value.toLowerCase().trim() : "";

  filtered = allProducts.filter(p => {
    const matchCat = activeCategory === "all" || p.category === activeCategory;
    const matchQ   = !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  if (sortOrder === "price-asc")  filtered.sort((a, b) => a.price - b.price);
  if (sortOrder === "price-desc") filtered.sort((a, b) => b.price - a.price);
  if (sortOrder === "name-asc")   filtered.sort((a, b) => a.name.localeCompare(b.name));

  currentPage = 1;
  renderProducts();
}

function resetFilters() {
  activeCategory = "all";
  sortOrder = "default";
  const s = byId("siteSearch");   if (s) s.value = "";
  const sel = byId("sortSelect"); if (sel) sel.value = "default";
  document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
  const allBtn = document.querySelector(".filter-btn[data-cat='all']");
  if (allBtn) allBtn.classList.add("active");
  applyFilters();
}

// ═══════════════════════════════════════════════════════════════
//  RENDER PRODUCTS
// ═══════════════════════════════════════════════════════════════

function renderProducts() {
  const grid   = byId("productsGrid");
  const infoEl = byId("resultsInfo");
  if (!grid) return;

  const start = (currentPage - 1) * PER_PAGE;
  const page  = filtered.slice(start, start + PER_PAGE);

  if (page.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <p>No products found.</p>
        <button class="btn btn-primary" onclick="resetFilters()">Clear filters</button>
      </div>`;
    if (infoEl) infoEl.innerText = "0 products found";
    const pag = byId("pagination"); if (pag) pag.innerHTML = "";
    return;
  }

  grid.innerHTML = page.map(p => {
    const wa = encodeURIComponent(
      `Hello Swift Charge Accessories,\nI'd like to order:\n- ${p.name} (${formatPrice(p.price)})`
    );
    const ph = `https://placehold.co/400x300/f3f4f6/9ca3af?text=${encodeURIComponent(p.name)}`;
    return `
      <div class="product-card" onclick="openProductModal('${p.id}')">
        <div class="product-img-wrap">
          <img src="${p.img}" alt="${p.name}" loading="lazy" onerror="this.src='${ph}'">
        </div>
        <span class="cat-badge">${p.category}</span>
        <h3 class="product-name">${p.name}</h3>
        <p class="price">${formatPrice(p.price)}</p>
        <div class="actions" onclick="event.stopPropagation()">
          <button class="btn btn-primary" onclick="addToCart('${p.id}')">Add to Cart</button>
          <a class="btn btn-whatsapp"
             href="https://wa.me/2348034498431?text=${wa}"
             target="_blank" rel="noopener"
             onclick="event.stopPropagation()">Buy Now</a>
        </div>
      </div>`;
  }).join("");

  if (infoEl) infoEl.innerText = `${filtered.length} product${filtered.length !== 1 ? "s" : ""} found`;
  renderPagination();
}

function renderPagination() {
  const pag = byId("pagination");
  if (!pag) return;
  const total = Math.ceil(filtered.length / PER_PAGE) || 1;
  if (total <= 1) { pag.innerHTML = ""; return; }

  let html = "";
  if (currentPage > 1) html += `<button class="page-btn" onclick="goPage(${currentPage - 1})">← Prev</button>`;
  for (let i = Math.max(1, currentPage - 2); i <= Math.min(total, currentPage + 2); i++) {
    html += `<button class="page-btn ${i === currentPage ? "active" : ""}" onclick="goPage(${i})">${i}</button>`;
  }
  if (currentPage < total) html += `<button class="page-btn" onclick="goPage(${currentPage + 1})">Next →</button>`;
  pag.innerHTML = html;
}

function goPage(n) {
  currentPage = n;
  renderProducts();
  const fb = byId("filterBar"); if (fb) fb.scrollIntoView({ behavior: "smooth" });
}

// ═══════════════════════════════════════════════════════════════
//  PRODUCT MODAL
// ═══════════════════════════════════════════════════════════════

function openProductModal(id) {
  const p = allProducts.find(x => x.id === id);
  if (!p) return;

  const ph = `https://placehold.co/600x400/f3f4f6/9ca3af?text=${encodeURIComponent(p.name)}`;
  const img = byId("modalImg");
  img.src = p.img;
  img.alt = p.name;
  img.onerror = function() { this.src = ph; };

  byId("modalBadge").textContent = p.category;
  byId("modalName").textContent  = p.name;
  byId("modalPrice").textContent = formatPrice(p.price);

  byId("modalAddCart").onclick = function() { addToCart(id); closeProductModal(); };

  const wa = encodeURIComponent(`Hello Swift Charge Accessories,\nI'd like to order:\n- ${p.name} (${formatPrice(p.price)})`);
  byId("modalBuyNow").href = `https://wa.me/2348034498431?text=${wa}`;

  byId("productModal").classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeProductModal() {
  const modal = byId("productModal");
  if (modal) modal.classList.add("hidden");
  document.body.style.overflow = "";
}

function closeModal(e) {
  if (e.target === byId("productModal")) closeProductModal();
}

// ═══════════════════════════════════════════════════════════════
//  CART
// ═══════════════════════════════════════════════════════════════

function addToCart(id) {
  const prod = allProducts.find(p => p.id === id);
  if (!prod) return;

  const existing = cart.find(c => c.id === id);
  if (existing) {
    existing.qty++;
  } else {
    cart.push({ id: prod.id, name: prod.name, price: prod.price, img: prod.img, qty: 1 });
  }

  saveCart();
  updateCartUI();

  const badge = byId("cartBadge");
  if (badge) {
    badge.classList.remove("bounce");
    void badge.offsetWidth;
    badge.classList.add("bounce");
  }

  toggleCart(true);
}

function changeQty(id, delta) {
  const item = cart.find(c => c.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(c => c.id !== id);
  saveCart();
  updateCartUI();
}

function removeItem(id) {
  cart = cart.filter(c => c.id !== id);
  saveCart();
  updateCartUI();
}

function updateCartUI() {
  const badge   = byId("cartBadge");
  const content = byId("cartContent");
  const totalEl = byId("cartTotal");

  const qty = cart.reduce((a, c) => a + c.qty, 0);
  if (badge) {
    badge.innerText = qty;
    badge.style.display = qty === 0 ? "none" : "flex";
  }

  if (!content) return;

  if (cart.length === 0) {
    content.innerHTML = `
      <div class="cart-empty">
        <p>Your cart is empty</p>
        <button class="btn btn-primary"
          onclick="toggleCart(false); showSection('shop')">Browse products</button>
      </div>`;
    if (totalEl) totalEl.innerText = "₦0";
    return;
  }

  let total = 0;
  let html  = "";
  cart.forEach(item => {
    const line = item.price * item.qty;
    total += line;
    const ph = `https://placehold.co/60x60/f3f4f6/9ca3af?text=img`;
    html += `
      <div class="cart-item">
        <img src="${item.img}" alt="${item.name}" onerror="this.src='${ph}'">
        <div class="cart-item-info">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">${formatPrice(item.price)}</div>
          <div class="cart-item-controls">
            <button class="quantity-btn" onclick="changeQty('${item.id}', -1)">−</button>
            <span class="quantity">${item.qty}</span>
            <button class="quantity-btn" onclick="changeQty('${item.id}', 1)">+</button>
            <button class="remove-item" onclick="removeItem('${item.id}')">Remove</button>
          </div>
        </div>
      </div>`;
  });

  content.innerHTML = html;
  if (totalEl) totalEl.innerText = formatPrice(total);
}

function toggleCart(open) {
  const sidebar = byId("cartSidebar");
  const overlay = byId("cartOverlay");
  if (!sidebar) return;

  if (open === true) {
    sidebar.classList.add("open");
    if (overlay) overlay.classList.add("open");
    document.body.style.overflow = "hidden";
  } else if (open === false) {
    sidebar.classList.remove("open");
    if (overlay) overlay.classList.remove("open");
    document.body.style.overflow = "";
  } else {
    const isOpen = sidebar.classList.contains("open");
    if (isOpen) {
      sidebar.classList.remove("open");
      if (overlay) overlay.classList.remove("open");
      document.body.style.overflow = "";
    } else {
      sidebar.classList.add("open");
      if (overlay) overlay.classList.add("open");
      document.body.style.overflow = "hidden";
    }
  }
}

// ═══════════════════════════════════════════════════════════════
//  NAVIGATION
// ═══════════════════════════════════════════════════════════════

function showSection(section) {
  ["homeSection", "accountSection", "ordersSection"].forEach(id => {
    const el = byId(id); if (el) el.classList.add("hidden");
  });

  const hero = byId("heroSection");
  if (hero) hero.style.display = (section === "home") ? "" : "none";

  setActiveNav(section === "shop" ? "shop" : section);

  if (section === "home" || section === "shop") {
    const el = byId("homeSection"); if (el) el.classList.remove("hidden");
    renderProducts();
  } else if (section === "account") {
    const el = byId("accountSection"); if (el) el.classList.remove("hidden");
    currentUser ? showAuthTab("profile") : showAuthTab("login");
  } else if (section === "orders") {
    const el = byId("ordersSection"); if (el) el.classList.remove("hidden");
    renderOrders();
  }
}

function setActiveNav(section) {
  document.querySelectorAll(".nav-links a").forEach(a => a.classList.remove("active"));
  const link = byId("nav-" + section); if (link) link.classList.add("active");
}

// ═══════════════════════════════════════════════════════════════
//  AUTH
// ═══════════════════════════════════════════════════════════════

function showAuthTab(tab) {
  ["loginForm", "registerForm", "profileSection"].forEach(id => {
    const el = byId(id); if (el) el.classList.add("hidden");
  });
  document.querySelectorAll(".auth-tab").forEach(b => b.classList.remove("active"));

  if (tab === "login")    { const el = byId("loginForm");      if (el) el.classList.remove("hidden"); }
  if (tab === "register") { const el = byId("registerForm");   if (el) el.classList.remove("hidden"); }
  if (tab === "profile")  { const el = byId("profileSection"); if (el) el.classList.remove("hidden"); fillProfile(); }

  const btn = document.querySelector(`.auth-tab[onclick="showAuthTab('${tab}')"]`);
  if (btn) btn.classList.add("active");
}

function fillProfile() {
  if (!currentUser) return;
  const n = byId("profileName");   if (n) n.innerText = currentUser.name  || "";
  const e = byId("profileEmail");  if (e) e.innerText = currentUser.email || "";
  const p = byId("profilePhone");  if (p) p.innerText = currentUser.phone || "";
  const t = byId("profileTab");    if (t) t.style.display = "inline-block";
  const av = byId("profileAvatar");
  if (av) av.textContent = (currentUser.name || "?")[0].toUpperCase();
  if (currentUser.role === "admin") {
    const admin = byId("nav-admin"); if (admin) admin.style.display = "";
  }
}

function logout() {
  currentUser = null;
  saveUser();
  const t = byId("profileTab"); if (t) t.style.display = "none";
  const a = byId("nav-admin");  if (a) a.style.display = "none";
  showAuthTab("login");
  showToast("Logged out. See you soon!");
}

// ═══════════════════════════════════════════════════════════════
//  ORDERS
// ═══════════════════════════════════════════════════════════════

async function renderOrders() {
  const list = byId("ordersList");
  if (!list) return;
  list.innerHTML = `<p style="color:var(--muted)">Loading orders…</p>`;
  const orders = await db.getOrders(currentUser?.email);

  if (!orders || orders.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <p>No orders yet.</p>
        <button class="btn btn-primary" onclick="showSection('home')">Start shopping</button>
      </div>`;
    return;
  }

  list.innerHTML = orders.map(o => {
    const dateStr = new Date(o.date).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
    const items = o.items.map(it => `
      <div class="order-item-row">
        <span>${it.name} × ${it.qty}</span>
        <span>${formatPrice(it.price * it.qty)}</span>
      </div>`).join("");
    return `
      <div class="order-card">
        <div class="order-header">
          <span class="order-number">Order #${o.id.slice(-8).toUpperCase()}</span>
          <span class="order-status status-${o.status}">${o.status}</span>
        </div>
        <div class="order-meta">${dateStr}</div>
        <div class="order-items">${items}</div>
        <div class="order-total"><span>Total</span><span>${formatPrice(o.total)}</span></div>
      </div>`;
  }).join("");
}

// ═══════════════════════════════════════════════════════════════
//  BOOT — wire up event listeners after DOM is ready
// ═══════════════════════════════════════════════════════════════

document.addEventListener("DOMContentLoaded", async () => {

  // Load products (built-in + admin-added custom)
  allProducts = await db.getProducts();
  allProducts = [...allProducts, ...db.getCustomProducts()];

  applyFilters();
  updateCartUI();
  showSection("home");

  const yearEl = byId("year"); if (yearEl) yearEl.innerText = new Date().getFullYear();

  if (currentUser?.role === "admin") {
    const a = byId("nav-admin"); if (a) a.style.display = "";
  }

  // Category filter buttons
  document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      activeCategory = btn.dataset.cat;
      applyFilters();
      btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    });
  });

  // Sort dropdown
  const sortEl = byId("sortSelect");
  if (sortEl) sortEl.addEventListener("change", e => { sortOrder = e.target.value; applyFilters(); });

  // Search (debounced)
  let searchTimer;
  const searchEl = byId("siteSearch");
  if (searchEl) searchEl.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(applyFilters, 220);
  });

  // Clear cart
  const clearBtn = byId("clearCartBtn");
  if (clearBtn) clearBtn.addEventListener("click", () => {
    if (cart.length === 0) return;
    if (confirm("Clear all items from your cart?")) { cart = []; saveCart(); updateCartUI(); }
  });

  // Place order → WhatsApp
  const orderBtn = byId("place-order");
  if (orderBtn) orderBtn.addEventListener("click", async () => {
    if (cart.length === 0) { alert("Your cart is empty!"); return; }
    const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
    const name  = currentUser?.name  || "(Your Name)";
    const phone = currentUser?.phone || "(Your Phone)";
    let msg = `Hello Swift Charge Accessories,\n\nI'd like to place an order:\n\n`;
    cart.forEach(i => { msg += `• ${i.name} (x${i.qty}) — ${formatPrice(i.price * i.qty)}\n`; });
    msg += `\nSubtotal: ${formatPrice(total)}\n\nCustomer: ${name}\nPhone: ${phone}\n\nDelivery address: (Please type your address)\n\nThank you!`;
    const order = { id: uuid(), userEmail: currentUser?.email || phone, items: [...cart], total, status: "pending", date: new Date().toISOString() };
    await db.saveOrder(order);
    window.open(`https://wa.me/2348034498431?text=${encodeURIComponent(msg)}`, "_blank");
    cart = []; saveCart(); updateCartUI(); toggleCart(false);
    showToast("Order sent! Finish it on WhatsApp 🎉");
  });

  // Login form
  const loginForm = byId("loginFormEl");
  if (loginForm) loginForm.addEventListener("submit", async e => {
    e.preventDefault();
    const errEl = byId("loginError"); if (errEl) errEl.textContent = "";
    const btn = e.target.querySelector("button[type=submit]");
    btn.disabled = true; btn.textContent = "Logging in…";
    try {
      currentUser = await db.login(byId("loginEmail").value.trim(), byId("loginPassword").value);
      saveUser(); showAuthTab("profile");
      showToast("Welcome back, " + currentUser.name + "! 👋");
    } catch (err) { if (errEl) errEl.textContent = err.message; }
    finally { btn.disabled = false; btn.textContent = "Login"; }
  });

  // Register form
  const regForm = byId("registerFormEl");
  if (regForm) regForm.addEventListener("submit", async e => {
    e.preventDefault();
    const errEl = byId("registerError"); if (errEl) errEl.textContent = "";
    const btn = e.target.querySelector("button[type=submit]");
    btn.disabled = true; btn.textContent = "Creating account…";
    try {
      currentUser = await db.register(
        byId("regName").value.trim(), byId("regEmail").value.trim(),
        byId("regPassword").value, byId("regPhone").value.trim()
      );
      saveUser(); showAuthTab("profile");
      showToast("Account created! Welcome to Swift Charge 🎉");
    } catch (err) { if (errEl) errEl.textContent = err.message; }
    finally { btn.disabled = false; btn.textContent = "Create Account"; }
  });

  // ESC closes modals
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") { closeProductModal(); toggleCart(false); }
  });
});