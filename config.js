// إعدادات Firebase الخاصة بواجهة الويب (ليست بيانات اعتماد سرية).
(function () {
  const firebaseConfig = {
    apiKey: "AIzaSyAa0nteSjCsaGQ-ZJy0P6OvNPUsJKDsxE",
    authDomain: "alwesam-store-5c08e.firebaseapp.com",
    projectId: "alwesam-store-5c08e",
    storageBucket: "alwesam-store-5c08e.firebasestorage.app",
    messagingSenderId: "128770187993",
    appId: "1:128770187993:web:40f00e3232b193e07d94c8"
  };
  window.firebaseConfig = firebaseConfig;
  window.FIREBASE_CONFIG = firebaseConfig;
})();
window.STORE_DEFAULTS = {
  name: "جولد ستور للساعات",
  whatsapp: "967700000000",
  bank: "بنك الكريمي | رقم الحساب: 0000000000",
  password: "wesam123",
  gold: "#d6b15e",
  banners: ["نفحات تليق بك", "أصالة العطر.. وفخامة الاختيار", "توصيل سريع إلى بابك"],
  features: ["عطور أصلية 100%", "دفع عند الاستلام", "شحن سريع وآمن"]
};
