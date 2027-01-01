/* ==========================================================================
   build-posts.mjs — tạo blog/<slug>.html cho từng bài trong assets/js/data.js
   --------------------------------------------------------------------------
   Facebook, Zalo, Messenger... không chạy JavaScript khi đọc thẻ og:*, nên mỗi
   bài cần một file HTML riêng có sẵn tiêu đề và mô tả. Khuôn là blog/post.html.
   Chạy: npm run build:posts   (không sửa tay các file được tạo ra)
   ========================================================================== */
import { readdir, readFile, rm, writeFile } from "node:fs/promises";

const ORIGIN = "https://giahuyjqk1706.github.io";
const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");

const source = await read("assets/js/data.js");
const { site, posts } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
const template = await read("blog/post.html");

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Thay đúng một chỗ trong khuôn; báo lỗi nếu khuôn đã đổi khiến không tìm thấy. */
function swap(html, pattern, value) {
  if (!pattern.test(html)) throw new Error(`blog/post.html thiếu phần khớp với ${pattern}`);
  return html.replace(pattern, () => value);
}

function render(post) {
  const title = esc(post.title);
  const description = esc(post.excerpt || post.title);
  const url = `${ORIGIN}/blog/${post.slug}.html`;
  return [
    [/<!DOCTYPE html>/, "<!DOCTYPE html>\n<!-- Tạo tự động từ blog/post.html bằng npm run build:posts. Không sửa tay. -->"],
    [/<title>.*?<\/title>/, `<title>${title} - ${esc(site.author)}</title>`],
    [/<meta name="description".*?>/, `<meta name="description" content="${description}">`],
    [/<meta property="og:type".*?>/, `<meta property="og:type" content="article">\n  <meta property="og:site_name" content="${esc(site.author)}">`],
    [/<meta property="og:title".*?>/, `<meta property="og:title" content="${title}">`],
    [/<meta property="og:description".*?>/, `<meta property="og:description" content="${description}">`],
    [/<meta property="og:url".*?>/, `<meta property="og:url" content="${url}">\n  <link rel="canonical" href="${url}">`],
    [/data-page="blog-post"/, `data-page="blog-post" data-slug="${post.slug}"`],
  ].reduce((html, [pattern, value]) => swap(html, pattern, value), template);
}

const KEEP = ["index.html", "post.html"];
const wanted = new Set(posts.map((p) => `${p.slug}.html`));
for (const { slug } of posts)
  if (!/^[a-z0-9-]+$/.test(slug) || KEEP.includes(`${slug}.html`)) throw new Error(`slug không hợp lệ: "${slug}"`);

await Promise.all(posts.map((p) => writeFile(new URL(`blog/${p.slug}.html`, root), render(p))));

// Dọn trang của những bài đã bị xóa khỏi data.js
for (const file of await readdir(new URL("blog/", root)))
  if (file.endsWith(".html") && !KEEP.includes(file) && !wanted.has(file) && (await read(`blog/${file}`)).includes("data-slug="))
    await rm(new URL(`blog/${file}`, root));

console.log(`Đã tạo ${posts.length} trang bài viết trong blog/`);
