/* ==========================================================================
   DỮ LIỆU TRANG — sửa ở đây để thêm bài blog, thể loại, dự án.
   --------------------------------------------------------------------------
   • Thêm bài blog:
       1. Tạo file nội dung  content/blog/<slug>.html  (chỉ cần phần thân bài,
          dùng thẻ h2 = BIG SECTION, h3 = Section, p, ul, ...).
       2. Thêm một mục vào mảng `posts` bên dưới với cùng `slug`.
   • Thêm dự án: tương tự, file  content/projects/<slug>.html  + mục trong `projects`.
   • Thể loại blog được "fix cứng" trong `blogCategories`.
   Ngày viết theo định dạng ISO: "YYYY-MM-DD" (trang sẽ hiển thị dd/mm/yyyy).
   ========================================================================== */

export const site = {
  author: "Do Gia Huy",
  role: "Software Engineer",
  tagline: "Xây dựng sản phẩm gọn gàng, nhanh và đẹp.",
};

/** Thể loại blog — thứ tự ở đây là thứ tự trên thanh menu dọc. */
export const blogCategories = [
  { id: "it", name: "IT" },
  { id: "boardgame", name: "Boardgame" },
  { id: "doi-song", name: "Đời sống" },
];

/** Danh sách bài blog. Bài mới nhất nên để trên cùng (trang vẫn tự sắp xếp theo ngày). */
export const posts = [
  {
    slug: "cheatsheet-git",
    title: "Cheatsheet Git: lệnh, cú pháp và ứng dụng",
    date: "2026-12-23",
    category: "it",
    excerpt: "Bảng tra cứu các lệnh Git thường dùng: cú pháp, tùy chọn quan trọng và cách áp dụng vào tình huống thực tế.",
  },
  {
    slug: "blog-1",
    title: "Blog 1",
    date: "2026-12-17",
    category: "it",
    excerpt: "Bài viết mẫu đầu tiên. Thay tiêu đề, mô tả và nội dung bằng bài viết thật của bạn.",
  },
  {
    slug: "blog-2",
    title: "Blog 2",
    date: "2026-12-10",
    category: "boardgame",
    excerpt: "Bài viết mẫu thứ hai, thuộc thể loại Boardgame.",
  },
  {
    slug: "blog-3",
    title: "Blog 3",
    date: "2026-12-01",
    category: "doi-song",
    excerpt: "Bài viết mẫu thứ ba, thuộc thể loại Đời sống.",
  },
];

/** Thể loại dự án (dùng cho nhãn "Thể loại: ..."). */
export const projectCategories = {
  it: "Công nghệ thông tin",
  boardgame: "Boardgame",
};

/** Danh sách dự án / sản phẩm. */
export const projects = [
  {
    slug: "du-an-abc",
    title: "Dự án ABC",
    category: "it",
    summary: "Mô tả ngắn một dòng về dự án.",
    tags: ["HTML", "Tailwind CSS", "JavaScript"],
    links: { repo: "https://github.com/GiaHuyJQK1706", demo: "" },
  },
  {
    slug: "san-pham-xyz",
    title: "Sản phẩm XYZ",
    category: "boardgame",
    summary: "Mô tả ngắn một dòng về sản phẩm.",
    tags: ["Thiết kế", "Luật chơi"],
    links: { repo: "", demo: "" },
  },
];
