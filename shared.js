window.__memoryStore = window.__memoryStore || Object.create(null);

function safeGetStorage(key) {
  try {
    const value = window.localStorage.getItem(key);
    if (value !== null) window.__memoryStore[key] = value;
    if (value !== null) return value;
  } catch (_) {}
  return Object.prototype.hasOwnProperty.call(window.__memoryStore, key) ? window.__memoryStore[key] : null;
}

function safeSetStorage(key, value) {
  const serialized = String(value);
  window.__memoryStore[key] = serialized;
  try { window.localStorage.setItem(key, serialized); return true; }
  catch (_) { return false; }
}

function safeRemoveStorage(key) {
  delete window.__memoryStore[key];
  try { window.localStorage.removeItem(key); return true; }
  catch (_) { return false; }
}

function safeGetSessionStorage(key) {
  const memoryKey = "session:" + key;
  try {
    const value = window.sessionStorage.getItem(key);
    if (value !== null) window.__memoryStore[memoryKey] = value;
    if (value !== null) return value;
  } catch (_) {}
  return Object.prototype.hasOwnProperty.call(window.__memoryStore, memoryKey) ? window.__memoryStore[memoryKey] : null;
}

function safeSetSessionStorage(key, value) {
  const memoryKey = "session:" + key;
  window.__memoryStore[memoryKey] = String(value);
  try { window.sessionStorage.setItem(key, String(value)); return true; }
  catch (_) { return false; }
}

function safeRemoveSessionStorage(key) {
  delete window.__memoryStore["session:" + key];
  try { window.sessionStorage.removeItem(key); return true; }
  catch (_) { return false; }
}

function showToast(message, type) {
  let toast = document.getElementById("appToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "appToast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
  }
  toast.textContent = String(message || "");
  toast.dir = "auto";
  toast.style.cssText = "position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:9999;max-width:min(92vw,520px);padding:12px 18px;border:1px solid " +
    (type === "error" ? "rgba(248,113,113,.55)" : "rgba(212,175,55,.5)") +
    ";border-radius:14px;background:" + (type === "error" ? "#3b1115" : "#18150d") +
    ";color:" + (type === "error" ? "#fecaca" : "#f5d98b") +
    ";font:700 13px/1.6 Cairo,Tajawal,sans-serif;text-align:center;overflow-wrap:anywhere;box-shadow:0 12px 35px #0009;opacity:1;transition:opacity .2s";
  clearTimeout(window.__appToastTimer);
  window.__appToastTimer = setTimeout(function () {
    toast.style.opacity = "0";
    setTimeout(function () { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 250);
  }, 3000);
}

window.safeGetStorage = safeGetStorage;
window.safeSetStorage = safeSetStorage;
window.safeRemoveStorage = safeRemoveStorage;
window.safeGetSessionStorage = safeGetSessionStorage;
window.safeSetSessionStorage = safeSetSessionStorage;
window.safeRemoveSessionStorage = safeRemoveSessionStorage;
window.showToast = showToast;

const DEFAULT_DATA = {
  settings: {
    storeName: "GOLD STORE",
    storeTagline: "فخامة الساعات الرجالية والنسائية والأطقم الفاخرة",
    logo: "",
    whatsapp: "967781858622",
    adminPass: "Wesam@2026",
    bgColor: "#09090b",
    backgroundImage: "",
    accentColor: "#D4AF37",
    marqueeEnabled: true,
    marqueeText: "⌚ تشكيلة ساعات رجالية ونسائية • 🎁 أطقم وهدايا فاخرة • 🚚 توصيل موثوق",
    codEnabled: true,
    bankEnabled: true,
    orderMode: "both",
    freeShippingEnabled: true,
    freeShippingThreshold: 20000,
    trackingEnabled: true,
    bankAccounts: [
      { id: 1, bank: "بنك العمقي / الكريمي", name: "متجر جولد ستور للساعات", number: "123456789" }
    ]
  },
  banners: [
    { id: 1, title: "تشكيلة ساعات GOLD STORE", subtitle: "فخامة الساعات الرجالية والنسائية والأطقم الفاخرة", image: "A.png" }
  ],
  categories: ["ساعات رجالية", "ساعات نسائية", "ساعات إسلامية", "أطقم وهدايا", "إكسسوارات"],
  products: [
    {
      id: 101,
      name: "ساعة جولد ستور الكلاسيكية",
      price: 15000,
      size: "42 مم - ستيل",
      stock: 5,
      category: "ساعات رجالية",
      gender: "رجالي",
      image: "A.png",
      description: "ساعة أنيقة بهيكل ستيل مقاوم، ميناء واضح، وحركة دقيقة مع ضمان المتجر."
    },
    {
      id: 102,
      name: "ساعة جولد ستور النسائية",
      price: 8500,
      size: "36 مم - ستيل",
      stock: 8,
      category: "ساعات نسائية",
      gender: "نسائي",
      image: "A.png",
      description: "تصميم أنيق وخفيف بسوار ستيل وميناء عملي يناسب الإطلالات اليومية والمناسبات."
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
  if (typeof result.settings.backgroundImage !== "string") result.settings.backgroundImage = "";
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
  const saved = safeGetStorage("alwesam_store_v1");
  let parsed = null;
  try {
    parsed = saved ? JSON.parse(saved) : null;
  } catch (error) {
    console.warn("تعذر قراءة بيانات المتجر المحفوظة؛ سيتم استخدام الإعدادات الافتراضية.", error);
  }
  const normalized = normalizeStoreData(parsed);
  const serialized = JSON.stringify(normalized);
  if (!saved || saved !== serialized) {
    safeSetStorage("alwesam_store_v1", serialized);
  }
  return normalized;
}

function saveStoreData(data) {
  const normalized = normalizeStoreData(data);
  safeSetStorage("alwesam_store_v1", JSON.stringify(normalized));
  const adminSession = window.firebaseCloud &&
    (window.firebaseCloud.isAdmin() || safeGetSessionStorage("wesam_auth") === "1");
  if (adminSession) {
    const status = document.getElementById("cloudSaveStatus");
    if (status) {
      status.textContent = "جاري الحفظ...";
      status.classList.remove("hidden", "text-emerald-300", "text-red-300");
      status.classList.add("text-amber-200");
    }
    saveStoreData.lastCloudSave = window.firebaseCloud.saveStore(normalized).then(function (ok) {
      const saveError = ok ? null : window.firebaseCloud.getLastStoreSaveError();
      const errorDetail = saveError ? " [" + (saveError.code || "error") + "] " + (saveError.message || "") : "";
      showToast(ok ? "تم الحفظ ونشر التحديث لجميع الزبائن." : "تعذر حفظ التحديث." + errorDetail, ok ? "success" : "error");
      if (status) {
        status.textContent = ok ? "تم الحفظ ونشر التحديث لجميع الزبائن" : "تعذر حفظ التحديث." + errorDetail;
        status.classList.toggle("text-emerald-300", ok);
        status.classList.toggle("text-red-300", !ok);
        status.classList.remove("text-amber-200");
      }
      if (!ok) console.warn("Store change remains in the local cache until cloud access is restored.");
      return ok;
    });
  } else {
    saveStoreData.lastCloudSave = Promise.resolve(false);
  }
  return normalized;
}
saveStoreData.lastCloudSave = Promise.resolve(false);

// Firestore is initialized from the single browser configuration in config.js.
window.firebaseCloud = (function () {
  let api = null, db = null, firebaseApp = null, started = false, owner = false, orderListenerStarted = false, initPromise = null, lastStoreSaveError = null;
  let storeUnsubscribe = null, ordersUnsubscribe = null, cloudOrders = [];
  let storeWriteQueue = Promise.resolve();
  let onStore = null, onOrders = null;
  const cloudStoreRef = () => api.doc(db, "store", "main");
  const adminDocRef = () => api.doc(db, "private", "admin");
  function publicStore(data) {
    const copy = normalizeStoreData(data);
    delete copy.orders;
    delete copy.settings.adminPass;
    return JSON.parse(JSON.stringify(copy));
  }
  function applyCloudStore(cloudData) {
    const local = getStoreData();
    const state = normalizeStoreData({
      ...cloudData,
      orders: cloudOrders,
      settings: { ...(cloudData.settings || {}), adminPass: local.settings.adminPass }
    });
    safeSetStorage("alwesam_store_v1", JSON.stringify(state));
    if (onStore) onStore(state);
    return state;
  }
  function compressDataUrl(dataUrl, quality, maxEdge) {
    return new Promise(function (resolve, reject) {
      const image = new Image();
      image.onerror = function () { reject(new Error("تعذر ضغط إحدى الصور المحفوظة.")); };
      image.onload = function () {
        const scale = Math.min(1, maxEdge / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        if (!context) return reject(new Error("تعذر تجهيز الصورة للحفظ."));
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        try { resolve(canvas.toDataURL("image/jpeg", quality)); }
        catch (error) { reject(error); }
      };
      image.src = dataUrl;
    });
  }
  async function fitStorePayload(payload) {
    const serialize = function () { return JSON.stringify(payload); };
    let serialized = serialize();
    if (serialized.length <= 850000) return payload;
    for (let edge = 720; edge >= 1 && serialized.length > 850000; edge = Math.floor(edge * 0.72)) {
      const imageRefs = [];
      function collect(value, parent, key) {
        if (typeof value === "string" && /^data:image\//i.test(value)) imageRefs.push({ parent: parent, key: key, value: value });
        else if (Array.isArray(value)) value.forEach(function (item, index) { collect(item, value, index); });
        else if (value && typeof value === "object") Object.keys(value).forEach(function (childKey) { collect(value[childKey], value, childKey); });
      }
      collect(payload, null, null);
      for (const ref of imageRefs) {
        try { ref.parent[ref.key] = await compressDataUrl(ref.value, 0.45, edge); }
        catch (error) { console.warn("An embedded image could not be compressed:", error.message); }
        serialized = serialize();
        if (serialized.length <= 850000) return payload;
      }
    }
    if (serialized.length > 850000) {
      const error = new Error("بيانات المتجر ما زالت أكبر من الحد الآمن بعد ضغط الصور.");
      error.code = "store/payload-too-large";
      throw error;
    }
    return payload;
  }
  function listenOrders() {
    if (!owner || !onOrders || orderListenerStarted) return;
    orderListenerStarted = true;
    ordersUnsubscribe = api.onSnapshot(api.collection(db, "orders"), snapshot => {
      cloudOrders = snapshot.docs.map(d => {
        const raw = d.data();
        const date = raw.createdAt && typeof raw.createdAt.toDate === "function" ? raw.createdAt.toDate().toISOString() : (raw.createdAt || raw.date);
        return { ...raw, cloudId: d.id, customer: raw.customerName || raw.customer,
          id: raw.id || d.id, date, orderCode: raw.orderNumber || raw.orderCode };
      }).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
      const current = getStoreData();
      current.orders = cloudOrders;
      safeSetStorage("alwesam_store_v1", JSON.stringify(normalizeStoreData(current)));
      if (onOrders) onOrders(getStoreData());
    }, error => {
      orderListenerStarted = false;
      console.error("تعذر استقبال الطلبات من Firestore:", error.code || error.message);
    });
  }
  async function initialize() {
    if (initPromise) return initPromise;
    initPromise = (async function () {
    const config = window.firebaseConfig || window.FIREBASE_CONFIG;
    if (!config || !config.apiKey || !config.projectId) return false;
    try {
      if (!api) {
        const [appSdk, fs] = await Promise.all([
          import("https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js"),
          import("https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js")
        ]);
        const matchingApp = appSdk.getApps().find(function (candidate) {
          return candidate.options.projectId === config.projectId;
        });
        firebaseApp = matchingApp || appSdk.initializeApp(config, "alwesam-store-cloud");
        if (firebaseApp.options.projectId !== "alwesam-store-5c08e") {
          throw new Error("Firebase project mismatch: " + firebaseApp.options.projectId);
        }
        db = fs.getFirestore(firebaseApp);
        api = { ...fs };
      }
      if (!started) {
        started = true;
        storeUnsubscribe = api.onSnapshot(cloudStoreRef(), snap => {
          if (snap.metadata && snap.metadata.fromCache) return;
          if (!snap.exists()) {
            applyCloudStore(cloneDefaultData());
            return;
          }
          applyCloudStore(snap.data());
        }, error => {
          console.warn("Firestore store listener:", error.code || error.message);
          applyCloudStore(cloneDefaultData());
        });
      }
      api.getDocFromServer(cloudStoreRef()).then(function (snap) {
        if (!snap.exists()) {
          applyCloudStore(cloneDefaultData());
          return;
        }
        applyCloudStore(snap.data());
      }).catch(error => {
        console.warn("Firestore store refresh:", error.code || error.message);
        applyCloudStore(cloneDefaultData());
      });
      listenOrders();
      return true;
    } catch (error) {
      console.warn("Firebase is unavailable; using local cache:", error.code || error.message);
      return false;
    }
    })();
    const ready = await initPromise;
    if (!ready) initPromise = null;
    return ready;
  }
  return {
    initialize,
    isAdmin: () => owner,
    getLastStoreSaveError: () => lastStoreSaveError,
    getProjectId: () => db && db.app && db.app.options ? db.app.options.projectId : (firebaseApp && firebaseApp.options.projectId) || "",
    useLocalMode() {
      owner = false;
      if (ordersUnsubscribe) { ordersUnsubscribe(); ordersUnsubscribe = null; orderListenerStarted = false; }
      if (storeUnsubscribe) { storeUnsubscribe(); storeUnsubscribe = null; started = false; }
    },
    setListeners(storeCallback, ordersCallback) { onStore = storeCallback; onOrders = ordersCallback; listenOrders(); },
    async verifyAdminPassword(password) {
      if (!(await initialize())) throw new Error("تعذر الاتصال بخدمة Firebase.");
      try {
        const ref = adminDocRef();
        const snap = await api.getDoc(ref);
        if (!snap.exists() || !snap.data().adminPass) {
          const localPass = getStoreData().settings.adminPass || "Wesam@2026";
          if (password !== localPass) throw new Error("كلمة المرور غير صحيحة.");
          await api.setDoc(ref, { adminPass: password }, { merge: true });
        } else if (snap.data().adminPass !== password) {
          throw new Error("كلمة المرور غير صحيحة.");
        }
        owner = true;
        try {
          const storeSnap = await api.getDocFromServer(cloudStoreRef());
          if (!storeSnap.exists()) {
            await api.setDoc(cloudStoreRef(), publicStore(getStoreData()), { merge: true });
          }
        } catch (storeError) {
          console.warn("Default store document was not created:", storeError.code || storeError.message);
        }
        listenOrders();
        return true;
      } catch (error) {
        if (error.message === "كلمة المرور غير صحيحة.") throw error;
        throw error;
      }
    },
    async saveStore(data) {
      lastStoreSaveError = null;
      try {
        if (!(await initialize())) throw Object.assign(new Error("تعذر تهيئة Firestore لهذه الصفحة."), { code: "firebase/not-initialized" });
        const writeTask = storeWriteQueue.catch(function () {}).then(async function () {
          const payload = await fitStorePayload(JSON.parse(JSON.stringify(publicStore(data))));
          return api.setDoc(cloudStoreRef(), payload, { merge: true });
        });
        storeWriteQueue = writeTask;
        await writeTask;
        return true;
      }
      catch (e) {
        const projectId = db && db.app && db.app.options ? db.app.options.projectId :
          (firebaseApp && firebaseApp.options.projectId) || (window.firebaseConfig && window.firebaseConfig.projectId) || "unknown";
        lastStoreSaveError = Object.assign(new Error((e.message || String(e)) + " (projectId: " + projectId + ")"), { code: e.code || "firebase/error" });
        console.error("تعذر حفظ بيانات المتجر سحابياً:", lastStoreSaveError.code, lastStoreSaveError.message);
        return false;
      }
    },
    async updateAdminPassword(password) {
      if (!owner || !password) return false;
      try { await api.updateDoc(adminDocRef(), { adminPass: password }); return true; }
      catch (e) { console.error("تعذر تحديث كلمة مرور الإدارة:", e.code || e.message); return false; }
    },
    async saveOrder(order) {
      if (!(await initialize())) return false;
      const createdAt = api.serverTimestamp();
      for (let attempt = 0; attempt < 12; attempt++) {
        const orderNumber = order.orderNumber || order.orderCode;
        const trackingRef = api.doc(db, "tracking", orderNumber);
        try {
          const existing = await api.getDoc(trackingRef);
          if (existing.exists()) {
            const nextNumber = "#WS-" + String(Math.floor(1000 + Math.random() * 9000));
            order.orderCode = order.orderNumber = nextNumber;
            continue;
          }
          const orderRef = api.doc(api.collection(db, "orders"));
          const cloudOrder = {
            orderNumber,
            customerName: order.customerName || order.customer,
            phone: order.phone,
            address: order.address,
            payment: order.payment,
            transferReference: order.transferReference || "",
            receiptData: order.receiptData || "",
            total: Number(order.total) || 0,
            status: order.status || "قيد المراجعة",
            isNew: true,
            orderMode: order.orderMode || "site",
            items: Array.isArray(order.items) ? order.items : [],
            createdAt
          };
          const batch = api.writeBatch(db);
          batch.set(orderRef, cloudOrder);
          batch.set(trackingRef, { orderNumber, status: order.status || "قيد المراجعة", createdAt });
          await batch.commit();
          order.cloudId = orderRef.id;
          return true;
        } catch (e) { console.error("تعذر حفظ الطلب في Firestore:", e.code || e.message); return false; }
      }
      return false;
    },
    async updateOrder(order) {
      if (!owner) return false;
      try {
        const id = order.cloudId || (await findOrderId(order.orderNumber || order.orderCode));
        if (!id) return false;
        await Promise.all([
          api.updateDoc(api.doc(db, "orders", id), { status: order.status, isNew: order.isNew === true }),
          api.updateDoc(api.doc(db, "tracking", order.orderNumber || order.orderCode), { status: order.status })
        ]);
        return true;
      } catch (e) { console.error("تعذر تحديث حالة الطلب:", e.code || e.message); return false; }
    },
    async track(code) {
      if (!(await initialize())) return null;
      try {
        const snap = await api.getDoc(api.doc(db, "tracking", code));
        return snap.exists() ? snap.data() : null;
      } catch (e) { console.warn("Cloud tracking lookup failed:", e.code || e.message); return null; }
    }
  };
  async function findOrderId(orderNumber) {
    const q = api.query(api.collection(db, "orders"), api.where("orderNumber", "==", orderNumber));
    const result = await api.getDocs(q);
    return result.empty ? "" : result.docs[0].id;
  }
})();
