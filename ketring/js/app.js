/* ==========================================================================
   Dapur Nusantara Catering — Application Logic (ES6+ / LocalStorage)
   ========================================================================== */

(() => {
  'use strict';

  // -------------------- STORAGE KEYS & CONSTANTS --------------------
  const STORAGE_KEYS = {
    MENUS: 'dnc_menus_v1',
    CART: 'dnc_cart_v1',
    BOOKINGS: 'dnc_bookings_v1',
  };

  const CATEGORIES = ['Semua Menu', 'Nasi Box', 'Prasmanan', 'Tumpeng', 'Snack Box'];
  const ADMIN_WHATSAPP_NUMBER = '6281234567890';
  const DAILY_MAX_SLOTS = 5;

  // -------------------- DATE HELPERS (LOCAL TIMEZONE SAFE) --------------------
  function getOffsetDateStr(daysOffset = 0) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + daysOffset);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getMinBookingDateStr() {
    return getOffsetDateStr(2); // Minimum H-2 lead time
  }

  function formatIndonesianDate(dateStr) {
    if (!dateStr) return '-';
    const parts = dateStr.split('-').map(Number);
    if (parts.length !== 3) return dateStr;
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  }

  function formatShortDate(dateStr) {
    if (!dateStr) return '-';
    const parts = dateStr.split('-').map(Number);
    if (parts.length !== 3) return dateStr;
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  }

  // -------------------- CURRENCY & ESCAPING --------------------
  function formatRupiah(amount) {
    return 'Rp ' + Number(amount || 0).toLocaleString('id-ID');
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Graceful image fallback so cards never show broken images
  window.handleImageFallback = function handleImageFallback(imgEl, label = 'Dapur Nusantara') {
    imgEl.onerror = null;
    const safeLabel = String(label).slice(0, 32).replace(/[<>&"]/g, '');
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="800" height="540" viewBox="0 0 800 540">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#7C2D12"/>
            <stop offset="100%" stop-color="#991B1B"/>
          </linearGradient>
        </defs>
        <rect width="800" height="540" fill="url(#g)"/>
        <circle cx="400" cy="240" r="78" fill="#FEF3C7" fill-opacity="0.16" stroke="#F59E0B" stroke-width="3"/>
        <text x="400" y="252" text-anchor="middle" font-family="Georgia, serif" font-size="38" fill="#F59E0B" font-weight="bold">DN</text>
        <text x="400" y="360" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#FFFBEB" font-weight="600">${safeLabel}</text>
      </svg>
    `.trim();
    imgEl.src = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  };

  // -------------------- DEFAULT SEED DATA --------------------
  function getDefaultMenus() {
    return [
      {
        id: 'menu-ayam-bakar-madu',
        name: 'Nasi Box Ayam Bakar Madu Komplit',
        category: 'Nasi Box',
        price: 28000,
        unit: 'box',
        minOrder: 15,
        badge: 'Terlaris',
        description: 'Nasi putih pulen, ayam bakar madu bumbu rempah, urap sayur segar, sambal terasi matang, dan kerupuk udang renyah.',
        image: 'https://images.unsplash.com/photo-1578704310847-337468a863d2?auto=format&fit=crop&w=900&q=80',
      },
      {
        id: 'menu-rendang-sambal-ijo',
        name: 'Nasi Box Rendang Daging & Sambal Ijo',
        category: 'Nasi Box',
        price: 35000,
        unit: 'box',
        minOrder: 15,
        badge: 'Favorit Kantor',
        description: 'Nasi putih hangat, rendang daging sapi empuk dimasak perlahan, daun singkong rebus, sambal ijo khas Padang, dan kerupuk.',
        image: 'https://images.unsplash.com/photo-1742599361583-faed43ce4c65?auto=format&fit=crop&w=900&q=80',
      },
      {
        id: 'menu-prasmanan-silver',
        name: 'Paket Prasmanan Nusantara (Silver)',
        category: 'Prasmanan',
        price: 55000,
        unit: 'pax',
        minOrder: 50,
        badge: 'Acara Besar',
        description: 'Setup prasmanan lengkap untuk acara: 5 menu utama Nusantara, sup hangat, hidangan penutup, minuman segar, lengkap dengan chafing dish & peralatan makan.',
        image: 'https://images.unsplash.com/photo-1583338917496-7ea264c374ce?auto=format&fit=crop&w=900&q=80',
      },
      {
        id: 'menu-tumpeng-kuning',
        name: 'Tumpeng Kuning Komplit (20 Porsi)',
        category: 'Tumpeng',
        price: 650000,
        unit: 'paket',
        minOrder: 1,
        badge: 'Seremonial',
        description: 'Tumpeng nasi kuning seremonial untuk 20 porsi lengkap dengan 7 lauk klasik: ayam goreng lengkuas, perkedel, telur balado, orek tempe, urap, mie goreng, dan sambal.',
        image: 'https://images.unsplash.com/photo-1710091691777-3115088962c4?auto=format&fit=crop&w=900&q=80',
      },
      {
        id: 'menu-snack-tradisional',
        name: 'Snack Box Tradisional Premium',
        category: 'Snack Box',
        price: 15000,
        unit: 'box',
        minOrder: 20,
        badge: 'Rapat & Pengajian',
        description: '3 pilihan jajanan pasar premium manis & gurih (lemper ayam, risoles mayo, kue lumpur) plus air mineral botol kemasan higienis.',
        image: 'https://images.unsplash.com/photo-1570572736342-5ce6cb334f09?auto=format&fit=crop&w=900&q=80',
      },
    ];
  }

  function getDefaultBookings() {
    const year = new Date().getFullYear();
    return [
      {
        id: `BKG-${year}-412`,
        createdAt: getOffsetDateStr(-2),
        eventDate: getOffsetDateStr(3),
        session: 'Sesi Siang (11:00 – 13:00)',
        eventType: 'Acara Kantor / Meeting',
        customerName: 'Ibu Ratna Dewi (PT Sinar Mandiri)',
        customerWhatsapp: '081288991122',
        deliveryAddress: 'Menara Sudirman Lt. 12, Jl. Jend. Sudirman Kav. 52, Jakarta',
        notes: 'Sambal dipisah, sertakan struk resmi perusahaan.',
        items: [
          {
            menuId: 'menu-rendang-sambal-ijo',
            name: 'Nasi Box Rendang Daging & Sambal Ijo',
            unit: 'box',
            price: 35000,
            qty: 35,
          },
          {
            menuId: 'menu-snack-tradisional',
            name: 'Snack Box Tradisional Premium',
            unit: 'box',
            price: 15000,
            qty: 35,
          },
        ],
        subtotal: 1750000,
        dpAmount: 875000,
        balanceAmount: 875000,
        status: 'Terjadwal',
      },
      {
        id: `BKG-${year}-518`,
        createdAt: getOffsetDateStr(-1),
        eventDate: getOffsetDateStr(5),
        eventType: 'Hajatan / Syukuran',
        session: 'Sesi Pagi (07:00 – 09:00)',
        customerName: 'Bapak Hendra Wijaya',
        customerWhatsapp: '081344556677',
        deliveryAddress: 'Jl. Kemang Timur No. 19, Jakarta Selatan',
        notes: 'Tumpeng diberi ucapan Selamat Menempati Rumah Baru.',
        items: [
          {
            menuId: 'menu-tumpeng-kuning',
            name: 'Tumpeng Kuning Komplit (20 Porsi)',
            unit: 'paket',
            price: 650000,
            qty: 1,
          },
          {
            menuId: 'menu-ayam-bakar-madu',
            name: 'Nasi Box Ayam Bakar Madu Komplit',
            unit: 'box',
            price: 28000,
            qty: 20,
          },
        ],
        subtotal: 1210000,
        dpAmount: 605000,
        balanceAmount: 605000,
        status: 'Menunggu DP',
      },
      {
        id: `BKG-${year}-605`,
        createdAt: getOffsetDateStr(-5),
        eventDate: getOffsetDateStr(9),
        session: 'Sesi Sore (16:00 – 18:00)',
        eventType: 'Pengajian',
        customerName: 'Majelis Taklim Al-Hikmah',
        customerWhatsapp: '085611223344',
        deliveryAddress: 'Aula Masjid Al-Hikmah, Jl. Cilandak Tengah No. 8',
        notes: 'Setup meja prasmanan di teras timur aula.',
        items: [
          {
            menuId: 'menu-prasmanan-silver',
            name: 'Paket Prasmanan Nusantara (Silver)',
            unit: 'pax',
            price: 55000,
            qty: 60,
          },
        ],
        subtotal: 3300000,
        dpAmount: 1650000,
        balanceAmount: 1650000,
        status: 'Terjadwal',
      },
    ];
  }

  // -------------------- APPLICATION STATE --------------------
  const state = {
    menus: [],
    cart: [],
    bookings: [],
    activeCategory: 'Semua Menu',
    isAdminMode: false,
    activeAdminTab: 'bookings', // 'bookings' | 'menus'
    adminStatusFilter: 'Semua',
    cardQuantities: {}, // transient quantity values on catalog cards
  };

  function loadState() {
    try {
      const savedMenus = localStorage.getItem(STORAGE_KEYS.MENUS);
      state.menus = savedMenus ? JSON.parse(savedMenus) : getDefaultMenus();
      if (!Array.isArray(state.menus) || state.menus.length === 0) {
        state.menus = getDefaultMenus();
      }
    } catch {
      state.menus = getDefaultMenus();
    }

    try {
      const savedCart = localStorage.getItem(STORAGE_KEYS.CART);
      state.cart = savedCart ? JSON.parse(savedCart) : [];
      if (!Array.isArray(state.cart)) state.cart = [];
    } catch {
      state.cart = [];
    }

    try {
      const savedBookings = localStorage.getItem(STORAGE_KEYS.BOOKINGS);
      state.bookings = savedBookings ? JSON.parse(savedBookings) : getDefaultBookings();
      if (!Array.isArray(state.bookings)) state.bookings = getDefaultBookings();
    } catch {
      state.bookings = getDefaultBookings();
    }

    // Ensure initial defaults are persisted so browser storage stays consistent
    saveMenus();
    saveCart();
    saveBookings();

    // Initialize card quantities with each menu's minOrder
    state.menus.forEach((m) => {
      if (!state.cardQuantities[m.id]) {
        state.cardQuantities[m.id] = m.minOrder;
      }
    });
  }

  function saveMenus() {
    localStorage.setItem(STORAGE_KEYS.MENUS, JSON.stringify(state.menus));
  }

  function saveCart() {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(state.cart));
  }

  function saveBookings() {
    localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(state.bookings));
  }

  // -------------------- DOM REFERENCES --------------------
  const dom = {
    storefrontView: document.getElementById('storefrontView'),
    adminView: document.getElementById('adminView'),
    adminModeToggleBtn: document.getElementById('adminModeToggleBtn'),
    adminToggleLabel: document.getElementById('adminToggleLabel'),
    adminToggleLabelMobile: document.getElementById('adminToggleLabelMobile'),
    backToStoreBtn: document.getElementById('backToStoreBtn'),
    resetDemoDataBtn: document.getElementById('resetDemoDataBtn'),

    mobileMenuBtn: document.getElementById('mobileMenuBtn'),
    mobileNavPanel: document.getElementById('mobileNavPanel'),

    categoryFilterBar: document.getElementById('categoryFilterBar'),
    menuGrid: document.getElementById('menuGrid'),

    openCartBtn: document.getElementById('openCartBtn'),
    cartCountBadge: document.getElementById('cartCountBadge'),
    heroBookingCta: document.getElementById('heroBookingCta'),

    quickDateInput: document.getElementById('quickDateInput'),
    quickSlotStatus: document.getElementById('quickSlotStatus'),
    quickProceedBookingBtn: document.getElementById('quickProceedBookingBtn'),

    bookingDrawerOverlay: document.getElementById('bookingDrawerOverlay'),
    bookingDrawerBackdrop: document.getElementById('bookingDrawerBackdrop'),
    bookingDrawerPanel: document.getElementById('bookingDrawerPanel'),
    closeDrawerBtn: document.getElementById('closeDrawerBtn'),
    drawerCartItems: document.getElementById('drawerCartItems'),
    clearCartBtn: document.getElementById('clearCartBtn'),
    drawerSummaryBox: document.getElementById('drawerSummaryBox'),
    summarySubtotal: document.getElementById('summarySubtotal'),
    summaryDp: document.getElementById('summaryDp'),
    summaryBalance: document.getElementById('summaryBalance'),

    bookingForm: document.getElementById('bookingForm'),
    bookingDate: document.getElementById('bookingDate'),
    bookingDateSlotBadge: document.getElementById('bookingDateSlotBadge'),
    bookingSession: document.getElementById('bookingSession'),
    bookingEventType: document.getElementById('bookingEventType'),
    customerName: document.getElementById('customerName'),
    customerWhatsapp: document.getElementById('customerWhatsapp'),
    deliveryAddress: document.getElementById('deliveryAddress'),
    bookingNotes: document.getElementById('bookingNotes'),
    bookingFormError: document.getElementById('bookingFormError'),

    receiptModal: document.getElementById('receiptModal'),
    closeReceiptBtn: document.getElementById('closeReceiptBtn'),
    receiptCode: document.getElementById('receiptCode'),
    receiptDetailsBody: document.getElementById('receiptDetailsBody'),
    receiptWhatsappBtn: document.getElementById('receiptWhatsappBtn'),
    printReceiptBtn: document.getElementById('printReceiptBtn'),

    adminKpiGrid: document.getElementById('adminKpiGrid'),
    adminTabBookings: document.getElementById('adminTabBookings'),
    adminTabMenus: document.getElementById('adminTabMenus'),
    adminBookingsPanel: document.getElementById('adminBookingsPanel'),
    adminMenusPanel: document.getElementById('adminMenusPanel'),
    adminStatusFilter: document.getElementById('adminStatusFilter'),
    adminBookingsTableBody: document.getElementById('adminBookingsTableBody'),

    adminMenuForm: document.getElementById('adminMenuForm'),
    menuFormTitle: document.getElementById('menuFormTitle'),
    cancelEditMenuBtn: document.getElementById('cancelEditMenuBtn'),
    editMenuId: document.getElementById('editMenuId'),
    menuNameInput: document.getElementById('menuNameInput'),
    menuCategoryInput: document.getElementById('menuCategoryInput'),
    menuUnitInput: document.getElementById('menuUnitInput'),
    menuPriceInput: document.getElementById('menuPriceInput'),
    menuMinOrderInput: document.getElementById('menuMinOrderInput'),
    menuImageInput: document.getElementById('menuImageInput'),
    menuDescInput: document.getElementById('menuDescInput'),
    saveMenuBtn: document.getElementById('saveMenuBtn'),
    adminMenuList: document.getElementById('adminMenuList'),

    toastContainer: document.getElementById('toastContainer'),
    footerYear: document.getElementById('footerYear'),
  };

  // -------------------- TOAST NOTIFICATIONS --------------------
  function showToast(message, options = {}) {
    const { type = 'success', actionLabel = null, onAction = null, duration = 3400 } = options;
    const toast = document.createElement('div');
    const accentClasses =
      type === 'error'
        ? 'bg-[#991B1B] text-white border-red-400/40'
        : type === 'warning'
        ? 'bg-[#FEF3C7] text-[#7C2D12] border-[#D97706]/50'
        : 'bg-[#1C1917] text-[#FFFBEB] border-[#F59E0B]/40';

    toast.className = `pointer-events-auto toast-enter flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border shadow-xl text-xs sm:text-sm font-medium ${accentClasses}`;

    const textWrap = document.createElement('div');
    textWrap.className = 'flex items-center gap-2.5';
    textWrap.innerHTML = `
      <span class="w-2 h-2 rounded-full shrink-0 ${type === 'error' ? 'bg-red-300' : 'bg-[#F59E0B]'}"></span>
      <span>${escapeHtml(message)}</span>
    `;
    toast.appendChild(textWrap);

    if (actionLabel && typeof onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shrink-0 px-2.5 py-1 rounded-lg bg-[#F59E0B] text-[#1C1917] text-xs font-bold hover:bg-[#D97706] transition-colors';
      btn.textContent = actionLabel;
      btn.addEventListener('click', () => {
        onAction();
        dismiss();
      });
      toast.appendChild(btn);
    }

    dom.toastContainer.appendChild(toast);

    let removed = false;
    function dismiss() {
      if (removed) return;
      removed = true;
      toast.classList.remove('toast-enter');
      toast.classList.add('toast-exit');
      setTimeout(() => toast.remove(), 240);
    }

    setTimeout(dismiss, duration);
  }

  // -------------------- SLOT AVAILABILITY ENGINE (H-2 VALIDATION) --------------------
  function evaluateDateSlots(dateStr) {
    const minDate = getMinBookingDateStr();
    if (!dateStr) {
      return {
        valid: false,
        remaining: 0,
        statusText: 'Pilih tanggal acara terlebih dahulu',
        tone: 'neutral',
      };
    }

    if (dateStr < minDate) {
      return {
        valid: false,
        remaining: 0,
        statusText: `Minimal pemesanan H-2 (${formatShortDate(minDate)})`,
        tone: 'error',
      };
    }

    // Deterministic simulated existing load (1 or 2 slots) + actual stored bookings on that date
    const numericSeed = dateStr.split('-').reduce((acc, part) => acc + Number(part), 0);
    const simulatedBooked = (numericSeed % 2) + 1; // 1 or 2 slots baseline
    const userBookedOnDate = state.bookings.filter(
      (b) => b.eventDate === dateStr && b.status !== 'Dibatalkan'
    ).length;

    const remaining = Math.max(0, DAILY_MAX_SLOTS - simulatedBooked - userBookedOnDate);

    if (remaining === 0) {
      return {
        valid: false,
        remaining: 0,
        statusText: 'Penuh — Silakan Pilih Tanggal Lain',
        tone: 'error',
      };
    }

    if (remaining === 1) {
      return {
        valid: true,
        remaining,
        statusText: 'Hampir Penuh (1 Slot Tersisa)',
        tone: 'warning',
      };
    }

    return {
      valid: true,
      remaining,
      statusText: `Tersedia (${remaining} Slot Tersisa)`,
      tone: 'success',
    };
  }

  function renderSlotIndicator(targetEl, dateStr) {
    const info = evaluateDateSlots(dateStr);
    let badgeHtml = '';

    if (info.tone === 'success') {
      targetEl.className = 'mt-2 text-xs font-medium px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-between gap-2';
      badgeHtml = `
        <span class="inline-flex items-center gap-2">
          <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
          <span>${escapeHtml(formatIndonesianDate(dateStr))}</span>
        </span>
        <span class="font-bold text-emerald-700 shrink-0">${escapeHtml(info.statusText)}</span>
      `;
    } else if (info.tone === 'warning') {
      targetEl.className = 'mt-2 text-xs font-medium px-3.5 py-2.5 rounded-xl bg-[#FEF3C7] border border-[#D97706]/40 text-[#7C2D12] flex items-center justify-between gap-2';
      badgeHtml = `
        <span class="inline-flex items-center gap-2">
          <span class="w-2 h-2 rounded-full bg-[#D97706] animate-pulse"></span>
          <span>${escapeHtml(formatIndonesianDate(dateStr))}</span>
        </span>
        <span class="font-bold text-[#991B1B] shrink-0">${escapeHtml(info.statusText)}</span>
      `;
    } else {
      targetEl.className = 'mt-2 text-xs font-medium px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-[#991B1B] flex items-center justify-between gap-2';
      badgeHtml = `
        <span class="inline-flex items-center gap-2">
          <span class="w-2 h-2 rounded-full bg-red-600"></span>
          <span>Tanggal Tidak Memenuhi Syarat</span>
        </span>
        <span class="font-bold shrink-0">${escapeHtml(info.statusText)}</span>
      `;
    }

    targetEl.innerHTML = badgeHtml;
  }

  function syncDateInputs(newDateStr) {
    const minDate = getMinBookingDateStr();
    dom.quickDateInput.min = minDate;
    dom.bookingDate.min = minDate;
    dom.quickDateInput.value = newDateStr;
    dom.bookingDate.value = newDateStr;
    renderSlotIndicator(dom.quickSlotStatus, newDateStr);
    renderSlotIndicator(dom.bookingDateSlotBadge, newDateStr);
  }

  // -------------------- STOREFRONT RENDERING: CATEGORY FILTER & MENU GRID --------------------
  function renderCategoryFilters() {
    dom.categoryFilterBar.innerHTML = CATEGORIES.map((cat) => {
      const count =
        cat === 'Semua Menu'
          ? state.menus.length
          : state.menus.filter((m) => m.category === cat).length;
      const isActive = state.activeCategory === cat;
      const activeClasses = isActive
        ? 'bg-[#7C2D12] text-[#FFFBEB] border-[#7C2D12] shadow-md shadow-[#7C2D12]/15'
        : 'bg-white text-[#57534E] border-[#7C2D12]/15 hover:border-[#D97706] hover:text-[#7C2D12]';

      return `
        <button
          type="button"
          data-category="${escapeHtml(cat)}"
          role="tab"
          aria-selected="${isActive}"
          class="category-pill px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-all inline-flex items-center gap-1.5 ${activeClasses}"
        >
          <span>${escapeHtml(cat)}</span>
          <span class="text-[11px] px-1.5 py-0.5 rounded-full ${isActive ? 'bg-[#F59E0B] text-[#1C1917]' : 'bg-[#FAF7F2] text-[#7C2D12]'}">${count}</span>
        </button>
      `;
    }).join('');
  }

  function renderMenuGrid() {
    const filtered =
      state.activeCategory === 'Semua Menu'
        ? state.menus
        : state.menus.filter((m) => m.category === state.activeCategory);

    if (filtered.length === 0) {
      dom.menuGrid.innerHTML = `
        <div class="col-span-full text-center py-14 bg-white rounded-3xl border border-dashed border-[#7C2D12]/25">
          <p class="font-serif text-xl font-bold text-[#7C2D12]">Belum ada menu di kategori ini</p>
          <p class="text-sm text-[#57534E] mt-1">Pilih kategori lain atau tambahkan paket baru melalui Mode Admin (Demo).</p>
        </div>
      `;
      return;
    }

    dom.menuGrid.innerHTML = filtered
      .map((item) => {
        const currentQty = state.cardQuantities[item.id] ?? item.minOrder;
        const isBelowMin = currentQty < item.minOrder;
        return `
          <article class="menu-card bg-white rounded-3xl border border-[#7C2D12]/12 overflow-hidden flex flex-col shadow-sm">
            <!-- Image Header -->
            <div class="relative aspect-[16/10] overflow-hidden bg-stone-200">
              <img
                src="${escapeHtml(item.image || '')}"
                alt="${escapeHtml(item.name)}"
                class="menu-card-img w-full h-full object-cover"
                loading="lazy"
                onerror="window.handleImageFallback(this, '${escapeHtml(item.name)}')"
              />
              <div class="absolute inset-0 bg-gradient-to-t from-[#1C1917]/50 via-transparent to-transparent"></div>

              <div class="absolute top-3.5 left-3.5 flex flex-wrap gap-1.5">
                <span class="px-3 py-1 rounded-full bg-white/95 backdrop-blur-sm text-[#7C2D12] text-[11px] font-bold shadow-sm">
                  ${escapeHtml(item.category)}
                </span>
                ${
                  item.badge
                    ? `<span class="px-2.5 py-1 rounded-full bg-[#F59E0B] text-[#1C1917] text-[11px] font-bold shadow-sm">${escapeHtml(item.badge)}</span>`
                    : ''
                }
              </div>

              <span class="absolute bottom-3 left-3.5 px-2.5 py-1 rounded-lg bg-[#1C1917]/80 backdrop-blur-sm text-[#FFFBEB] text-[11px] font-semibold">
                Min. order: ${item.minOrder} ${escapeHtml(item.unit)}
              </span>
            </div>

            <!-- Card Body -->
            <div class="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
              <div>
                <h3 class="font-serif text-xl font-bold text-[#1C1917] leading-snug">
                  ${escapeHtml(item.name)}
                </h3>
                <p class="text-xs sm:text-sm text-[#57534E] leading-relaxed mt-2">
                  ${escapeHtml(item.description)}
                </p>
              </div>

              <!-- Price + Stepper + Add to Cart -->
              <div class="pt-4 border-t border-stone-100 space-y-3.5">
                <div class="flex items-baseline justify-between">
                  <div>
                    <span class="text-xl sm:text-2xl font-bold text-[#7C2D12]">${formatRupiah(item.price)}</span>
                    <span class="text-xs text-[#57534E] font-medium"> / ${escapeHtml(item.unit)}</span>
                  </div>
                  <span class="text-xs font-semibold text-[#D97706]">
                    Est. ${formatRupiah(item.price * currentQty)}
                  </span>
                </div>

                <div class="flex items-center gap-2.5">
                  <!-- Quantity Stepper -->
                  <div class="inline-flex items-center rounded-xl border border-[#7C2D12]/20 bg-[#FAF7F2] p-0.5 shrink-0">
                    <button
                      type="button"
                      data-action="dec-card"
                      data-id="${escapeHtml(item.id)}"
                      class="w-8 h-8 rounded-lg flex items-center justify-center text-[#7C2D12] hover:bg-white font-bold transition-colors"
                      aria-label="Kurangi jumlah ${escapeHtml(item.name)}"
                    >−</button>
                    <input
                      type="number"
                      min="1"
                      value="${currentQty}"
                      data-action="input-card"
                      data-id="${escapeHtml(item.id)}"
                      class="no-spinner w-12 text-center bg-transparent text-sm font-bold text-[#1C1917] focus:outline-none"
                      aria-label="Jumlah ${escapeHtml(item.name)}"
                    />
                    <button
                      type="button"
                      data-action="inc-card"
                      data-id="${escapeHtml(item.id)}"
                      class="w-8 h-8 rounded-lg flex items-center justify-center text-[#7C2D12] hover:bg-white font-bold transition-colors"
                      aria-label="Tambah jumlah ${escapeHtml(item.name)}"
                    >+</button>
                  </div>

                  <button
                    type="button"
                    data-action="add-cart"
                    data-id="${escapeHtml(item.id)}"
                    class="flex-1 py-2.5 px-4 rounded-xl bg-[#7C2D12] hover:bg-[#991B1B] text-[#FFFBEB] text-xs sm:text-sm font-bold transition-colors shadow-sm shadow-[#7C2D12]/20 flex items-center justify-center gap-1.5"
                  >
                    <span>+ Tambah ke Pesanan</span>
                  </button>
                </div>
                ${
                  isBelowMin
                    ? `<p class="text-[11px] text-[#991B1B] font-medium">Catatan demo: di bawah minimal order (${item.minOrder} ${escapeHtml(item.unit)}).</p>`
                    : ''
                }
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  // -------------------- CART & DRAWER LOGIC --------------------
  function getCartTotals() {
    let subtotal = 0;
    let totalPackages = 0;

    state.cart.forEach((entry) => {
      const menu = state.menus.find((m) => m.id === entry.menuId);
      if (!menu) return;
      subtotal += menu.price * entry.qty;
      totalPackages += 1;
    });

    const dpAmount = Math.round(subtotal * 0.5);
    const balanceAmount = subtotal - dpAmount;

    return { subtotal, dpAmount, balanceAmount, totalPackages };
  }

  function updateCartBadge(animate = false) {
    const totalCount = state.cart.reduce((sum, entry) => sum + entry.qty, 0);
    dom.cartCountBadge.textContent = totalCount;

    if (animate) {
      dom.cartCountBadge.classList.remove('badge-pop');
      void dom.cartCountBadge.offsetWidth; // trigger reflow
      dom.cartCountBadge.classList.add('badge-pop');
    }
  }

  function addToCart(menuId, qtyToAdd) {
    const menu = state.menus.find((m) => m.id === menuId);
    if (!menu) return;

    const cleanQty = Math.max(1, parseInt(qtyToAdd, 10) || menu.minOrder);
    const existing = state.cart.find((c) => c.menuId === menuId);

    if (existing) {
      existing.qty += cleanQty;
    } else {
      state.cart.push({ menuId, qty: cleanQty });
    }

    saveCart();
    updateCartBadge(true);
    renderDrawerCart();

    showToast(`${cleanQty} ${menu.unit} ${menu.name} ditambahkan ke pesanan`, {
      actionLabel: 'Lihat Keranjang',
      onAction: openBookingDrawer,
    });
  }

  function updateCartItemQty(menuId, newQty) {
    const idx = state.cart.findIndex((c) => c.menuId === menuId);
    if (idx === -1) return;

    const parsed = parseInt(newQty, 10);
    if (!parsed || parsed <= 0) {
      state.cart.splice(idx, 1);
    } else {
      state.cart[idx].qty = parsed;
    }

    saveCart();
    updateCartBadge();
    renderDrawerCart();
  }

  function renderDrawerCart() {
    // Prune cart items whose menu might have been deleted in admin mode
    state.cart = state.cart.filter((entry) => state.menus.some((m) => m.id === entry.menuId));
    saveCart();

    if (state.cart.length === 0) {
      dom.clearCartBtn.classList.add('hidden');
      dom.drawerSummaryBox.classList.add('hidden');
      dom.drawerCartItems.innerHTML = `
        <div class="bg-white rounded-2xl border border-dashed border-[#7C2D12]/25 p-6 text-center space-y-2.5">
          <div class="w-11 h-11 rounded-full bg-[#FEF3C7] text-[#7C2D12] flex items-center justify-center mx-auto">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
          </div>
          <p class="font-serif font-bold text-[#1C1917]">Keranjang pesanan masih kosong</p>
          <p class="text-xs text-[#57534E]">Silakan pilih minimal 1 paket dari daftar menu andalan kami terlebih dahulu.</p>
          <a href="#menu" id="emptyCartBrowseLink" class="inline-block mt-1 px-4 py-2 rounded-full bg-[#7C2D12] text-[#FFFBEB] text-xs font-bold hover:bg-[#991B1B]">
            Jelajahi Menu Pilihan
          </a>
        </div>
      `;
      const browseLink = document.getElementById('emptyCartBrowseLink');
      if (browseLink) {
        browseLink.addEventListener('click', () => {
          closeBookingDrawer();
          if (state.isAdminMode) setAdminMode(false);
        });
      }
      return;
    }

    dom.clearCartBtn.classList.remove('hidden');
    dom.drawerSummaryBox.classList.remove('hidden');

    dom.drawerCartItems.innerHTML = state.cart
      .map((entry) => {
        const menu = state.menus.find((m) => m.id === entry.menuId);
        if (!menu) return '';
        const lineTotal = menu.price * entry.qty;
        const belowMin = entry.qty < menu.minOrder;

        return `
          <div class="bg-white rounded-2xl border border-[#7C2D12]/12 p-3.5 flex gap-3.5 items-start shadow-xs">
            <img
              src="${escapeHtml(menu.image || '')}"
              alt="${escapeHtml(menu.name)}"
              class="w-16 h-16 rounded-xl object-cover shrink-0 bg-stone-200"
              onerror="window.handleImageFallback(this, '${escapeHtml(menu.name)}')"
            />
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-2">
                <h4 class="font-semibold text-sm text-[#1C1917] leading-snug">${escapeHtml(menu.name)}</h4>
                <button
                  type="button"
                  data-cart-action="remove"
                  data-id="${escapeHtml(menu.id)}"
                  class="text-xs text-stone-400 hover:text-[#991B1B] font-semibold shrink-0"
                  title="Hapus paket"
                >Hapus</button>
              </div>
              <p class="text-xs text-[#57534E] mt-0.5">${formatRupiah(menu.price)} / ${escapeHtml(menu.unit)}</p>
              ${
                belowMin
                  ? `<p class="text-[11px] text-[#991B1B] font-medium mt-1">Info: Minimal order normal ${menu.minOrder} ${escapeHtml(menu.unit)}</p>`
                  : ''
              }
              <div class="mt-2.5 flex items-center justify-between gap-2">
                <div class="inline-flex items-center rounded-lg border border-stone-200 bg-[#FAF7F2]">
                  <button
                    type="button"
                    data-cart-action="dec"
                    data-id="${escapeHtml(menu.id)}"
                    class="w-7 h-7 flex items-center justify-center text-[#7C2D12] font-bold hover:bg-white rounded-l-lg"
                  >−</button>
                  <span class="px-2.5 text-xs font-bold text-[#1C1917]">${entry.qty} ${escapeHtml(menu.unit)}</span>
                  <button
                    type="button"
                    data-cart-action="inc"
                    data-id="${escapeHtml(menu.id)}"
                    class="w-7 h-7 flex items-center justify-center text-[#7C2D12] font-bold hover:bg-white rounded-r-lg"
                  >+</button>
                </div>
                <span class="text-sm font-bold text-[#7C2D12]">${formatRupiah(lineTotal)}</span>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    const { subtotal, dpAmount, balanceAmount } = getCartTotals();
    dom.summarySubtotal.textContent = formatRupiah(subtotal);
    dom.summaryDp.textContent = formatRupiah(dpAmount);
    dom.summaryBalance.textContent = formatRupiah(balanceAmount);
  }

  function openBookingDrawer() {
    renderDrawerCart();
    renderSlotIndicator(dom.bookingDateSlotBadge, dom.bookingDate.value);
    dom.bookingFormError.classList.add('hidden');

    dom.bookingDrawerOverlay.classList.remove('hidden');
    dom.bookingDrawerOverlay.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => {
      dom.bookingDrawerBackdrop.classList.remove('opacity-0');
      dom.bookingDrawerPanel.classList.remove('translate-x-full');
    });
    document.body.classList.add('overflow-hidden');
  }

  function closeBookingDrawer() {
    dom.bookingDrawerBackdrop.classList.add('opacity-0');
    dom.bookingDrawerPanel.classList.add('translate-x-full');
    setTimeout(() => {
      dom.bookingDrawerOverlay.classList.add('hidden');
      dom.bookingDrawerOverlay.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('overflow-hidden');
    }, 300);
  }

  // -------------------- BOOKING SUBMISSION & WHATSAPP RECEIPT --------------------
  function generateBookingCode() {
    const year = new Date().getFullYear();
    let code = '';
    do {
      const rand = Math.floor(100 + Math.random() * 900);
      code = `BKG-${year}-${rand}`;
    } while (state.bookings.some((b) => b.id === code));
    return code;
  }

  function buildWhatsAppMessage(booking) {
    const itemsLines = booking.items
      .map(
        (it, idx) =>
          `${idx + 1}. ${it.name} (${it.qty} ${it.unit} × ${formatRupiah(it.price)}) = ${formatRupiah(it.price * it.qty)}`
      )
      .join('\n');

    const msg = [
      `*KONFIRMASI BOOKING DAPUR NUSANTARA CATERING*`,
      `Kode Booking: *${booking.id}*`,
      `Status: ${booking.status}`,
      ``,
      `*Detail Acara:*`,
      `• Tanggal: ${formatIndonesianDate(booking.eventDate)}`,
      `• Sesi Antar: ${booking.session}`,
      `• Jenis Acara: ${booking.eventType}`,
      ``,
      `*Data Pemesan:*`,
      `• Nama: ${booking.customerName}`,
      `• No. WhatsApp: ${booking.customerWhatsapp}`,
      `• Alamat: ${booking.deliveryAddress}`,
      booking.notes ? `• Catatan: ${booking.notes}` : null,
      ``,
      `*Rincian Pesanan:*`,
      itemsLines,
      ``,
      `• Total Pesanan: *${formatRupiah(booking.subtotal)}*`,
      `• DP 50% (Kunci Jadwal): *${formatRupiah(booking.dpAmount)}*`,
      `• Sisa Pelunasan saat Pengiriman: ${formatRupiah(booking.balanceAmount)}`,
      ``,
      `Mohon info nomor rekening untuk transfer DP 50%. Terima kasih!`,
    ]
      .filter((line) => line !== null)
      .join('\n');

    return `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  }

  function showReceiptModal(booking) {
    dom.receiptCode.textContent = booking.id;

    const itemsRows = booking.items
      .map(
        (it) => `
        <div class="flex justify-between gap-3 py-1.5 border-b border-stone-100 last:border-b-0">
          <div>
            <p class="font-semibold text-[#1C1917]">${escapeHtml(it.name)}</p>
            <p class="text-xs text-[#57534E]">${it.qty} ${escapeHtml(it.unit)} × ${formatRupiah(it.price)}</p>
          </div>
          <span class="font-semibold text-[#1C1917] shrink-0">${formatRupiah(it.price * it.qty)}</span>
        </div>
      `
      )
      .join('');

    dom.receiptDetailsBody.innerHTML = `
      <div class="grid grid-cols-2 gap-3 bg-[#FAF7F2] p-4 rounded-2xl border border-[#7C2D12]/10 text-xs">
        <div>
          <span class="text-[#57534E] block">Tanggal Acara</span>
          <span class="font-bold text-[#1C1917]">${escapeHtml(formatIndonesianDate(booking.eventDate))}</span>
        </div>
        <div>
          <span class="text-[#57534E] block">Sesi Pengiriman</span>
          <span class="font-bold text-[#7C2D12]">${escapeHtml(booking.session)}</span>
        </div>
        <div>
          <span class="text-[#57534E] block">Pemesan</span>
          <span class="font-bold text-[#1C1917]">${escapeHtml(booking.customerName)}</span>
        </div>
        <div>
          <span class="text-[#57534E] block">Jenis Acara</span>
          <span class="font-bold text-[#1C1917]">${escapeHtml(booking.eventType)}</span>
        </div>
        <div class="col-span-2">
          <span class="text-[#57534E] block">Alamat Pengiriman</span>
          <span class="font-medium text-[#1C1917]">${escapeHtml(booking.deliveryAddress)}</span>
        </div>
      </div>

      <div>
        <h3 class="text-xs font-bold uppercase tracking-wider text-[#57534E] mb-2">Rincian Paket</h3>
        <div class="space-y-1">${itemsRows}</div>
      </div>

      <div class="bg-[#FFFBEB] border border-[#D97706]/35 rounded-2xl p-4 space-y-1.5">
        <div class="flex justify-between text-xs text-[#57534E]">
          <span>Total Nilai Pesanan</span>
          <span class="font-semibold text-[#1C1917]">${formatRupiah(booking.subtotal)}</span>
        </div>
        <div class="flex justify-between items-center text-sm font-bold text-[#7C2D12]">
          <span>Uang Muka / DP (50%)</span>
          <span class="text-base">${formatRupiah(booking.dpAmount)}</span>
        </div>
        <div class="flex justify-between text-xs text-[#57534E]">
          <span>Sisa Pelunasan saat Pengiriman</span>
          <span class="font-semibold text-[#1C1917]">${formatRupiah(booking.balanceAmount)}</span>
        </div>
      </div>
    `;

    dom.receiptWhatsappBtn.href = buildWhatsAppMessage(booking);
    dom.receiptModal.classList.remove('hidden');
    dom.receiptModal.classList.add('flex');
  }

  function closeReceiptModal() {
    dom.receiptModal.classList.add('hidden');
    dom.receiptModal.classList.remove('flex');
  }

  function handleBookingSubmit(e) {
    e.preventDefault();
    dom.bookingFormError.classList.add('hidden');

    if (state.cart.length === 0) {
      dom.bookingFormError.textContent = 'Keranjang masih kosong. Silakan tambahkan paket menu terlebih dahulu.';
      dom.bookingFormError.classList.remove('hidden');
      return;
    }

    const eventDate = dom.bookingDate.value;
    const slotInfo = evaluateDateSlots(eventDate);
    if (!slotInfo.valid) {
      dom.bookingFormError.textContent = `Tanggal tidak valid: ${slotInfo.statusText}.`;
      dom.bookingFormError.classList.remove('hidden');
      return;
    }

    const customerName = dom.customerName.value.trim();
    const customerWhatsapp = dom.customerWhatsapp.value.trim();
    const deliveryAddress = dom.deliveryAddress.value.trim();

    if (!customerName || !customerWhatsapp || !deliveryAddress) {
      dom.bookingFormError.textContent = 'Mohon lengkapi nama pemesan, nomor WhatsApp, dan alamat pengiriman.';
      dom.bookingFormError.classList.remove('hidden');
      return;
    }

    const orderItems = state.cart
      .map((entry) => {
        const menu = state.menus.find((m) => m.id === entry.menuId);
        if (!menu) return null;
        return {
          menuId: menu.id,
          name: menu.name,
          unit: menu.unit,
          price: menu.price,
          qty: entry.qty,
        };
      })
      .filter(Boolean);

    const { subtotal, dpAmount, balanceAmount } = getCartTotals();

    const newBooking = {
      id: generateBookingCode(),
      createdAt: getOffsetDateStr(0),
      eventDate,
      session: dom.bookingSession.value,
      eventType: dom.bookingEventType.value,
      customerName,
      customerWhatsapp,
      deliveryAddress,
      notes: dom.bookingNotes.value.trim(),
      items: orderItems,
      subtotal,
      dpAmount,
      balanceAmount,
      status: 'Menunggu DP',
    };

    state.bookings.push(newBooking);
    state.cart = [];
    saveBookings();
    saveCart();

    updateCartBadge();
    renderDrawerCart();
    syncDateInputs(eventDate);
    if (state.isAdminMode) {
      renderAdminDashboard();
    }

    dom.bookingForm.reset();
    syncDateInputs(eventDate);
    closeBookingDrawer();
    showReceiptModal(newBooking);
    showToast(`Booking ${newBooking.id} berhasil dibuat!`);
  }

  // -------------------- ADMIN DEMO MODE --------------------
  function setAdminMode(enabled) {
    state.isAdminMode = enabled;
    if (enabled) {
      dom.storefrontView.classList.add('hidden');
      dom.adminView.classList.remove('hidden');
      dom.adminModeToggleBtn.setAttribute('aria-pressed', 'true');
      dom.adminModeToggleBtn.classList.add('bg-[#F59E0B]', 'text-[#1C1917]', 'border-[#D97706]');
      dom.adminModeToggleBtn.classList.remove('bg-white/80', 'text-[#7C2D12]');
      dom.adminToggleLabel.textContent = 'Keluar Mode Admin';
      dom.adminToggleLabelMobile.textContent = 'Tutup';
      renderAdminDashboard();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      dom.adminView.classList.add('hidden');
      dom.storefrontView.classList.remove('hidden');
      dom.adminModeToggleBtn.setAttribute('aria-pressed', 'false');
      dom.adminModeToggleBtn.classList.remove('bg-[#F59E0B]', 'text-[#1C1917]', 'border-[#D97706]');
      dom.adminModeToggleBtn.classList.add('bg-white/80', 'text-[#7C2D12]');
      dom.adminToggleLabel.textContent = 'Mode Admin (Demo)';
      dom.adminToggleLabelMobile.textContent = 'Admin';
      renderCategoryFilters();
      renderMenuGrid();
      syncDateInputs(dom.quickDateInput.value || getOffsetDateStr(3));
    }
  }

  function setAdminTab(tab) {
    state.activeAdminTab = tab;
    if (tab === 'bookings') {
      dom.adminBookingsPanel.classList.remove('hidden');
      dom.adminMenusPanel.classList.add('hidden');
      dom.adminTabBookings.className = 'px-5 py-2.5 rounded-xl text-sm font-bold bg-[#7C2D12] text-[#FFFBEB] shadow-sm transition-all';
      dom.adminTabMenus.className = 'px-5 py-2.5 rounded-xl text-sm font-bold bg-white text-[#57534E] border border-[#7C2D12]/15 hover:text-[#7C2D12] transition-all';
    } else {
      dom.adminBookingsPanel.classList.add('hidden');
      dom.adminMenusPanel.classList.remove('hidden');
      dom.adminTabMenus.className = 'px-5 py-2.5 rounded-xl text-sm font-bold bg-[#7C2D12] text-[#FFFBEB] shadow-sm transition-all';
      dom.adminTabBookings.className = 'px-5 py-2.5 rounded-xl text-sm font-bold bg-white text-[#57534E] border border-[#7C2D12]/15 hover:text-[#7C2D12] transition-all';
    }
  }

  function renderAdminKpis() {
    const totalBookings = state.bookings.length;
    const waitingDp = state.bookings.filter((b) => b.status === 'Menunggu DP').length;
    const scheduledRevenue = state.bookings
      .filter((b) => b.status === 'Terjadwal' || b.status === 'Selesai')
      .reduce((sum, b) => sum + b.subtotal, 0);

    dom.adminKpiGrid.innerHTML = `
      <div class="bg-white rounded-2xl p-4 sm:p-5 border border-[#7C2D12]/12 shadow-xs">
        <span class="text-xs font-semibold text-[#57534E]">Total Booking Masuk</span>
        <p class="font-serif text-2xl sm:text-3xl font-bold text-[#7C2D12] mt-1">${totalBookings}</p>
      </div>
      <div class="bg-white rounded-2xl p-4 sm:p-5 border border-[#7C2D12]/12 shadow-xs">
        <span class="text-xs font-semibold text-[#57534E]">Menunggu Konfirmasi DP</span>
        <p class="font-serif text-2xl sm:text-3xl font-bold text-[#D97706] mt-1">${waitingDp}</p>
      </div>
      <div class="bg-white rounded-2xl p-4 sm:p-5 border border-[#7C2D12]/12 shadow-xs">
        <span class="text-xs font-semibold text-[#57534E]">Omzet Terjadwal &amp; Selesai</span>
        <p class="font-serif text-xl sm:text-2xl font-bold text-emerald-700 mt-1">${formatRupiah(scheduledRevenue)}</p>
      </div>
      <div class="bg-white rounded-2xl p-4 sm:p-5 border border-[#7C2D12]/12 shadow-xs">
        <span class="text-xs font-semibold text-[#57534E]">Paket Menu Aktif</span>
        <p class="font-serif text-2xl sm:text-3xl font-bold text-[#1C1917] mt-1">${state.menus.length}</p>
      </div>
    `;
  }

  function renderAdminBookingsTable() {
    const sorted = [...state.bookings].sort((a, b) => a.eventDate.localeCompare(b.eventDate));
    const filtered =
      state.adminStatusFilter === 'Semua'
        ? sorted
        : sorted.filter((b) => b.status === state.adminStatusFilter);

    if (filtered.length === 0) {
      dom.adminBookingsTableBody.innerHTML = `
        <tr>
          <td colspan="6" class="py-10 text-center text-[#57534E]">
            Belum ada data booking untuk filter status ini.
          </td>
        </tr>
      `;
      return;
    }

    dom.adminBookingsTableBody.innerHTML = filtered
      .map((b) => {
        const statusBadgeColor =
          b.status === 'Selesai'
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
            : b.status === 'Terjadwal'
            ? 'bg-blue-50 text-blue-800 border-blue-200'
            : 'bg-[#FEF3C7] text-[#7C2D12] border-[#D97706]/40';

        const menuListHtml = b.items
          .map((it) => `<li class="text-xs text-[#1C1917]">• <strong>${it.qty} ${escapeHtml(it.unit)}</strong> ${escapeHtml(it.name)}</li>`)
          .join('');

        return `
          <tr class="hover:bg-[#FAF7F2]/60 transition-colors align-top">
            <td class="py-4 px-4">
              <span class="font-mono text-xs font-bold text-[#7C2D12] bg-[#FAF7F2] px-2 py-0.5 rounded border border-[#7C2D12]/15 inline-block">${escapeHtml(b.id)}</span>
              <p class="font-bold text-[#1C1917] mt-1.5 text-xs sm:text-sm">${escapeHtml(formatIndonesianDate(b.eventDate))}</p>
              <p class="text-xs text-[#D97706] font-semibold mt-0.5">${escapeHtml(b.session)}</p>
              <span class="inline-block mt-1 text-[11px] px-2 py-0.5 rounded bg-stone-100 text-[#57534E]">${escapeHtml(b.eventType)}</span>
            </td>
            <td class="py-4 px-4 max-w-[220px]">
              <p class="font-bold text-[#1C1917]">${escapeHtml(b.customerName)}</p>
              <p class="text-xs text-emerald-700 font-semibold mt-0.5">WA: ${escapeHtml(b.customerWhatsapp)}</p>
              <p class="text-xs text-[#57534E] mt-1 leading-snug">${escapeHtml(b.deliveryAddress)}</p>
              ${b.notes ? `<p class="text-[11px] italic text-[#7C2D12] mt-1">Catatan: ${escapeHtml(b.notes)}</p>` : ''}
            </td>
            <td class="py-4 px-4">
              <ul class="space-y-1">${menuListHtml}</ul>
            </td>
            <td class="py-4 px-4 whitespace-nowrap">
              <p class="font-bold text-[#1C1917]">${formatRupiah(b.subtotal)}</p>
              <p class="text-xs text-[#7C2D12] font-semibold mt-0.5">DP 50%: ${formatRupiah(b.dpAmount)}</p>
            </td>
            <td class="py-4 px-4">
              <select
                data-booking-status="${escapeHtml(b.id)}"
                class="px-3 py-1.5 rounded-xl text-xs font-bold border focus:outline-none focus:ring-2 focus:ring-[#D97706] ${statusBadgeColor}"
                aria-label="Ubah status booking ${escapeHtml(b.id)}"
              >
                <option value="Menunggu DP" ${b.status === 'Menunggu DP' ? 'selected' : ''}>Menunggu DP</option>
                <option value="Terjadwal" ${b.status === 'Terjadwal' ? 'selected' : ''}>Terjadwal</option>
                <option value="Selesai" ${b.status === 'Selesai' ? 'selected' : ''}>Selesai</option>
              </select>
            </td>
            <td class="py-4 px-4 text-right whitespace-nowrap">
              <button
                type="button"
                data-delete-booking="${escapeHtml(b.id)}"
                class="text-xs font-semibold text-stone-400 hover:text-[#991B1B] px-2 py-1 rounded-lg hover:bg-red-50 transition-colors"
                title="Hapus jadwal demo"
              >
                Hapus
              </button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function renderAdminMenuList() {
    dom.adminMenuList.innerHTML = state.menus
      .map(
        (m) => `
        <div class="bg-white rounded-2xl border border-[#7C2D12]/12 p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between shadow-xs">
          <div class="flex items-start gap-3.5 min-w-0">
            <img
              src="${escapeHtml(m.image || '')}"
              alt="${escapeHtml(m.name)}"
              class="w-16 h-16 rounded-xl object-cover shrink-0 bg-stone-200"
              onerror="window.handleImageFallback(this, '${escapeHtml(m.name)}')"
            />
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#7C2D12]">${escapeHtml(m.category)}</span>
                <span class="text-[11px] text-[#57534E]">Min. ${m.minOrder} ${escapeHtml(m.unit)}</span>
              </div>
              <h3 class="font-serif font-bold text-base text-[#1C1917] mt-1">${escapeHtml(m.name)}</h3>
              <p class="text-xs text-[#57534E] line-clamp-2 mt-0.5">${escapeHtml(m.description)}</p>
              <p class="text-sm font-bold text-[#7C2D12] mt-1">${formatRupiah(m.price)} <span class="text-xs font-normal text-[#57534E]">/ ${escapeHtml(m.unit)}</span></p>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              data-edit-menu="${escapeHtml(m.id)}"
              class="px-3 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#FEF3C7] text-[#7C2D12] text-xs font-bold border border-[#7C2D12]/15 transition-colors"
            >
              Edit
            </button>
            <button
              type="button"
              data-delete-menu="${escapeHtml(m.id)}"
              class="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-[#991B1B] text-xs font-bold transition-colors"
            >
              Hapus
            </button>
          </div>
        </div>
      `
      )
      .join('');
  }

  function renderAdminDashboard() {
    renderAdminKpis();
    renderAdminBookingsTable();
    renderAdminMenuList();
  }

  function resetMenuForm() {
    dom.editMenuId.value = '';
    dom.adminMenuForm.reset();
    dom.menuUnitInput.value = 'box';
    dom.menuMinOrderInput.value = 15;
    dom.menuFormTitle.textContent = 'Tambah Menu Baru';
    dom.saveMenuBtn.textContent = 'Simpan Menu ke Katalog';
    dom.cancelEditMenuBtn.classList.add('hidden');
  }

  function populateMenuFormForEdit(menuId) {
    const menu = state.menus.find((m) => m.id === menuId);
    if (!menu) return;

    dom.editMenuId.value = menu.id;
    dom.menuNameInput.value = menu.name;
    dom.menuCategoryInput.value = menu.category;
    dom.menuUnitInput.value = menu.unit;
    dom.menuPriceInput.value = menu.price;
    dom.menuMinOrderInput.value = menu.minOrder;
    dom.menuImageInput.value = menu.image || '';
    dom.menuDescInput.value = menu.description;

    dom.menuFormTitle.textContent = 'Edit Paket Menu';
    dom.saveMenuBtn.textContent = 'Perbarui Menu';
    dom.cancelEditMenuBtn.classList.remove('hidden');
    dom.menuNameInput.focus();
  }

  function handleAdminMenuSubmit(e) {
    e.preventDefault();
    const editingId = dom.editMenuId.value.trim();
    const name = dom.menuNameInput.value.trim();
    const category = dom.menuCategoryInput.value;
    const unit = dom.menuUnitInput.value.trim() || 'box';
    const price = Math.max(1000, parseInt(dom.menuPriceInput.value, 10) || 0);
    const minOrder = Math.max(1, parseInt(dom.menuMinOrderInput.value, 10) || 1);
    const image =
      dom.menuImageInput.value.trim() ||
      'https://images.unsplash.com/photo-1694141252774-c937d97641da?auto=format&fit=crop&w=900&q=80';
    const description = dom.menuDescInput.value.trim();

    if (!name || !description) return;

    if (editingId) {
      const idx = state.menus.findIndex((m) => m.id === editingId);
      if (idx !== -1) {
        state.menus[idx] = {
          ...state.menus[idx],
          name,
          category,
          unit,
          price,
          minOrder,
          image,
          description,
        };
        state.cardQuantities[editingId] = minOrder;
        showToast(`Menu "${name}" berhasil diperbarui.`);
      }
    } else {
      const newId = `menu-${Date.now()}`;
      state.menus.push({
        id: newId,
        name,
        category,
        unit,
        price,
        minOrder,
        badge: 'Menu Baru',
        image,
        description,
      });
      state.cardQuantities[newId] = minOrder;
      showToast(`Menu baru "${name}" ditambahkan ke katalog.`);
    }

    saveMenus();
    resetMenuForm();
    renderAdminDashboard();
    renderCategoryFilters();
    renderMenuGrid();
  }

  function resetDemoData() {
    state.menus = getDefaultMenus();
    state.bookings = getDefaultBookings();
    state.cart = [];
    state.cardQuantities = {};
    state.menus.forEach((m) => {
      state.cardQuantities[m.id] = m.minOrder;
    });

    saveMenus();
    saveBookings();
    saveCart();

    resetMenuForm();
    updateCartBadge();
    renderCategoryFilters();
    renderMenuGrid();
    renderDrawerCart();
    syncDateInputs(getOffsetDateStr(3));
    if (state.isAdminMode) {
      renderAdminDashboard();
    }
    showToast('Data demo berhasil direset ke pengaturan awal.');
  }

  // -------------------- EVENT LISTENERS --------------------
  function bindEvents() {
    // Mobile nav toggle
    dom.mobileMenuBtn.addEventListener('click', () => {
      const isHidden = dom.mobileNavPanel.classList.contains('hidden');
      dom.mobileNavPanel.classList.toggle('hidden');
      dom.mobileMenuBtn.setAttribute('aria-expanded', String(isHidden));
    });

    document.querySelectorAll('.mobile-nav-link, .nav-link, #brandLogoLink').forEach((link) => {
      link.addEventListener('click', () => {
        if (state.isAdminMode) setAdminMode(false);
        dom.mobileNavPanel.classList.add('hidden');
      });
    });

    // Category Filter Pills
    dom.categoryFilterBar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-category]');
      if (!btn) return;
      state.activeCategory = btn.getAttribute('data-category');
      renderCategoryFilters();
      renderMenuGrid();
    });

    // Menu Grid Actions (Stepper & Add to Cart)
    dom.menuGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const id = btn.getAttribute('data-id');
      const menu = state.menus.find((m) => m.id === id);
      if (!menu) return;

      const currentQty = state.cardQuantities[id] ?? menu.minOrder;

      if (action === 'inc-card') {
        state.cardQuantities[id] = currentQty + 1;
        renderMenuGrid();
      } else if (action === 'dec-card') {
        if (currentQty <= menu.minOrder) {
          showToast(`Minimal order paket ini adalah ${menu.minOrder} ${menu.unit}.`, {
            type: 'warning',
            duration: 2400,
          });
          return;
        }
        state.cardQuantities[id] = currentQty - 1;
        renderMenuGrid();
      } else if (action === 'add-cart') {
        addToCart(id, currentQty);
      }
    });

    dom.menuGrid.addEventListener('change', (e) => {
      const input = e.target.closest('input[data-action="input-card"]');
      if (!input) return;
      const id = input.getAttribute('data-id');
      const val = Math.max(1, parseInt(input.value, 10) || 1);
      state.cardQuantities[id] = val;
      renderMenuGrid();
    });

    // Drawer open / close
    dom.openCartBtn.addEventListener('click', openBookingDrawer);
    dom.heroBookingCta.addEventListener('click', openBookingDrawer);
    dom.quickProceedBookingBtn.addEventListener('click', () => {
      if (state.cart.length === 0) {
        showToast('Pilih paket menu terlebih dahulu, lalu lengkapi jadwal acara.', {
          type: 'warning',
          actionLabel: 'Buka Drawer',
          onAction: openBookingDrawer,
        });
        document.getElementById('menu').scrollIntoView({ behavior: 'smooth' });
        return;
      }
      openBookingDrawer();
    });

    dom.closeDrawerBtn.addEventListener('click', closeBookingDrawer);
    dom.bookingDrawerBackdrop.addEventListener('click', closeBookingDrawer);

    // Drawer Cart Item Controls
    dom.drawerCartItems.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cart-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-cart-action');
      const id = btn.getAttribute('data-id');
      const entry = state.cart.find((c) => c.menuId === id);
      if (!entry) return;

      if (action === 'inc') {
        updateCartItemQty(id, entry.qty + 1);
      } else if (action === 'dec') {
        updateCartItemQty(id, entry.qty - 1);
      } else if (action === 'remove') {
        updateCartItemQty(id, 0);
      }
    });

    dom.clearCartBtn.addEventListener('click', () => {
      state.cart = [];
      saveCart();
      updateCartBadge();
      renderDrawerCart();
      showToast('Daftar pesanan dikosongkan.', { type: 'warning' });
    });

    // Date Checkers (synced between Quick Checker and Drawer Date Input)
    dom.quickDateInput.addEventListener('change', (e) => {
      syncDateInputs(e.target.value);
    });
    dom.bookingDate.addEventListener('change', (e) => {
      syncDateInputs(e.target.value);
    });

    // Booking Submit
    dom.bookingForm.addEventListener('submit', handleBookingSubmit);

    // Receipt Modal
    dom.closeReceiptBtn.addEventListener('click', closeReceiptModal);
    dom.receiptModal.addEventListener('click', (e) => {
      if (e.target === dom.receiptModal) closeReceiptModal();
    });
    dom.printReceiptBtn.addEventListener('click', () => window.print());

    // Admin Mode Controls
    dom.adminModeToggleBtn.addEventListener('click', () => {
      setAdminMode(!state.isAdminMode);
    });
    dom.backToStoreBtn.addEventListener('click', () => setAdminMode(false));
    dom.resetDemoDataBtn.addEventListener('click', resetDemoData);

    dom.adminTabBookings.addEventListener('click', () => setAdminTab('bookings'));
    dom.adminTabMenus.addEventListener('click', () => setAdminTab('menus'));

    dom.adminStatusFilter.addEventListener('change', (e) => {
      state.adminStatusFilter = e.target.value;
      renderAdminBookingsTable();
    });

    // Admin Bookings Table Delegation
    dom.adminBookingsTableBody.addEventListener('change', (e) => {
      const select = e.target.closest('select[data-booking-status]');
      if (!select) return;
      const bookingId = select.getAttribute('data-booking-status');
      const booking = state.bookings.find((b) => b.id === bookingId);
      if (!booking) return;

      booking.status = select.value;
      saveBookings();
      renderAdminKpis();
      renderAdminBookingsTable();
      showToast(`Status ${bookingId} diubah ke "${booking.status}".`);
    });

    dom.adminBookingsTableBody.addEventListener('click', (e) => {
      const delBtn = e.target.closest('button[data-delete-booking]');
      if (!delBtn) return;
      const bookingId = delBtn.getAttribute('data-delete-booking');
      state.bookings = state.bookings.filter((b) => b.id !== bookingId);
      saveBookings();
      renderAdminDashboard();
      syncDateInputs(dom.quickDateInput.value);
      showToast(`Booking ${bookingId} dihapus dari daftar.`, { type: 'warning' });
    });

    // Admin Menu Form & List Delegation
    dom.adminMenuForm.addEventListener('submit', handleAdminMenuSubmit);
    dom.cancelEditMenuBtn.addEventListener('click', resetMenuForm);

    dom.adminMenuList.addEventListener('click', (e) => {
      const editBtn = e.target.closest('button[data-edit-menu]');
      if (editBtn) {
        populateMenuFormForEdit(editBtn.getAttribute('data-edit-menu'));
        return;
      }

      const delBtn = e.target.closest('button[data-delete-menu]');
      if (delBtn) {
        const menuId = delBtn.getAttribute('data-delete-menu');
        if (state.menus.length <= 1) {
          showToast('Minimal harus ada 1 menu aktif di katalog.', { type: 'error' });
          return;
        }
        state.menus = state.menus.filter((m) => m.id !== menuId);
        state.cart = state.cart.filter((c) => c.menuId !== menuId);
        saveMenus();
        saveCart();
        updateCartBadge();
        renderAdminDashboard();
        renderCategoryFilters();
        renderMenuGrid();
        showToast('Paket menu berhasil dihapus.', { type: 'warning' });
      }
    });

    // Escape key closes drawer or receipt modal
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!dom.receiptModal.classList.contains('hidden')) {
          closeReceiptModal();
        } else if (!dom.bookingDrawerOverlay.classList.contains('hidden')) {
          closeBookingDrawer();
        }
      }
    });
  }

  // -------------------- INITIALIZATION --------------------
  function init() {
    loadState();
    dom.footerYear.textContent = new Date().getFullYear();
    renderCategoryFilters();
    renderMenuGrid();
    updateCartBadge();
    renderDrawerCart();
    syncDateInputs(getOffsetDateStr(3)); // Default date: today + 3 days
    bindEvents();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
