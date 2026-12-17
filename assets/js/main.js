/* ==========================================================================
   main.js — hành vi chung cho mọi trang
   (theme sáng/tối, menu mobile, header khi cuộn, hiệu ứng xuất hiện, tiện ích)
   ========================================================================== */

const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Theme sáng / tối ---------- */
const themeMeta = document.querySelector('meta[name="theme-color"]');
const syncThemeMeta = () => themeMeta?.setAttribute("content", root.classList.contains("dark") ? "#09090b" : "#ffffff");
syncThemeMeta();

document.querySelectorAll("[data-theme-toggle]").forEach((btn) =>
  btn.addEventListener("click", () => {
    const dark = !root.classList.contains("dark");
    const apply = () => {
      root.classList.toggle("dark", dark);
      syncThemeMeta();
    };
    // Chuyển màu mượt bằng View Transitions nếu trình duyệt hỗ trợ
    if (document.startViewTransition && !reduceMotion) document.startViewTransition(apply);
    else apply();
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch {}
  })
);

/* ---------- Menu mobile ---------- */
const menuBtn = document.querySelector("[data-menu-toggle]");
const mobileNav = document.getElementById("mobile-nav");

function setMenu(open) {
  if (!menuBtn || !mobileNav) return;
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Đóng menu" : "Mở menu");
  mobileNav.dataset.open = String(open);
  mobileNav.inert = !open;
}
setMenu(false);
menuBtn?.addEventListener("click", () => setMenu(menuBtn.getAttribute("aria-expanded") !== "true"));
mobileNav?.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
window.matchMedia("(min-width: 768px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });

/* ---------- Header: đổ bóng khi cuộn ---------- */
const header = document.getElementById("site-header");
let ticking = false;
const onScroll = () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    header?.toggleAttribute("data-scrolled", window.scrollY > 8);
    ticking = false;
  });
};
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ---------- Hiệu ứng xuất hiện khi cuộn tới ---------- */
const revealObserver =
  "IntersectionObserver" in window && !reduceMotion
    ? new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          }
        },
        { rootMargin: "0px 0px -6% 0px", threshold: 0.06 }
      )
    : null;

/** Gắn hiệu ứng xuất hiện cho các phần tử .reveal trong `scope`. */
export function observeReveal(scope = document) {
  scope.querySelectorAll(".reveal:not(.is-visible)").forEach((el) => {
    if (revealObserver) revealObserver.observe(el);
    else el.classList.add("is-visible");
  });
}
observeReveal();

/* ---------- Năm hiện tại ở footer ---------- */
document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

/* ==========================================================================
   Tiện ích dùng chung cho các trang Blog / Dự án
   ========================================================================== */

/** "2026-12-17" → "17/12/2026" */
export function formatDate(iso) {
  const [y, m, d] = String(iso).split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
}

/** Thoát ký tự HTML cho chuỗi lấy từ dữ liệu. */
export function esc(value = "") {
  return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/** Đọc tham số trên URL. */
export const getParam = (name) => new URLSearchParams(location.search).get(name);

/** Tải một đoạn HTML nội dung (content/...). Trả về null nếu không có. */
export async function loadFragment(url) {
  try {
    const res = await fetch(url, { cache: "no-cache" });
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  }
}

/** Ước lượng thời gian đọc (phút). */
export function readingTime(html) {
  const words = html.replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

const svg = (path, cls = "size-4") =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;

export const icons = {
  arrowRight: (c) => svg('<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>', c),
  arrowLeft: (c) => svg('<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>', c),
  external: (c) => svg('<path d="M7 17 17 7"/><path d="M8 7h9v9"/>', c),
  github: (c) => svg('<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65S8.93 17.38 9 18v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>', c),
  folder: (c) => svg('<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>', c),
  dice: (c) => svg('<rect width="18" height="18" x="3" y="3" rx="3"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/>', c),
  code: (c) => svg('<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>', c),
  clock: (c) => svg('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>', c),
};
