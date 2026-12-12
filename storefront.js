let store = cloneDefaultData();
let activeCategory = "الكل";
let activeGender = "الكل";
let cart = [];
let paymentMethod = "عند الاستلام";
let bannerIdx = 0;
let bannerTimer = null;
let bannerStartX = null;
let pendingReceiptData = "";
let currentOrderCode = "";
let currentOrderMessage = "";
let currentShareProduct = null;

function settings() { return store.settings; }

function escapeHtml(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
  });
}

function init() {
  const themeColor = settings().bgColor || "#09090b";
  document.body.style.backgroundColor = themeColor;
  const configuredBackground = String(settings().backgroundImage || "");
  const safeBackground = /^data:image\/(?:jpeg|png|webp|gif);base64,[a-z0-9+/=]+$/i.test(configuredBackground)
    ? configuredBackground : "";
  document.body.style.backgroundImage = safeBackground
    ? 'linear-gradient(rgba(9,9,11,.68), rgba(9,9,11,.78)), url("' + safeBackground + '")'
    : "none";
  document.body.style.backgroundSize = "cover";
  document.body.style.backgroundPosition = "center";
  document.body.style.backgroundAttachment = "fixed";
  document.body.style.backgroundRepeat = "no-repeat";
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.setAttribute("content", themeColor);
  document.getElementById("storeTitle").textContent = settings().storeName;
  const logo = document.getElementById("storeLogo");
  if (logo) {
    logo.onerror = function () { this.onerror = null; this.src = "gold-store-logo.svg"; };
    logo.src = settings().logo || "gold-store-logo.svg";
  }
  document.getElementById("storeSubtitle").textContent = settings().storeTagline;
  document.getElementById("marqueeBar").textContent = settings().marqueeText;
  document.getElementById("marqueeWrap").classList.toggle("hidden", !settings().marqueeEnabled);
  document.getElementById("trackOrderBtn").classList.toggle("hidden", !settings().trackingEnabled);
  renderBanners();
  renderCategories();
  syncPaymentOptions();
  setGender("الكل");
  renderProducts();
  updateCartUI();
}

function renderBanners() {
  const container = document.getElementById("bannerContainer");
  const banners = store.banners && store.banners.length ? store.banners : [
    { title: settings().storeName, subtitle: settings().storeTagline, image: "A.png" }
  ];
  if (bannerTimer) clearInterval(bannerTimer);
  container.innerHTML = '<div id="bannerTrack" class="relative h-full w-full overflow-hidden"></div><div id="bannerDots" class="banner-dots"></div>';
  const track = document.getElementById("bannerTrack");
  track.innerHTML = banners.map(function (banner, index) {
    const active = index === bannerIdx;
    return '<article class="banner-slide ' + (active ? 'is-active' : '') + '" aria-hidden="' + String(!active) + '">' +
      '<img src="' + escapeHtml(banner.image || "A.png") + '" alt="' + escapeHtml(banner.title || "بنر المتجر") + '" class="h-full w-full object-contain object-center bg-[#0d0d0d]" />' +
      '<div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-5 pb-9 pt-16">' +
      '<span class="mb-1 block text-[11px] font-bold text-amber-400">حصرياً لدى ' + escapeHtml(settings().storeName) + '</span>' +
      '<h2 class="text-xl font-black text-white sm:text-2xl">' + escapeHtml(banner.title || "") + '</h2>' +
      '<p class="mt-0.5 text-xs text-zinc-200">' + escapeHtml(banner.subtitle || "") + '</p></div></article>';
  }).join("");
  document.getElementById("bannerDots").innerHTML = banners.map(function (_, index) {
    return '<button type="button" class="banner-dot ' + (index === bannerIdx ? 'active' : '') +
      '" aria-label="الشريحة ' + (index + 1) + '" onclick="goToBanner(' + index + ',1)"></button>';
  }).join("");
  if (banners.length > 1) bannerTimer = setInterval(function () {
    goToBanner((bannerIdx + 1) % banners.length, 1);
  }, 4500);
  if (!container.dataset.swipeReady) {
    container.dataset.swipeReady = "1";
    container.addEventListener("pointerdown", function (event) { bannerStartX = event.clientX; });
    container.addEventListener("pointerup", function (event) {
      if (bannerStartX == null) return;
      const delta = event.clientX - bannerStartX;
      bannerStartX = null;
      const count = store.banners ? store.banners.length : 0;
      if (Math.abs(delta) < 45 || count < 2) return;
      goToBanner((bannerIdx + (delta < 0 ? 1 : count - 1)) % count, delta < 0 ? 1 : -1);
    });
  }
}

function goToBanner(index, direction) {
  const slides = Array.from(document.querySelectorAll(".banner-slide"));
  if (!slides.length || index === bannerIdx || !slides[index]) return;
  const oldSlide = slides[bannerIdx];
  const newSlide = slides[index];
  oldSlide.classList.remove("is-active");
  oldSlide.classList.add(direction < 0 ? "is-next" : "is-prev");
  newSlide.classList.remove("is-prev", "is-next");
  newSlide.classList.add("is-active");
  oldSlide.setAttribute("aria-hidden", "true");
  newSlide.setAttribute("aria-hidden", "false");
  bannerIdx = index;
  document.querySelectorAll(".banner-dot").forEach(function (dot, dotIndex) {
    dot.classList.toggle("active", dotIndex === bannerIdx);
  });
}

function renderCategories() {
  const defaultCategories = ["ساعات رجالية", "ساعات نسائية", "ساعات إسلامية", "أطقم وهدايا"];
  const categories = ["الكل"].concat(Array.isArray(store.categories) && store.categories.length ? store.categories : defaultCategories);
  document.getElementById("categoryTabs").innerHTML = categories.map(function (category) {
    return '<button type="button" data-category="' + escapeHtml(category) + '" class="px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition ' +
      (activeCategory === category ? 'gold-gradient text-black shadow-md' : 'bg-zinc-900 text-zinc-300 border border-zinc-800') + '">' + escapeHtml(category) + '</button>';
  }).join("");
}

function setCategory(category) {
  activeCategory = category;
  const search = document.getElementById("searchInput");
  if (search) search.value = "";
  renderCategories();
  setGender("الكل");
}

function setGender(gender) {
  activeGender = gender;
  document.querySelectorAll("#genderTabs [data-gender]").forEach(function (button) {
    const active = button.dataset.gender === gender;
    button.className = "gender-btn px-3.5 py-1 rounded-full text-xs font-bold border transition " +
      (active ? "border-amber-400 bg-amber-400/15 text-amber-300" : "border-zinc-800 bg-zinc-900/60 text-zinc-400");
  });
  renderProducts();
}

function installCategoryDelegation() {
  const categoryTabs = document.getElementById("categoryTabs");
  const genderTabs = document.getElementById("genderTabs");
  if (categoryTabs && !categoryTabs.dataset.delegationReady) {
    categoryTabs.dataset.delegationReady = "1";
    categoryTabs.addEventListener("click", function (event) {
      const button = event.target.closest("button[data-category]");
      if (button && categoryTabs.contains(button)) setCategory(button.dataset.category);
    });
  }
  if (genderTabs && !genderTabs.dataset.delegationReady) {
    genderTabs.dataset.delegationReady = "1";
    genderTabs.addEventListener("click", function (event) {
      const button = event.target.closest("button[data-gender]");
      if (button && genderTabs.contains(button)) setGender(button.dataset.gender);
    });
  }
}

function renderProducts() {
  const query = document.getElementById("searchInput").value.trim().toLowerCase();
  const filtered = store.products.filter(function (product) {
    return (activeCategory === "الكل" || product.category === activeCategory) &&
      (activeGender === "الكل" || product.gender === activeGender) &&
      (!query || product.name.toLowerCase().includes(query) || (product.description && product.description.toLowerCase().includes(query)));
  });
  const grid = document.getElementById("productsGrid");
  if (!filtered.length) {
    grid.innerHTML = '<div class="col-span-full py-12 text-center text-sm text-zinc-500">لا توجد منتجات مطابقة لبحثك حالياً</div>';
    return;
  }
  grid.innerHTML = filtered.map(function (product) {
    return '<article class="flex flex-col justify-between overflow-hidden rounded-2xl border border-amber-500/25 bg-zinc-900/80 shadow-lg transition hover:border-amber-400/60">' +
      '<div onclick="openProductModal(' + Number(product.id) + ')" class="group relative h-44 cursor-pointer overflow-hidden bg-zinc-950">' +
      '<img src="' + escapeHtml(product.image) + '" alt="' + escapeHtml(product.name) + '" class="h-full w-full object-contain bg-[#0d0d0d]" />' +
      '<span class="absolute right-2 top-2 rounded-full border border-amber-500/30 bg-black/75 px-2 py-0.5 text-[10px] font-bold text-amber-300">' + escapeHtml(product.gender) + '</span>' +
      (product.stock <= 5 ? '<span class="absolute bottom-2 left-2 rounded-md border border-red-500/30 bg-red-950/90 px-2 py-0.5 text-[10px] font-bold text-red-300">متبقي ' + Number(product.stock) + ' فقط</span>' : '') +
      '</div><div class="flex flex-1 flex-col justify-between space-y-2.5 p-3"><div><h3 onclick="openProductModal(' + Number(product.id) + ')" class="line-clamp-1 cursor-pointer text-sm font-bold text-white">' + escapeHtml(product.name) + '</h3>' +
      '<p class="text-[11px] text-zinc-400">' + escapeHtml(product.category) + ' • ' + escapeHtml(product.size || "") + '</p></div>' +
      '<span class="pt-1 text-sm font-black text-amber-400">' + Number(product.price).toLocaleString() + ' ر.ي</span>' +
      '<div class="grid grid-cols-3 gap-1.5 pt-1"><button onclick="openProductModal(' + Number(product.id) + ')" class="rounded-xl bg-zinc-800 py-2 text-[10px] font-bold text-zinc-200">التفاصيل</button>' +
      '<button onclick="addToCart(' + Number(product.id) + ')" class="gold-gradient rounded-xl py-2 text-[10px] font-extrabold text-black">أضف للسلة</button>' +
      '<button onclick="openShareModal(' + Number(product.id) + ')" class="rounded-xl border border-amber-500/30 py-2 text-[10px] font-bold text-amber-200">مشاركة</button></div></div></article>';
  }).join("");
}

function openProductModal(id) {
  const product = store.products.find(function (item) { return Number(item.id) === Number(id); });
  if (!product) return;
  document.getElementById("modalImg").src = product.image;
  document.getElementById("modalBadge").textContent = product.category + " • " + product.gender;
  document.getElementById("modalTitle").textContent = product.name;
  document.getElementById("modalSize").textContent = "الموديل / المقاس: " + (product.size || "قياسي") + " | المتوفر: " + product.stock;
  document.getElementById("modalPrice").textContent = Number(product.price).toLocaleString() + " ر.ي";
  document.getElementById("modalDesc").textContent = product.description || "ساعة أنيقة بمواصفات مختارة من GOLD STORE.";
  document.getElementById("modalAddBtn").onclick = function () { addToCart(product.id); closeProductModal(); };
  document.getElementById("modalWaBtn").onclick = function () { openProductWhatsApp(product); };
  document.getElementById("productModal").classList.remove("hidden");
}

function openProductWhatsApp(product) {
  const message = "مرحباً " + settings().storeName + "، أرغب بطلب المنتج التالي:\n• *" + product.name +
    "*\n• السعر: " + Number(product.price).toLocaleString() + " ر.ي";
  window.open("https://wa.me/" + settings().whatsapp + "?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
}

function closeProductModal() { document.getElementById("productModal").classList.add("hidden"); }

function openShareModal(id) {
  currentShareProduct = store.products.find(function (product) { return Number(product.id) === Number(id); });
  if (!currentShareProduct) return;
  document.getElementById("shareProductText").textContent = currentShareProduct.name + " — " + Number(currentShareProduct.price).toLocaleString() + " ر.ي";
  document.getElementById("shareModal").classList.remove("hidden");
}

function closeShareModal() { document.getElementById("shareModal").classList.add("hidden"); }

async function copyProductShare() {
  if (!currentShareProduct) return;
  const text = currentShareProduct.name + " — " + Number(currentShareProduct.price).toLocaleString() + " ر.ي";
  try { await navigator.clipboard.writeText(text); showToast("تم نسخ بيانات المنتج.", "success"); }
  catch (_) { showToast("تعذر النسخ من هذا المتصفح.", "error"); }
}

function shareProductWhatsApp() {
  if (!currentShareProduct) return;
  const message = currentShareProduct.name + " — " + Number(currentShareProduct.price).toLocaleString() + " ر.ي";
  window.open("https://wa.me/?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
}

function addToCart(id) {
  const item = cart.find(function (entry) { return Number(entry.id) === Number(id); });
  if (item) item.qty++;
  else {
    const product = store.products.find(function (entry) { return Number(entry.id) === Number(id); });
    if (product) cart.push({ ...product, qty: 1 });
  }
  updateCartUI();
}

function changeQty(id, delta) {
  const index = cart.findIndex(function (item) { return Number(item.id) === Number(id); });
  if (index < 0) return;
  cart[index].qty += delta;
  if (cart[index].qty <= 0) cart.splice(index, 1);
  updateCartUI();
}
function syncPaymentOptions() {
  const codButton = document.getElementById("payCod");
  const bankButton = document.getElementById("payBank");
  if (!settings().codEnabled && !settings().bankEnabled) {
    document.getElementById("bankBox").classList.add("hidden");
    const submit = document.getElementById("submitOrderBtn");
    submit.disabled = true;
    submit.textContent = "لا توجد طريقة دفع مفعلة";
    codButton.classList.add("hidden");
    bankButton.classList.add("hidden");
    return;
  }
  document.getElementById("submitOrderBtn").disabled = false;
  document.getElementById("submitOrderBtn").textContent = "تأكيد الطلب";
  if (!settings().codEnabled && paymentMethod === "عند الاستلام") paymentMethod = "تحويل بنكي";
  if (!settings().bankEnabled && paymentMethod === "تحويل بنكي") paymentMethod = "عند الاستلام";
  setPayment(paymentMethod);
}

function updateShippingProgress(total) {
  const box = document.getElementById("shippingProgress");
  if (!settings().freeShippingEnabled) { box.classList.add("hidden"); return; }
  const threshold = Math.max(0, Number(settings().freeShippingThreshold) || 0);
  box.classList.remove("hidden");
  if (!threshold || total >= threshold) {
    document.getElementById("shippingMessage").textContent = "مبروك، حصلت على الشحن المجاني";
    document.getElementById("shippingPercent").textContent = "100%";
    document.getElementById("shippingBar").style.width = "100%";
  } else {
    const remaining = threshold - total;
    const percentage = Math.min(100, Math.round((total / threshold) * 100));
    document.getElementById("shippingMessage").textContent = "أضف " + remaining.toLocaleString() + " ر.ي للشحن المجاني";
    document.getElementById("shippingPercent").textContent = percentage + "%";
    document.getElementById("shippingBar").style.width = percentage + "%";
  }
}

function updateCartUI() {
  const count = cart.reduce(function (sum, item) { return sum + item.qty; }, 0);
  document.getElementById("cartBadge").textContent = count;
  const list = document.getElementById("cartItems");
  const checkout = document.getElementById("checkoutSection");
  if (!cart.length) {
    list.innerHTML = '<div class="py-16 text-center text-sm text-zinc-500">سلة المشتريات فارغة حالياً</div>';
    checkout.classList.add("hidden");
    updateShippingProgress(0);
    return;
  }
  checkout.classList.remove("hidden");
  let total = 0;
  list.innerHTML = cart.map(function (item) {
    total += Number(item.price) * item.qty;
    return '<div class="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-2.5"><img src="' + escapeHtml(item.image) + '" class="h-14 w-14 rounded-lg bg-[#0d0d0d] object-contain" />' +
      '<div class="flex-1"><h4 class="text-xs font-bold text-white">' + escapeHtml(item.name) + '</h4><p class="mt-0.5 text-xs font-bold text-amber-400">' +
      Number(item.price * item.qty).toLocaleString() + ' ر.ي</p></div><div class="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1">' +
      '<button onclick="changeQty(' + Number(item.id) + ',1)" class="px-1 font-bold text-amber-400">+</button><span class="text-xs font-bold">' + item.qty + '</span>' +
      '<button onclick="changeQty(' + Number(item.id) + ',-1)" class="px-1 font-bold text-zinc-400">−</button></div></div>';
  }).join("");
  document.getElementById("cartTotal").textContent = total.toLocaleString() + " ر.ي";
  updateShippingProgress(total);
  syncPaymentOptions();
}

function toggleCart(open) {
  document.getElementById("cartDrawer").classList.toggle("hidden", !open);
  if (open) updateCartUI();
}

function setPayment(method) {
  if (method === "عند الاستلام" && !settings().codEnabled) return;
  if (method === "تحويل بنكي" && !settings().bankEnabled) return;
  paymentMethod = method;
  const isBank = method === "تحويل بنكي";
  const cod = document.getElementById("payCod");
  const bank = document.getElementById("payBank");
  cod.className = "rounded-xl border py-2 text-xs font-bold " +
    (!isBank ? "border-amber-400 bg-amber-400/10 text-amber-300" : "border-zinc-800 bg-zinc-950 text-zinc-400");
  bank.className = "rounded-xl border py-2 text-xs font-bold " +
    (isBank ? "border-amber-400 bg-amber-400/10 text-amber-300" : "border-zinc-800 bg-zinc-950 text-zinc-400");
  cod.classList.toggle("hidden", !settings().codEnabled);
  bank.classList.toggle("hidden", !settings().bankEnabled);
  document.getElementById("bankBox").classList.toggle("hidden", !isBank);
  if (isBank) renderBankDetails();
}

function renderBankDetails() {
  const box = document.getElementById("bankDetails");
  const accounts = settings().bankAccounts || [];
  if (!accounts.length) {
    box.innerHTML = '<p class="rounded-lg bg-red-950/50 p-2 text-red-200">لا توجد حسابات تحويل مضافة حالياً.</p>';
    return;
  }
  box.innerHTML = accounts.map(function (account, index) {
    return '<div class="flex items-center justify-between gap-2 rounded-lg bg-zinc-900 p-2"><div><div class="font-bold text-white">' +
      escapeHtml(account.bank) + '</div><div>' + escapeHtml(account.name) + ': <span class="font-mono text-amber-400">' +
      escapeHtml(account.number) + '</span></div></div><button type="button" onclick="copyBankNumber(' + index +
      ')" class="rounded-md bg-amber-500/20 px-2.5 py-1 font-bold text-amber-300">نسخ</button></div>';
  }).join("");
}

async function copyBankNumber(index) {
  const account = (settings().bankAccounts || [])[index];
  if (!account) return;
  try { await navigator.clipboard.writeText(account.number); showToast("تم نسخ رقم الحساب.", "success"); }
  catch (_) { showToast("تعذر نسخ رقم الحساب من هذا المتصفح.", "error"); }
}

function compressReceipt(file) {
  return new Promise(function (resolve, reject) {
    if (!file || !file.type.startsWith("image/")) return reject(new Error("اختر ملف صورة صالحاً."));
    if (file.size > 10 * 1024 * 1024) return reject(new Error("حجم الصورة أكبر من 10MB."));
    const reader = new FileReader();
    reader.onerror = function () { reject(new Error("تعذرت قراءة الصورة.")); };
    reader.onload = function () {
      const image = new Image();
      image.onerror = function () { reject(new Error("تعذر فتح صورة السند.")); };
      image.onload = function () {
        const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        let data = canvas.toDataURL("image/jpeg", 0.62);
        if (data.length > 350000) data = canvas.toDataURL("image/jpeg", 0.42);
        if (data.length > 500000) return reject(new Error("الصورة كبيرة جداً بعد الضغط؛ اختر صورة أصغر."));
        resolve(data);
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function handleReceiptSelection(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) { clearReceipt(); return; }
  const submit = document.getElementById("submitOrderBtn");
  submit.disabled = true;
  try {
    pendingReceiptData = await compressReceipt(file);
    document.getElementById("receiptPreview").src = pendingReceiptData;
    document.getElementById("receiptPreviewWrap").classList.remove("hidden");
  } catch (error) {
    pendingReceiptData = "";
    event.target.value = "";
    document.getElementById("receiptPreviewWrap").classList.add("hidden");
    showToast(error.message, "error");
  } finally {
    submit.disabled = false;
  }
}

function clearReceipt() {
  pendingReceiptData = "";
  document.getElementById("receiptInput").value = "";
  document.getElementById("receiptPreview").removeAttribute("src");
  document.getElementById("receiptPreviewWrap").classList.add("hidden");
}

function makeOrderCode() {
  const existing = new Set((store.orders || []).map(function (order) { return String(order.orderCode || "").toUpperCase(); }));
  for (let attempt = 0; attempt < 10000; attempt++) {
    const code = "#WS-" + String(Math.floor(1000 + Math.random() * 9000));
    if (!existing.has(code)) return code;
  }
  for (let number = 1000; number <= 9999; number++) {
    const code = "#WS-" + number;
    if (!existing.has(code)) return code;
  }
  throw new Error("نفدت أرقام الطلبات المتاحة.");
}

function orderMessage(order) {
  const items = order.items.map(function (item) {
    return "▪️ " + item.name + " (" + item.qty + " × " + Number(item.price).toLocaleString() + " ر.ي)";
  }).join("\n");
  return "🛍️ *طلب جديد من متجر " + settings().storeName + "*\n\n" +
    "🔖 *رقم الطلب:* " + order.orderCode + "\n👤 *العميل:* " + order.customer +
    "\n📱 *الجوال:* " + order.phone + "\n📍 *العنوان:* " + order.address +
    "\n💳 *الدفع:* " + order.payment + (order.transferReference ? " (العملية: " + order.transferReference + ")" : "") +
    "\n\n📦 *الطلبات:*\n" + items + "\n\n💰 *الإجمالي:* " + Number(order.total).toLocaleString() + " ر.ي";
}

async function submitOrder() {
  const name = document.getElementById("custName").value.trim();
  const phone = document.getElementById("custPhone").value.trim();
  const address = document.getElementById("custAddress").value.trim();
  if (!name || !phone || !address) return showToast("يرجى تعبئة الاسم ورقم الجوال والعنوان لإتمام الطلب.", "error");
  if (!cart.length) return showToast("أضف منتجاً واحداً على الأقل إلى السلة.", "error");
  if (!settings().codEnabled && !settings().bankEnabled) return showToast("لا توجد طريقة دفع مفعلة حالياً.", "error");
  if (paymentMethod === "تحويل بنكي" && !settings().bankEnabled) return showToast("التحويل البنكي غير متاح حالياً.", "error");
  if (paymentMethod === "تحويل بنكي" && !pendingReceiptData) return showToast("أرفق صورة سند التحويل لإتمام الطلب.", "error");
  const submit = document.getElementById("submitOrderBtn");
  submit.disabled = true;
  const ref = document.getElementById("transferRef").value.trim();
  const total = cart.reduce(function (sum, item) { return sum + Number(item.price) * item.qty; }, 0);
  const order = {
    id: Date.now(),
    orderCode: makeOrderCode(),
    orderNumber: "",
    customerName: name,
    date: new Date().toISOString(),
    createdAt: "",
    customer: name,
    phone: phone,
    address: address,
    payment: paymentMethod,
    transferReference: paymentMethod === "تحويل بنكي" ? ref : "",
    receiptData: paymentMethod === "تحويل بنكي" ? pendingReceiptData : "",
    total: total,
    status: "قيد المراجعة",
    isNew: true,
    orderMode: settings().orderMode,
    items: cart.map(function (item) {
      return { id: item.id, name: item.name, price: Number(item.price), qty: item.qty };
    })
  };
  order.orderNumber = order.orderCode;
  order.createdAt = order.date;
  try {
    store.orders.unshift(order);
    store = saveStoreData(store);
  } catch (error) {
    store.orders.shift();
    console.warn("Local order cache is full; continuing with the cloud save attempt.", error);
  }
  currentOrderCode = order.orderNumber || order.orderCode;
  currentOrderMessage = orderMessage(order);
  document.getElementById("confirmedOrderCode").textContent = currentOrderCode;
  firebaseCloud.saveOrder(order).then(function () {
    currentOrderCode = order.orderNumber || order.orderCode;
    currentOrderMessage = orderMessage(order);
    document.getElementById("confirmedOrderCode").textContent = currentOrderCode;
    store = saveStoreData(store);
  }).catch(function (error) { console.warn("Order sync is pending.", error); });
  const waButton = document.getElementById("confirmationWhatsApp");
  const siteButton = document.getElementById("confirmationSiteButton");
  waButton.classList.toggle("hidden", settings().orderMode === "site");
  if (siteButton) siteButton.classList.toggle("hidden", settings().orderMode !== "both");
  document.getElementById("orderConfirmation").classList.remove("hidden");
  cart = [];
  clearReceipt();
  document.getElementById("transferRef").value = "";
  updateCartUI();
  submit.disabled = false;
}

async function copyOrderCode() {
  if (!currentOrderCode) return;
  try { await navigator.clipboard.writeText(currentOrderCode); showToast("تم نسخ رقم الطلب.", "success"); }
  catch (_) { showToast("تعذر نسخ رقم الطلب من هذا المتصفح.", "error"); }
}

function sendOrderWhatsApp() {
  if (!currentOrderMessage) return;
  window.open("https://wa.me/" + settings().whatsapp + "?text=" + encodeURIComponent(currentOrderMessage), "_blank", "noopener,noreferrer");
}

function closeOrderConfirmation() { document.getElementById("orderConfirmation").classList.add("hidden"); }
function openTracking() {
  document.getElementById("trackingInput").value = "";
  document.getElementById("trackingResult").innerHTML = "";
  document.getElementById("trackingModal").classList.remove("hidden");
  document.getElementById("trackingInput").focus();
}

function closeTracking() { document.getElementById("trackingModal").classList.add("hidden"); }

async function trackOrder() {
  const query = document.getElementById("trackingInput").value.trim();
  const result = document.getElementById("trackingResult");
  if (!query) {
    result.innerHTML = '<p class="text-sm text-zinc-400">أدخل رقم الطلب أو رقم الجوال.</p>';
    return;
  }
  const code = query.replace(/\s/g, "").toUpperCase();
  if (/^#WS-\d{4}$/.test(code)) {
      const cloudOrder = await firebaseCloud.track(code);
    if (cloudOrder) {
      result.innerHTML = '<div class="rounded-xl border border-amber-500/25 bg-zinc-900 p-3"><div class="flex justify-between text-sm"><strong class="text-amber-300">' +
        escapeHtml(cloudOrder.orderNumber || code) + '</strong><strong class="text-white">' + escapeHtml(cloudOrder.status || "قيد المراجعة") +
        '</strong></div><p class="mt-1 text-xs text-zinc-400">حالة الطلب الحالية</p></div>';
      return;
    }
  }
  const digits = query.replace(/\D/g, "");
  const matches = store.orders.filter(function (order) {
    return String(order.orderCode || "").toUpperCase() === code ||
      (digits.length >= 7 && String(order.phone || "").replace(/\D/g, "") === digits);
  }).slice(0, 10);
  if (!matches.length) {
    result.innerHTML = '<p class="rounded-xl bg-zinc-900 p-3 text-sm text-zinc-400">لم نعثر على طلب مطابق في هذا المتصفح.</p>';
    return;
  }
  result.innerHTML = matches.map(function (order) {
    return '<div class="rounded-xl border border-amber-500/25 bg-zinc-900 p-3"><div class="flex justify-between text-sm"><strong class="text-amber-300">' +
      escapeHtml(order.orderCode || "#WS-" + order.id) + '</strong><strong class="text-white">' +
      escapeHtml(order.status || "قيد المراجعة") + '</strong></div><p class="mt-1 text-xs text-zinc-400">' +
      Number(order.total).toLocaleString() + ' ر.ي • ' + escapeHtml(order.date || "") + '</p></div>';
  }).join("");
}

function openDirectWhatsApp() {
  const message = "مرحباً " + settings().storeName + "، أود الاستفسار عن منتجاتكم.";
  window.open("https://wa.me/" + settings().whatsapp + "?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
}

document.getElementById("receiptInput").addEventListener("change", handleReceiptSelection);
document.getElementById("trackingInput").addEventListener("keydown", function (event) {
  if (event.key === "Enter") trackOrder();
});

firebaseCloud.setListeners(function (next) {
  store = normalizeStoreData(next);
  bannerIdx = 0;
  init();
}, null);
installCategoryDelegation();
firebaseCloud.initialize();
init();
