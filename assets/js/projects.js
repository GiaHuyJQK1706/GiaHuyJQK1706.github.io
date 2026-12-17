/* ==========================================================================
   projects.js — danh sách dự án (/projects/) và chi tiết (/projects/detail.html)
   ========================================================================== */
import { site, projects, projectCategories } from "./data.js";
import { observeReveal, esc, getParam, loadFragment, icons } from "./main.js";

const catName = (id) => projectCategories[id] ?? id;
const detailUrl = (slug) => `/projects/detail.html?slug=${encodeURIComponent(slug)}`;
const catIcon = (id) => (id === "boardgame" ? icons.dice("size-5") : id === "it" ? icons.code("size-5") : icons.folder("size-5"));
const tagList = (tags = []) =>
  tags.map((t) => `<span class="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[0.7rem] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">${esc(t)}</span>`).join("");

/* ---------- Danh sách ---------- */
function initList() {
  const listEl = document.getElementById("project-list");
  listEl.innerHTML = projects
    .map(
      (p, i) => `
    <a href="${detailUrl(p.slug)}" class="group card card-hover reveal grid items-center gap-4 p-5 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] sm:gap-8 sm:px-7 sm:py-6" style="--d:${Math.min(i, 6) * 60}ms">
      <div class="flex min-w-0 items-center gap-4">
        <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-md shadow-brand-500/25 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">${catIcon(p.category)}</span>
        <div class="min-w-0">
          <h2 class="truncate text-lg font-bold tracking-tight text-zinc-950 transition-colors group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-400">${esc(p.title)}</h2>
          ${p.summary ? `<p class="truncate text-sm text-zinc-500 dark:text-zinc-400">${esc(p.summary)}</p>` : ""}
        </div>
      </div>
      <div class="min-w-0 space-y-2">
        <p class="text-sm text-zinc-600 dark:text-zinc-300"><span class="text-zinc-400">Thể loại:</span> <span class="font-medium">${esc(catName(p.category))}</span></p>
        <div class="flex flex-wrap gap-1.5">${tagList(p.tags)}</div>
      </div>
      <span class="arrow-cta inline-flex items-center gap-2 text-sm font-medium italic text-brand-600 dark:text-brand-400">
        Click để xem chi tiết ${icons.arrowRight("size-4")}
      </span>
    </a>`
    )
    .join("");
  observeReveal(listEl);
}

/* ---------- Chi tiết ---------- */
async function initDetail() {
  const p = projects.find((x) => x.slug === getParam("slug"));
  const article = document.getElementById("project-article");

  if (!p) {
    article.innerHTML = `
      <div class="grid place-items-center gap-3 py-16 text-center">
        <p class="font-mono text-sm font-semibold text-brand-600 dark:text-brand-400">404</p>
        <h1 class="text-2xl font-extrabold text-zinc-950 dark:text-white">Không tìm thấy dự án</h1>
        <a href="/projects/" class="mt-2 inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600">${icons.arrowLeft()} Về danh sách dự án</a>
      </div>`;
    return;
  }

  document.title = `${p.title} · ${site.author}`;
  document.querySelector('meta[name="description"]')?.setAttribute("content", p.summary || p.title);
  document.getElementById("project-cat").textContent = catName(p.category);
  document.getElementById("project-title").textContent = p.title;
  document.getElementById("project-summary").textContent = p.summary ?? "";
  document.getElementById("project-tags").innerHTML = tagList(p.tags);

  const btn = (href, label, icon, primary) =>
    href
      ? `<a href="${esc(href)}" target="_blank" rel="noopener" class="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
          primary
            ? "bg-brand-500 text-white shadow-md shadow-brand-500/25 hover:bg-brand-600 dark:text-zinc-950 dark:hover:bg-brand-400"
            : "border border-zinc-200 text-zinc-700 hover:border-brand-400 hover:text-brand-600 dark:border-zinc-700 dark:text-zinc-300 dark:hover:text-brand-400"
        }">${icon} ${label}</a>`
      : "";
  document.getElementById("project-links").innerHTML =
    btn(p.links?.demo, "Xem demo", icons.external(), true) + btn(p.links?.repo, "Mã nguồn", icons.github(), !p.links?.demo);

  const html = await loadFragment(`/content/projects/${encodeURIComponent(p.slug)}.html`);
  document.getElementById("project-body").innerHTML =
    html ?? `<p class="text-center italic text-zinc-500">Nội dung giới thiệu đang được cập nhật.</p>`;
  observeReveal();
}

if (document.body.dataset.page === "project-detail") initDetail();
else initList();
