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
  const adminSession = window.firebaseCloud &&
    (window.firebaseCloud.isAdmin() || sessionStorage.getItem("wesam_auth") === "1");
  if (adminSession) {
    const status = document.getElementById("cloudSaveStatus");
    if (status) {
      status.textContent = "جاري الحفظ...";
      status.classList.remove("hidden", "text-emerald-300", "text-red-300");
      status.classList.add("text-amber-200");
    }
    saveStoreData.lastCloudSave = window.firebaseCloud.saveStore(normalized).then(function (ok) {
      if (status) {
        status.textContent = ok ? "تم الحفظ ونشر التحديث لجميع الزبائن" : "تعذر حفظ التحديث الآن. يرجى المحاولة مجدداً.";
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

// Firebase anonymous sessions: Firestore rules decide which UID is the owner.
window.firebaseCloud = (function () {
  let api = null, db = null, auth = null, firebaseApp = null, started = false, owner = false, orderListenerStarted = false, initPromise = null, authReady = Promise.resolve(null);
  let storeUnsubscribe = null, ordersUnsubscribe = null;
  let storeWriteQueue = Promise.resolve();
  let onStore = null, onOrders = null;
  const cloudStoreRef = () => api.doc(db, "store", "main");
  const adminDocRef = () => api.doc(db, "private", "admin");
  function publicStore(data) {
    const copy = normalizeStoreData(data);
    delete copy.orders;
    delete copy.settings.adminPass;
    return copy;
  }
  function listenOrders() {
    if (!owner || !onOrders || orderListenerStarted) return;
    orderListenerStarted = true;
    ordersUnsubscribe = api.onSnapshot(api.collection(db, "orders"), snapshot => {
      const current = getStoreData();
      current.orders = snapshot.docs.map(d => {
        const raw = d.data();
        const date = raw.createdAt && typeof raw.createdAt.toDate === "function" ? raw.createdAt.toDate().toISOString() : (raw.createdAt || raw.date);
        return { ...raw, cloudId: d.id, customer: raw.customerName || raw.customer,
          id: raw.id || d.id, date, orderCode: raw.orderNumber || raw.orderCode };
      }).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
      localStorage.setItem("alwesam_store_v1", JSON.stringify(normalizeStoreData(current)));
      if (onOrders) onOrders(getStoreData());
    }, error => {
      orderListenerStarted = false;
      console.error("تعذر استقبال الطلبات من Firestore:", error.code || error.message);
    });
  }
  async function initialize() {
    if (initPromise) return initPromise;
    initPromise = (async function () {
    const config = window.FIREBASE_CONFIG;
    if (!config || !config.apiKey || !config.projectId) return false;
    try {
      if (!api) {
        const [appSdk, fs] = await Promise.all([
          import("https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js"),
          import("https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js")
        ]);
        firebaseApp = appSdk.getApps().length ? appSdk.getApp() : appSdk.initializeApp(config);
        db = fs.getFirestore(firebaseApp);
        api = { ...fs };
      }
      if (!started) {
        started = true;
        storeUnsubscribe = api.onSnapshot(cloudStoreRef(), snap => {
          if (snap.metadata && snap.metadata.fromCache) return;
          if (!snap.exists()) return;
          const local = getStoreData(), cloud = snap.data();
          const merged = normalizeStoreData({ ...local, ...cloud, orders: local.orders,
            settings: { ...local.settings, ...(cloud.settings || {}), adminPass: local.settings.adminPass } });
          localStorage.setItem("alwesam_store_v1", JSON.stringify(merged));
          if (onStore) onStore(merged);
        }, error => console.warn("Firestore store listener:", error.code || error.message));
      }
      authReady = import("https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js").then(function (authSdk) {
        auth = authSdk.getAuth(firebaseApp);
        api = { ...api, ...authSdk };
        if (auth.currentUser) return auth.currentUser;
        return new Promise(function (resolve, reject) {
          let unsubscribe = null;
          unsubscribe = api.onAuthStateChanged(auth, function (user) {
            if (unsubscribe) unsubscribe();
            if (user) resolve(user);
            else api.signInAnonymously(auth).then(resolve, reject);
          }, reject);
        });
      });
      api.getDocFromServer(cloudStoreRef()).then(function (snap) {
        if (!snap.exists()) return;
        const local = getStoreData(), cloud = snap.data();
        const merged = normalizeStoreData({ ...local, ...cloud, orders: local.orders,
          settings: { ...local.settings, ...(cloud.settings || {}), adminPass: local.settings.adminPass } });
        localStorage.setItem("alwesam_store_v1", JSON.stringify(merged));
        if (onStore) onStore(merged);
      }).catch(error => console.warn("Firestore store refresh:", error.code || error.message));
      authReady.then(listenOrders).catch(error => console.warn("Firebase authentication is still unavailable:", error.code || error.message));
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
    useLocalMode() {
      owner = false;
      if (ordersUnsubscribe) { ordersUnsubscribe(); ordersUnsubscribe = null; orderListenerStarted = false; }
      if (storeUnsubscribe) { storeUnsubscribe(); storeUnsubscribe = null; started = false; }
    },
    uid: () => auth && auth.currentUser ? auth.currentUser.uid : "",
    setListeners(storeCallback, ordersCallback) { onStore = storeCallback; onOrders = ordersCallback; listenOrders(); },
    async verifyAdminPassword(password) {
      if (!(await initialize())) throw new Error("تعذر الاتصال بخدمة Firebase.");
      try {
        await authReady;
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
        throw new Error("هذه الجلسة غير مخولة للإدارة حسب قواعد Firestore (UID: " + this.uid() + ").");
      }
    },
    async saveStore(data) {
      if (!owner) return false;
      const payload = publicStore(data);
      storeWriteQueue = storeWriteQueue.catch(function () {}).then(function () {
        return authReady.then(function () { return api.setDoc(cloudStoreRef(), payload, { merge: true }); });
      });
      try { await storeWriteQueue; return true; }
      catch (e) { console.error("تعذر حفظ بيانات المتجر سحابياً:", e.code || e.message); return false; }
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
