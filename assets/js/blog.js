/* ==========================================================================
   blog.js — trang danh sách blog (/blog/) và trang bài viết (/blog/post.html)
   ========================================================================== */
import { site, blogCategories, posts } from "./data.js";
import { observeReveal, formatDate, esc, getParam, loadFragment, readingTime, icons } from "./main.js";

const sorted = [...posts].sort((a, b) => b.date.localeCompare(a.date));
const catName = (id) => blogCategories.find((c) => c.id === id)?.name ?? id;
const countOf = (id) => (id ? sorted.filter((p) => p.category === id).length : sorted.length);
const listUrl = (id) => (id ? `/blog/?category=${encodeURIComponent(id)}` : "/blog/");
const postUrl = (slug) => `/blog/post.html?slug=${encodeURIComponent(slug)}`;

/* ---------- Thanh thể loại (menu dọc desktop + chip ngang mobile) ---------- */
function renderCategories(activeId) {
  const items = [{ id: "", name: "Tất cả" }, ...blogCategories];
  const current = (id) => (id === (activeId ?? "") ? ' aria-current="page"' : "");

  const list = document.getElementById("cat-list");
  if (list)
    list.innerHTML = items
      .map(
        (c) => `<li><a class="cat-link" href="${listUrl(c.id)}" data-cat="${esc(c.id)}"${current(c.id)}>
          <span>${esc(c.name)}</span><span class="cat-count">${countOf(c.id)}</span></a></li>`
      )
      .join("");

  const pills = document.getElementById("cat-pills");
  if (pills) {
    pills.innerHTML = items
      .map((c) => `<li><a class="cat-pill" href="${listUrl(c.id)}" data-cat="${esc(c.id)}"${current(c.id)}>${esc(c.name)}</a></li>`)
      .join("");
    pills.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "center" });
  }
}

/* ---------- Trang danh sách ---------- */
function postCard(p, i) {
  return `
  <a href="${postUrl(p.slug)}" class="group card card-hover reveal flex items-center gap-5 p-5 sm:gap-8 sm:p-7" style="--d:${Math.min(i, 6) * 60}ms">
    <div class="min-w-0 flex-1">
      <span class="chip">${esc(catName(p.category))}</span>
      <h2 class="mt-3 text-xl font-bold tracking-tight text-zinc-950 transition-colors group-hover:text-brand-600 sm:text-2xl dark:text-white dark:group-hover:text-brand-400">${esc(p.title)}</h2>
      ${p.excerpt ? `<p class="mt-1.5 line-clamp-2 text-[0.95rem] text-zinc-500 dark:text-zinc-400">${esc(p.excerpt)}</p>` : ""}
      <p class="mt-3 font-mono text-xs text-zinc-400 dark:text-zinc-500"><time datetime="${esc(p.date)}">${formatDate(p.date)}</time> by ${esc(site.author)}</p>
    </div>
    <span class="arrow-cta inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-brand-600 dark:text-brand-400">
      <span class="hidden sm:inline">Xem</span>
      <span class="grid size-10 place-items-center rounded-full border border-brand-200 bg-brand-50 transition-colors group-hover:border-brand-500 group-hover:bg-brand-500 group-hover:text-white dark:border-brand-500/30 dark:bg-brand-500/10 dark:group-hover:text-zinc-950">${icons.arrowRight("size-4")}</span>
    </span>
  </a>`;
}

function renderList(activeId) {
  const listEl = document.getElementById("post-list");
  const items = activeId ? sorted.filter((p) => p.category === activeId) : sorted;

  document.getElementById("blog-heading").textContent = activeId ? catName(activeId) : "Blog";
  document.getElementById("blog-sub").textContent = activeId
    ? `${items.length} bài viết trong thể loại ${catName(activeId)}.`
    : "Ghi chép về công nghệ, boardgame và những điều thú vị trong cuộc sống.";
  document.title = `${activeId ? catName(activeId) + " · " : ""}Blog · ${site.author}`;

  listEl.innerHTML = items.length
    ? items.map(postCard).join("")
    : `<div class="card reveal grid place-items-center gap-2 px-6 py-16 text-center">
         <p class="text-lg font-semibold text-zinc-900 dark:text-white">Chưa có bài viết nào</p>
         <p class="text-sm text-zinc-500">Thể loại này sẽ sớm có nội dung. Quay lại sau nhé!</p>
       </div>`;
  renderCategories(activeId);
  observeReveal(listEl);
}

function initList() {
  const valid = (id) => (blogCategories.some((c) => c.id === id) ? id : "");
  renderList(valid(getParam("category")));

  // Lọc thể loại không cần tải lại trang
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-cat]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const id = valid(a.dataset.cat);
    history.pushState({ id }, "", listUrl(id));
    renderList(id);
  });
  window.addEventListener("popstate", () => renderList(valid(getParam("category"))));
}

/* ---------- Trang bài viết ---------- */
function notFound(container) {
  container.innerHTML = `
    <div class="grid place-items-center gap-3 py-16 text-center">
      <p class="font-mono text-sm font-semibold text-brand-600 dark:text-brand-400">404</p>
      <h1 class="text-2xl font-extrabold text-zinc-950 dark:text-white">Không tìm thấy bài viết</h1>
      <p class="text-zinc-500">Bài viết có thể đã bị đổi tên hoặc chưa được đăng.</p>
      <a href="/blog/" class="mt-2 inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600">${icons.arrowLeft()} Về trang Blog</a>
    </div>`;
}

function initProgressBar() {
  const bar = document.getElementById("read-progress");
  if (!bar) return;
  let raf = 0;
  const update = () => {
    raf = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
  };
  addEventListener("scroll", () => (raf ||= requestAnimationFrame(update)), { passive: true });
  addEventListener("resize", update, { passive: true });
  update();
}

async function initPost() {
  const slug = getParam("slug");
  const post = sorted.find((p) => p.slug === slug);
  const article = document.getElementById("post-article");

  renderCategories(post?.category);
  if (!post) return notFound(article);

  const back = document.getElementById("back-link");
  back.href = listUrl(post.category);

  document.title = `${post.title} · ${site.author}`;
  document.querySelector('meta[name="description"]')?.setAttribute("content", post.excerpt || post.title);
  document.getElementById("post-cat").textContent = catName(post.category);
  document.getElementById("post-title").textContent = post.title;
  const time = document.getElementById("post-date");
  time.textContent = formatDate(post.date);
  time.dateTime = post.date;

  const body = document.getElementById("post-body");
  const html = await loadFragment(`/content/blog/${encodeURIComponent(post.slug)}.html`);
  body.innerHTML = html ?? `<p class="text-center italic text-zinc-500">Nội dung bài viết đang được cập nhật.</p>`;
  if (html) document.getElementById("post-reading").textContent = `· ${readingTime(html)} phút đọc`;

  // Bài trước / bài sau
  const i = sorted.indexOf(post);
  const newer = sorted[i - 1];
  const older = sorted[i + 1];
  const navLink = (p, label, align) =>
    p
      ? `<a href="${postUrl(p.slug)}" class="group card card-hover flex flex-col gap-1 p-4 sm:p-5 ${align}">
           <span class="text-xs font-semibold uppercase tracking-wider text-zinc-400">${label}</span>
           <span class="font-semibold text-zinc-900 transition-colors group-hover:text-brand-600 dark:text-zinc-100 dark:group-hover:text-brand-400">${esc(p.title)}</span>
         </a>`
      : "<span class=\"hidden sm:block\"></span>";
  const nav = document.getElementById("post-nav");
  if (newer || older) {
    nav.innerHTML = navLink(older, "← Bài trước", "") + navLink(newer, "Bài sau →", "sm:text-right");
    nav.hidden = false;
  }

  initProgressBar();
  observeReveal();
}

/* ---------- Khởi chạy theo trang ---------- */
if (document.body.dataset.page === "blog-post") initPost();
else initList();
