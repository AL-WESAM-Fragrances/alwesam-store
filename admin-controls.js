const ORDER_STATUSES = ["قيد المراجعة", "تم تأكيد الدفع", "جاري التوصيل", "مكتمل", "ملغي"];

function compressAdminImage(file, maxEdge, maxBytes) {
  const edgeLimit = Number(maxEdge) || 720;
  const byteLimit = Number(maxBytes) || 40 * 1024;
  return new Promise(function (resolve, reject) {
    if (!file || (file.type && !file.type.startsWith("image/"))) return reject(new Error("invalid"));
    const reader = new FileReader();
    reader.onerror = function () { reject(new Error("read")); };
    reader.onload = function () {
      const image = new Image();
      image.onerror = function () { reject(new Error("image")); };
      image.onload = function () {
        let scale = Math.min(1, edgeLimit / Math.max(image.width, image.height));
        for (let attempt = 0; attempt < 16; attempt++) {
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));
          const context = canvas.getContext("2d");
          if (!context) return reject(new Error("canvas"));
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          const data = canvas.toDataURL("image/jpeg", 0.6);
          if (data.length <= byteLimit) return resolve(data);
          scale *= 0.78;
        }
        reject(new Error("large"));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function uploadLocalImage(event, targetId) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  try {
    const data = targetId === "storeLogo"
      ? await compressAdminImage(file, 250, 40 * 1024)
      : await compressAdminImage(file);
    document.getElementById(targetId).value = data;
    const previewId = {
      pImage: "pImagePreview",
      bImg: "bImagePreview",
      storeBackgroundImage: "storeBackgroundPreview",
      storeLogo: "storeLogoPreview"
    }[targetId];
    const preview = previewId ? document.getElementById(previewId) : null;
    if (preview) {
      preview.src = data;
      preview.classList.remove("hidden");
    }
    showToast("تم تجهيز الصورة ومعاينتها.", "success");
  } catch (_) {
    showToast("تعذر تجهيز الصورة. اختر صورة أصغر أو بصيغة أخرى.", "error");
  } finally {
    event.target.value = "";
  }
}

async function saveProduct() {
  const id = document.getElementById("editProdId").value;
  const product = {
    id: id ? Number(id) : Date.now(),
    name: document.getElementById("pName").value.trim(),
    price: Number(document.getElementById("pPrice").value),
    size: document.getElementById("pSize").value.trim(),
    stock: Number(document.getElementById("pStock").value) || 1,
    category: document.getElementById("pCategory").value,
    gender: document.getElementById("pGender").value,
    image: document.getElementById("pImage").value.trim() || "A.png",
    description: document.getElementById("pDesc").value.trim()
  };
  if (!product.name || !product.price) return showToast("يرجى إدخال اسم المنتج والسعر.", "error");
  if (id) {
    const index = store.products.findIndex(function (item) { return Number(item.id) === Number(id); });
    if (index >= 0) store.products[index] = product;
  } else store.products.unshift(product);
  store = saveStoreData(store);
  renderAll();
  if (!(await saveStoreData.lastCloudSave)) return;
  document.getElementById("editProdId").value = "";
  document.getElementById("pName").value = "";
  document.getElementById("pPrice").value = "";
  document.getElementById("pDesc").value = "";
  renderAll();
  showToast("تم حفظ المنتج.", "success");
}

async function addBanner() {
  const title = document.getElementById("bTitle").value.trim();
  const subtitle = document.getElementById("bSub").value.trim();
  const image = document.getElementById("bImg").value.trim() || "A.png";
  if (!title && !subtitle && image === "A.png") return showToast("اختر صورة أو أضف عنواناً للبنر.", "error");
  store.banners.push({ id: Date.now(), title: title || "عرض جديد", subtitle: subtitle, image: image });
  store = saveStoreData(store);
  renderAll();
  if (!(await saveStoreData.lastCloudSave)) return;
  document.getElementById("bTitle").value = "";
  document.getElementById("bSub").value = "";
  renderAll();
  showToast("تم حفظ البنر.", "success");
}

async function deleteBanner(index) {
  store.banners.splice(Number(index), 1);
  store = saveStoreData(store);
  renderAll();
  await saveStoreData.lastCloudSave;
}

async function addCategory() {
  const category = document.getElementById("newCatName").value.trim();
  if (!category || store.categories.includes(category)) return;
  store.categories.push(category);
  store = saveStoreData(store);
  renderAll();
  if (await saveStoreData.lastCloudSave) document.getElementById("newCatName").value = "";
}

async function deleteCategory(index) {
  store.categories.splice(Number(index), 1);
  store = saveStoreData(store);
  renderAll();
  await saveStoreData.lastCloudSave;
}

function adminEscape(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
  });
}

function showTab(name) {
  document.querySelectorAll(".tab-section").forEach(function (section) { section.classList.add("hidden"); });
  const section = document.getElementById("tab-" + name);
  if (section) section.classList.remove("hidden");
  document.querySelectorAll(".tab-btn").forEach(function (button) {
    const active = button.dataset.tab === name;
    button.className = "tab-btn py-2.5 rounded-xl " + (active ? "gold-gradient text-black" : "text-zinc-400");
  });
  if (name === "orders") markOrdersViewed();
  renderOrders();
}

function renderAll() {
  document.getElementById("pCategory").innerHTML = store.categories.map(function (category) {
    return '<option value="' + adminEscape(category) + '">' + adminEscape(category) + '</option>';
  }).join("");
  document.getElementById("adminCatList").innerHTML = store.categories.map(function (category, index) {
    return '<span class="bg-zinc-950 border border-zinc-800 px-3 py-1.5 rounded-xl text-xs flex items-center gap-2">' +
      adminEscape(category) + ' <button onclick="deleteCategory(' + index + ')" class="text-red-400 font-bold">✕</button></span>';
  }).join("");
  document.getElementById("adminProductsList").innerHTML = store.products.map(function (product) {
    return '<div class="flex items-center justify-between bg-zinc-900 border border-zinc-800 p-3 rounded-2xl"><div class="flex items-center gap-3">' +
      '<img src="' + adminEscape(product.image) + '" class="w-12 h-12 rounded-xl object-cover bg-black" /><div><h4 class="text-sm font-bold text-white">' +
      adminEscape(product.name) + '</h4><p class="text-xs text-amber-400">' + Number(product.price).toLocaleString() + ' ر.ي • ' +
      adminEscape(product.category) + ' (' + adminEscape(product.gender) + ')</p></div></div><div class="flex gap-2 text-xs font-bold">' +
      '<button onclick="editProduct(' + Number(product.id) + ')" class="bg-amber-500/20 text-amber-300 px-3 py-1.5 rounded-xl">تعديل</button>' +
      '<button onclick="deleteProduct(' + Number(product.id) + ')" class="bg-red-950 text-red-300 px-3 py-1.5 rounded-xl">حذف</button></div></div>';
  }).join("");
  document.getElementById("adminBannerList").innerHTML = store.banners.map(function (banner, index) {
    return '<div class="flex items-center justify-between bg-zinc-950 p-2.5 rounded-xl border border-zinc-800 text-xs"><span>' +
      adminEscape(banner.title) + '</span><button onclick="deleteBanner(' + index + ')" class="text-red-400 font-bold">حذف</button></div>';
  }).join("");

  const s = store.settings;
  document.getElementById("setStoreName").value = s.storeName || "";
  document.getElementById("setStoreTagline").value = s.storeTagline || "فخامة الساعات الرجالية والنسائية والأطقم الفاخرة";
  document.getElementById("setWhatsapp").value = s.whatsapp || "";
  document.getElementById("setMarquee").value = s.marqueeText || "";
  document.getElementById("setBgColor").value = s.bgColor || "#09090b";
  const logoInput = document.getElementById("storeLogo");
  const logoPreview = document.getElementById("storeLogoPreview");
  const logoSrc = s.logo || "gold-store-logo.svg";
  if (logoInput) logoInput.value = s.logo || "";
  if (logoPreview) {
    logoPreview.src = logoSrc;
    logoPreview.classList.remove("hidden");
  }
  const backgroundImage = s.backgroundImage || "";
  const backgroundImageInput = document.getElementById("storeBackgroundImage");
  const backgroundPreview = document.getElementById("storeBackgroundPreview");
  if (backgroundImageInput) backgroundImageInput.value = backgroundImage;
  if (backgroundPreview) {
    if (backgroundImage) {
      backgroundPreview.src = backgroundImage;
      backgroundPreview.classList.remove("hidden");
    } else {
      backgroundPreview.removeAttribute("src");
      backgroundPreview.classList.add("hidden");
    }
  }
  document.getElementById("setAdminPass").value = s.adminPass || "";
  document.getElementById("setCodEnabled").checked = s.codEnabled !== false;
  document.getElementById("setBankEnabled").checked = s.bankEnabled !== false;
  document.getElementById("setOrderMode").value = s.orderMode || "both";
  document.getElementById("setMarqueeEnabled").checked = s.marqueeEnabled !== false;
  document.getElementById("setFreeShippingEnabled").checked = s.freeShippingEnabled !== false;
  document.getElementById("setFreeShippingThreshold").value = Number(s.freeShippingThreshold) || 20000;
  document.getElementById("setTrackingEnabled").checked = s.trackingEnabled !== false;
  const firstAccount = (s.bankAccounts || [])[0] || {};
  if (document.getElementById("setBankName")) document.getElementById("setBankName").value = firstAccount.bank || "";
  if (document.getElementById("setBankNum")) document.getElementById("setBankNum").value = firstAccount.number || "";
  renderBankAccounts();
  renderOrders();
}

function renderOrders() {
  const list = document.getElementById("adminOrdersList");
  if (!list) return;
  const allOrders = Array.isArray(store.orders) ? store.orders : [];
  const newCount = allOrders.filter(function (order) { return order.isNew === true; }).length;
  const query = (document.getElementById("ordersSearch")?.value || "").trim().toLowerCase();
  const digits = query.replace(/\D/g, "");
  const orders = allOrders.map(function (order, orderIndex) { return { order: order, orderIndex: orderIndex }; })
    .filter(function (entry) {
      if (!query) return true;
      const order = entry.order;
      return String(order.orderNumber || order.orderCode || "").toLowerCase().includes(query) ||
        String(order.customerName || order.customer || "").toLowerCase().includes(query) ||
        (digits && String(order.phone || "").replace(/\D/g, "").includes(digits));
    });
  const badge = document.getElementById("newOrderBadge");
  if (badge) {
    badge.textContent = String(newCount);
    badge.classList.toggle("hidden", newCount === 0);
  }
  if (!orders.length) {
    list.innerHTML = '<div class="text-center py-10 text-zinc-500 text-sm">' + (query ? "لا توجد طلبات مطابقة للبحث" : "لا توجد طلبات مسجلة بعد") + '</div>';
    return;
  }
  list.innerHTML = orders.map(function (entry) {
    const order = entry.order;
    const orderIndex = entry.orderIndex;
    const code = order.orderCode || "#WS-" + String(order.id || "").slice(-4);
    const codeArg = String(orderIndex);
    const items = (order.items || []).map(function (item) {
      return '<li>' + adminEscape(item.name) + ' ×' + Number(item.qty || 1) + ' — ' +
        (Number(item.price || 0) * Number(item.qty || 1)).toLocaleString() + ' ر.ي</li>';
    }).join("");
    const statuses = ORDER_STATUSES.map(function (status) {
      return '<option value="' + status + '"' + (((ORDER_STATUSES.includes(order.status) ? order.status : "قيد المراجعة") === status) ? " selected" : "") + '>' + status + '</option>';
    }).join("");
    const receipt = order.receiptData ?
      '<button onclick="viewReceipt(' + codeArg + ')" class="rounded-lg border border-amber-500/30 px-3 py-2 text-xs font-bold text-amber-200">معاينة سند التحويل</button>' :
      '<span class="text-xs text-zinc-500">لا يوجد سند تحويل</span>';
    return '<article class="space-y-3 rounded-2xl border border-amber-500/25 bg-zinc-900 p-4">' +
      '<div class="flex flex-wrap items-center justify-between gap-2"><div><strong class="text-lg text-amber-300">' + adminEscape(code) + '</strong>' +
      (order.isNew ? '<span class="mr-2 rounded-full bg-red-600/20 px-2 py-1 text-[10px] font-bold text-red-300">جديد</span>' : '') +
      '<p class="mt-1 text-[11px] text-zinc-500">' + adminEscape(order.date || "") + '</p></div><strong class="text-white">' +
      Number(order.total || 0).toLocaleString() + ' ر.ي</strong></div>' +
      '<div class="grid gap-1 text-xs text-zinc-300 sm:grid-cols-2"><p>العميل: ' + adminEscape(order.customer) + '</p><p>الجوال: ' +
      adminEscape(order.phone) + '</p><p class="sm:col-span-2">العنوان: ' + adminEscape(order.address) + '</p><p>الدفع: ' +
      adminEscape(order.payment) + '</p><p>اسم المحوّل / العملية: ' + adminEscape(order.transferReference || "—") + '</p></div>' +
      '<ul class="list-inside list-disc space-y-1 text-xs text-zinc-300">' + items + '</ul>' +
      '<div class="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-3">' + receipt +
      '<label class="flex items-center gap-2 text-xs text-zinc-400">حالة الطلب<select onchange="updateOrderStatus(' + codeArg +
      ',this.value)" class="rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-2 text-xs text-white">' + statuses +
      '</select></label></div></article>';
  }).join("");
}

function renderBankAccounts() {
  const list = document.getElementById("adminBankAccounts");
  if (!list) return;
  const accounts = store.settings.bankAccounts || [];
  list.innerHTML = accounts.length ? accounts.map(function (account) {
    return '<div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-xs"><div><strong class="text-white">' +
      adminEscape(account.bank) + '</strong><p class="mt-1 text-zinc-400">' + adminEscape(account.name) + ' • ' +
      adminEscape(account.number) + '</p></div><div class="flex gap-2"><button onclick="editBankAccount(' + Number(account.id) +
      ')" class="rounded-lg bg-amber-500/15 px-3 py-1.5 text-amber-200">تعديل</button><button onclick="deleteBankAccount(' +
      Number(account.id) + ')" class="rounded-lg bg-red-950 px-3 py-1.5 text-red-300">حذف</button></div></div>';
  }).join("") : '<p class="text-xs text-zinc-500">لا توجد حسابات مضافة.</p>';
}

function resetBankForm() {
  document.getElementById("bankEditId").value = "";
  document.getElementById("bankInputName").value = "";
  document.getElementById("bankInputRecipient").value = "";
  document.getElementById("bankInputNumber").value = "";
  document.getElementById("saveBankButton").textContent = "إضافة حساب";
}

async function saveBankAccount() {
  const bank = document.getElementById("bankInputName").value.trim();
  const name = document.getElementById("bankInputRecipient").value.trim();
  const number = document.getElementById("bankInputNumber").value.trim();
  if (!bank || !name || !number) return showToast("أدخل اسم البنك واسم المستلم ورقم الحساب.", "error");
  if (!Array.isArray(store.settings.bankAccounts)) store.settings.bankAccounts = [];
  const editId = Number(document.getElementById("bankEditId").value);
  if (editId) {
    const account = store.settings.bankAccounts.find(function (item) { return Number(item.id) === editId; });
    if (account) Object.assign(account, { bank: bank, name: name, number: number });
  } else {
    store.settings.bankAccounts.push({ id: Date.now(), bank: bank, name: name, number: number });
  }
  store = saveStoreData(store);
  renderAll();
  if (await saveStoreData.lastCloudSave) {
    resetBankForm();
    showToast("تم حفظ الحساب البنكي.", "success");
  }
}

function editBankAccount(id) {
  const account = (store.settings.bankAccounts || []).find(function (item) { return Number(item.id) === Number(id); });
  if (!account) return;
  document.getElementById("bankEditId").value = account.id;
  document.getElementById("bankInputName").value = account.bank || "";
  document.getElementById("bankInputRecipient").value = account.name || "";
  document.getElementById("bankInputNumber").value = account.number || "";
  document.getElementById("saveBankButton").textContent = "حفظ التعديل";
  document.getElementById("tab-settings").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function deleteBankAccount(id) {
  if (!confirm("هل تريد حذف هذا الحساب؟")) return;
  store.settings.bankAccounts = (store.settings.bankAccounts || []).filter(function (item) {
    return Number(item.id) !== Number(id);
  });
  store = saveStoreData(store);
  renderAll();
  if (await saveStoreData.lastCloudSave) showToast("تم حذف الحساب.", "success");
}

async function saveSettings(showNotice) {
  const s = store.settings;
  s.storeName = document.getElementById("setStoreName").value.trim() || s.storeName;
  s.storeTagline = document.getElementById("setStoreTagline").value.trim() || "فخامة الساعات الرجالية والنسائية والأطقم الفاخرة";
  s.whatsapp = document.getElementById("setWhatsapp").value.trim();
  s.marqueeText = document.getElementById("setMarquee").value.trim();
  s.bgColor = document.getElementById("setBgColor").value || "#09090b";
  s.backgroundImage = document.getElementById("storeBackgroundImage")?.value || "";
  s.logo = document.getElementById("storeLogo")?.value || "";
  const oldAdminPass = s.adminPass;
  const nextAdminPass = document.getElementById("setAdminPass").value.trim() || oldAdminPass;
  if (nextAdminPass !== oldAdminPass) {
    const passwordSaved = await firebaseCloud.updateAdminPassword(nextAdminPass);
    if (!passwordSaved && safeGetSessionStorage("wesam_auth_local") !== "1") {
      console.warn("Admin password was not updated in the private document.");
      document.getElementById("setAdminPass").value = oldAdminPass;
      return;
    }
    s.adminPass = nextAdminPass;
  }
  s.codEnabled = document.getElementById("setCodEnabled").checked;
  s.bankEnabled = document.getElementById("setBankEnabled").checked;
  s.orderMode = document.getElementById("setOrderMode").value;
  s.marqueeEnabled = document.getElementById("setMarqueeEnabled").checked;
  s.freeShippingEnabled = document.getElementById("setFreeShippingEnabled").checked;
  s.freeShippingThreshold = Math.max(0, Number(document.getElementById("setFreeShippingThreshold").value) || 0);
  s.trackingEnabled = document.getElementById("setTrackingEnabled").checked;
  store = saveStoreData(store);
  const saved = await saveStoreData.lastCloudSave;
  if (saved) {
    renderAll();
    if (showNotice === true) showToast("تم حفظ الإعدادات.", "success");
  }
}

async function restoreDefaultStoreLogo() {
  const input = document.getElementById("storeLogo");
  if (input) input.value = "";
  store.settings.logo = "";
  store = saveStoreData(store);
  if (await saveStoreData.lastCloudSave) {
    renderAll();
    showToast("تمت استعادة شعار GOLD STORE الافتراضي.", "success");
  }
}

async function removeStoreBackground() {
  const input = document.getElementById("storeBackgroundImage");
  if (input) input.value = "";
  store.settings.backgroundImage = "";
  store = saveStoreData(store);
  if (await saveStoreData.lastCloudSave) {
    renderAll();
    showToast("تمت إزالة صورة الخلفية.", "success");
  }
}

function updateOrderStatus(orderIndex, status) {
  const order = (store.orders || [])[Number(orderIndex)];
  if (!order || !ORDER_STATUSES.includes(status)) return;
  order.status = status;
  order.isNew = false;
  store = saveStoreData(store);
    if (safeGetSessionStorage("wesam_auth_local") !== "1") firebaseCloud.updateOrder(order).then(function (ok) {
    if (!ok) console.warn("Order status remains in the local cache until cloud access is restored.");
  });
  renderOrders();
}

function markOrdersViewed() {
  let changed = false;
  (store.orders || []).forEach(function (order) {
    if (order.isNew === true) {
      order.isNew = false;
      changed = true;
      if (safeGetSessionStorage("wesam_auth_local") !== "1") firebaseCloud.updateOrder(order);
    }
  });
  if (changed) store = saveStoreData(store);
  renderOrders();
}

function viewReceipt(orderIndex) {
  const order = (store.orders || [])[Number(orderIndex)];
  if (!order || !order.receiptData) return;
  const image = document.getElementById("receiptFullImage");
  image.src = order.receiptData;
  image.classList.remove("zoomed");
  document.getElementById("receiptViewer").classList.remove("hidden");
}

function closeReceiptViewer() {
  document.getElementById("receiptViewer").classList.add("hidden");
  document.getElementById("receiptFullImage").removeAttribute("src");
}

function toggleReceiptZoom() {
  document.getElementById("receiptFullImage").classList.toggle("zoomed");
}

firebaseCloud.setListeners(function (next) { store = next; if (safeGetSessionStorage("wesam_auth") === "1") renderAll(); },
  function (next) { store = next; renderOrders(); });
firebaseCloud.initialize();
if (safeGetSessionStorage("wesam_auth") === "1") renderAll();
