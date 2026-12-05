const DEFAULT_DATA = {
  settings: {
    storeName: "الوسام للعطور",
    storeTagline: "فخامة العود والعطور الشرقية والفرنسية",
    whatsapp: "967781858622",
    adminPass: "Wesam@2026",
    bgColor: "#09090b",
    accentColor: "#D4AF37",
    marqueeEnabled: true,
    marqueeText: "✨ عطور أصلية بضمان الثبات • 🚚 توصيل سريع لجميع المحافظات • 💳 الدفع عند الاستلام أو عبر التحويل البنكي",
    codEnabled: true,
    bankEnabled: true,
    orderMode: "both",
    freeShippingEnabled: true,
    freeShippingThreshold: 20000,
    trackingEnabled: true,
    bankAccounts: [
      { id: 1, bank: "بنك العمقي / الكريمي", name: "متجر الوسام للعطور", number: "123456789" }
    ]
  },
  banners: [
    { id: 1, title: "تشكيلة الوسام الملكية", subtitle: "خصومات حصرية على أفخم العطور الشرقية", image: "A.png" }
  ],
  categories: ["عطور", "بخور", "دهن عود", "إكسسوارات"],
  products: [
    {
      id: 101,
      name: "عطر الوسام الملكي الخاص",
      price: 15000,
      size: "100 مل",
      stock: 5,
      category: "عطور",
      gender: "للجنسين",
      image: "A.png",
      description: "مزيج فاخر من العود الكمبودي المعتق مع لمسات العنبر والزعفران الفاخر، ثبات يدوم لأكثر من 24 ساعة."
    },
    {
      id: 102,
      name: "بخور ملكي فاخر",
      price: 8500,
      size: "50 جرام",
      stock: 8,
      category: "بخور",
      gender: "للجنسين",
      image: "A.png",
      description: "دقة عود مشبعة بأجود الزيوت العطرية الشرقية لتعطير المجالس والمناسبات الخاصة."
    }
  ],
  orders: []
};

function cloneDefaultData() {
  return JSON.parse(JSON.stringify(DEFAULT_DATA));
}

function normalizeStoreData(input) {
  const base = cloneDefaultData();
  const saved = input && typeof input === "object" ? input : {};
  const result = { ...base, ...saved };
  result.settings = { ...base.settings, ...(saved.settings || {}) };
  if (!Array.isArray(result.settings.bankAccounts)) result.settings.bankAccounts = base.settings.bankAccounts;
  if (!Array.isArray(result.banners)) result.banners = base.banners;
  if (!Array.isArray(result.categories)) result.categories = base.categories;
  if (!Array.isArray(result.products)) result.products = base.products;
  if (!Array.isArray(result.orders)) result.orders = [];
  const usedOrderCodes = new Set();
  result.orders.forEach(function (order, index) {
    let code = String(order.orderCode || "").toUpperCase();
    if (!/^#WS-\d{4}$/.test(code) || usedOrderCodes.has(code)) {
      let number = 1000 + (Math.abs(Number(order.id) || index + 1) % 9000);
      code = "#WS-" + String(number);
      while (usedOrderCodes.has(code)) {
        number = number >= 9999 ? 1000 : number + 1;
        code = "#WS-" + String(number);
      }
      order.orderCode = code;
    }
    if (!order.status || order.status === "جديد") order.status = "قيد المراجعة";
    if (typeof order.isNew !== "boolean") order.isNew = false;
    usedOrderCodes.add(code);
  });
  result.settings.codEnabled = result.settings.codEnabled !== false;
  result.settings.bankEnabled = result.settings.bankEnabled !== false;
  result.settings.marqueeEnabled = result.settings.marqueeEnabled !== false;
  result.settings.freeShippingEnabled = result.settings.freeShippingEnabled !== false;
  result.settings.trackingEnabled = result.settings.trackingEnabled !== false;
  result.settings.freeShippingThreshold = Math.max(0, Number(result.settings.freeShippingThreshold) || 20000);
  if (!["site", "whatsapp", "both"].includes(result.settings.orderMode)) result.settings.orderMode = "both";
  return result;
}

function getStoreData() {
  const saved = localStorage.getItem("alwesam_store_v1");
  let parsed = null;
  try {
    parsed = saved ? JSON.parse(saved) : null;
  } catch (error) {
    console.warn("تعذر قراءة بيانات المتجر المحفوظة؛ سيتم استخدام الإعدادات الافتراضية.", error);
  }
  const normalized = normalizeStoreData(parsed);
  const serialized = JSON.stringify(normalized);
  if (!saved || saved !== serialized) {
    try { localStorage.setItem("alwesam_store_v1", serialized); }
    catch (error) { console.warn("تعذر ترحيل بيانات المتجر المحفوظة إلى الصيغة الجديدة.", error); }
  }
  return normalized;
}

function saveStoreData(data) {
  const normalized = normalizeStoreData(data);
  localStorage.setItem("alwesam_store_v1", JSON.stringify(normalized));
  return normalized;
}

// Public Firestore listener only. Do not write customer orders or admin changes
// through a public database: open rules let any visitor read or alter those records.
window.firebaseCloud = (function () {
  let api = null, db = null, started = false;
  let onStore = null;
  const cloudStoreRef = () => api.doc(db, "store", "main");
  async function initialize() {
    const config = window.FIREBASE_CONFIG;
    if (!config || !config.apiKey || !config.projectId) return false;
    try {
      if (!api) {
        const [appSdk, fs] = await Promise.all([
          import("https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js"),
          import("https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js")
        ]);
        const app = appSdk.getApps().length ? appSdk.getApp() : appSdk.initializeApp(config);
        db = fs.getFirestore(app);
        api = fs;
      }
      if (!started) {
        started = true;
        api.onSnapshot(cloudStoreRef(), snap => {
          if (!snap.exists()) return;
          const local = getStoreData(), cloud = snap.data();
          const merged = normalizeStoreData({ ...local, ...cloud, orders: local.orders,
            settings: { ...local.settings, ...(cloud.settings || {}), adminPass: local.settings.adminPass } });
          localStorage.setItem("alwesam_store_v1", JSON.stringify(merged));
          if (onStore) onStore(merged);
        }, error => console.warn("Firestore store listener:", error.code || error.message));
      }
      return true;
    } catch (error) {
      console.warn("Firebase is unavailable; using local cache:", error.code || error.message);
      return false;
    }
  }
  return {
    initialize,
    isAdmin: () => false,
    setListeners(storeCallback) { onStore = storeCallback; },
    async saveStore() { return false; },
    async saveOrder() { return false; },
    async updateOrder() { return false; },
    async track(code) {
      if (!(await initialize())) return null;
      try {
        const snap = await api.getDoc(api.doc(db, "orderTracking", code));
        return snap.exists() ? { orderCode: code, ...snap.data() } : null;
      } catch (e) { console.warn("Cloud tracking lookup failed:", e.code || e.message); return null; }
    }
  };
})();
