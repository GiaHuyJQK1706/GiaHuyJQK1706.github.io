# GiaHuyJQK1706.github.io

Trang web cá nhân của **Do Gia Huy**: https://giahuyjqk1706.github.io

- **Công nghệ:** HTML, CSS, JavaScript thuần (ES modules), không framework.
- **Giao diện:** Tailwind CSS v4 (build sẵn ra 1 file CSS ~10 KB gzip), font Open Sans (giao diện) + Ubuntu Mono (khối code) tự host.
- **Tính năng:** sáng/tối theo hệ thống (có nút chuyển), responsive, hiệu ứng xuất hiện khi cuộn, chuyển trang mượt (View Transitions), thanh tiến độ đọc bài.

## Cấu trúc

```
index.html               Trang Profile (giới thiệu)
blog/index.html          Danh sách blog + menu dọc thể loại (?category=it)
blog/<slug>.html         Trang riêng từng bài, có og:title riêng (tạo tự động, KHÔNG sửa tay)
blog/post.html           Khuôn của trang bài viết, cũng nhận link kiểu cũ (?slug=cheatsheet-git)
projects/index.html      Danh sách dự án / sản phẩm
projects/detail.html     Chi tiết dự án (?slug=du-an-abc)
404.html                 Trang không tìm thấy
content/blog/*.html      Nội dung từng bài blog
content/projects/*.html  Nội dung từng dự án
assets/js/data.js        Dữ liệu: thể loại blog, danh sách bài, danh sách dự án
assets/js/main.js        Hành vi chung (theme, menu mobile, hiệu ứng)
assets/js/rubik.js       Vẽ khối Rubik từ 2x2 trở lên bằng SVG trong bài viết ([data-cube], cách dùng ở đầu file)
assets/js/square1.js     Vẽ khối Square-1 cùng kiểu, dùng khi bài có [data-size="sq1"] (cách dùng ở đầu file)
assets/js/pyraminx.js    Vẽ khối Pyraminx cùng kiểu, dùng khi bài có [data-size="pyra"] (cách dùng ở đầu file)
assets/img/favicon.svg   Icon của web (bản gốc vector); apple-touch-icon.png và og-icon.png (ảnh khi chia sẻ link) xuất từ file này
assets/css/style.css     CSS đã build (KHÔNG sửa tay)
scripts/build-posts.mjs  Tạo blog/<slug>.html từ blog/post.html và data.js
src/input.css            Nguồn Tailwind + kiểu nội dung (.prose-content)
```

## Thêm bài blog

1. Tạo `content/blog/<slug>.html`, chỉ viết phần thân bài:
   - `<h2>` = BIG SECTION (gạch dưới dày màu lục bảo), `<h3>` = Section
   - `<p class="lead">` = câu mở đầu in nghiêng, căn giữa
   - dùng được `p, ul, ol, strong, a, code, pre, blockquote, img, table`
   - xem `content/blog/cheatsheet-git.html` làm mẫu (mục lục, bảng, khối code)
2. Thêm một mục vào mảng `posts` trong `assets/js/data.js` (cùng `slug`, `date` dạng `YYYY-MM-DD`, `category` là id trong `blogCategories`).
3. Chạy `npm run build:posts` (không cần `npm install`) để tạo `blog/<slug>.html`, rồi commit file đó. Nhờ file này, link chia sẻ lên Facebook, Zalo... hiện đúng tiêu đề và mô tả của bài. Chạy lại mỗi khi sửa `title`, `excerpt`, xóa bài hoặc sửa `blog/post.html`.

Link tới bài khác trong nội dung viết dạng `/blog/<slug>.html`.

Thêm thể loại: sửa mảng `blogCategories` trong `assets/js/data.js`.
Thêm dự án: tạo `content/projects/<slug>.html` (mẫu: `du-an-abc.html`) và thêm mục vào `projects`, gồm `slug`, `title`, `category` (id trong `projectCategories`), `summary`, `tags`, `links.repo`, `links.demo`.

## Phát triển

```bash
npm install
npm run dev       # Tailwind watch, tự build lại CSS khi sửa HTML/JS/CSS
python3 -m http.server 5173   # xem thử tại http://localhost:5173
```

Chỉ khi dùng class Tailwind **mới** mới cần build lại CSS (`npm run build:css`) rồi commit `assets/css/style.css`.
Trang cần chạy qua web server (GitHub Pages hoặc server cục bộ), mở file trực tiếp sẽ không tải được nội dung bài viết.
