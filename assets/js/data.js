/* ==========================================================================
   DỮ LIỆU TRANG — sửa ở đây để thêm bài blog, thể loại, dự án.
   --------------------------------------------------------------------------
   • Thêm bài blog:
       1. Tạo file nội dung  content/blog/<slug>.html  (chỉ cần phần thân bài,
          dùng thẻ h2 = BIG SECTION, h3 = Section, p, ul, ...).
       2. Thêm một mục vào mảng `posts` bên dưới với cùng `slug`.
       3. Chạy  npm run build:posts  để tạo blog/<slug>.html (cũng chạy lại khi sửa
          title, excerpt hoặc xóa bài), rồi commit file đó.
   • Thêm dự án: tương tự, file  content/projects/<slug>.html  + mục trong `projects`.
   • Thể loại blog được "fix cứng" trong `blogCategories`.
   Ngày viết theo định dạng ISO: "YYYY-MM-DD" (trang sẽ hiển thị dd/mm/yyyy).
   ========================================================================== */

export const site = {
  author: "Do Gia Huy",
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
    slug: "huong-dan-choi-uno",
    title: "Hướng dẫn chơi bài UNO: luật classic và luật wild",
    date: "2026-12-28",
    category: "boardgame",
    excerpt: "Các lá bài trong bộ UNO và tác dụng, luật cộng lẻ, luật cộng dồn, cách tính điểm xếp hạng và những điểm cần thống nhất trước ván.",
  },
  {
    slug: "xa-lanh-oop",
    title: "Vì sao các ngôn ngữ lập trình ngày càng xa lánh OOP?",
    date: "2026-12-25",
    category: "it",
    excerpt: "Những sai lầm của OOP trong khoa học máy tính lẫn thực tế, vì sao Go và Rust bỏ class, và vì sao đến Java cũng đang đổi ý.",
  },
  {
    slug: "tien-len-mien-nam",
    title: "Hướng dẫn chơi Tiến lên miền Nam chuẩn quốc tế",
    date: "2026-12-25",
    category: "boardgame",
    excerpt: "Luật chơi đầy đủ cho người mới: thứ tự lá bài, các bộ hợp lệ, chặt heo, tới trắng, cách tính điểm và những điểm cần thống nhất trước ván.",
  },
  {
    slug: "cheatsheet-git",
    title: "Cheatsheet Git: lệnh, cú pháp và ứng dụng",
    date: "2026-12-23",
    category: "it",
    excerpt: "Bảng tra cứu các lệnh Git thường dùng: cú pháp, tùy chọn quan trọng và cách áp dụng vào tình huống thực tế.",
  },
  {
    slug: "pai-gow-tiles",
    title: "Pai Gow Tiles (Bài Cửu): bộ 32 quân bài và 2 trò chơi chuẩn Boardgame",
    date: "2026-12-14",
    category: "boardgame",
    excerpt: "Làm quen với 32 quân Pai Gow Tiles, 16 cặp từ mạnh đến yếu, luật chơi Classic cho 2 đến 8 người và luật 3-Tile Drafting cho 2 đến 5 người.",
  },
  {
    slug: "giai-rubik-pyraminx",
    title: "Cách giải Rubik Pyraminx cho người mới bắt đầu",
    date: "2026-04-02",
    category: "boardgame",
    excerpt: "Giải Rubik tam giác theo 3 bước, chỉ với 3 công thức ngắn: có hình xoay từng động tác, sơ đồ biến đổi, mẹo đếm chấm và cách giải trong 5 đến 10 giây.",
  },
  {
    slug: "giai-rubik-6x6-7x7",
    title: "Cách giải Rubik 6x6, 7x7 và các khối bậc cao hơn cho người mới bắt đầu",
    date: "2026-03-24",
    category: "boardgame",
    excerpt: "Một công thức giải tâm, một công thức ghép cạnh và một công thức Parity cho 6x6, 7x7 rồi mọi khối từ 8x8 trở lên, kèm cách xử lý tâm động, OLL Parity và PLL Parity.",
  },
  {
    slug: "giai-rubik-5x5",
    title: "Cách giải Rubik 5x5 cho người mới bắt đầu",
    date: "2026-03-07",
    category: "boardgame",
    excerpt: "Đưa khối 5x5 về 3x3 bằng 4 công thức cơ bản: giải tâm theo dấu cộng rồi góc, ghép cạnh bộ ba, kèm bảng nhận diện các trường hợp cuối và hình xoay từng động tác.",
  },
  {
    slug: "giai-rubik-4x4",
    title: "Cách giải Rubik 4x4 cho người mới bắt đầu",
    date: "2026-02-27",
    category: "boardgame",
    excerpt: "Đưa khối 4x4 về 3x3 bằng 2 công thức ngắn: giải tâm, ghép cạnh, rồi xử lý tâm động, Parity lật cạnh và Parity hoán vị cạnh, có hình xoay từng động tác.",
  },
  {
    slug: "giai-rubik-2x2",
    title: "Cách giải Rubik 2x2 cho người mới bắt đầu",
    date: "2026-02-19",
    category: "boardgame",
    excerpt: "Giải khối 2x2 theo 3 bước với 3 đoạn công thức ngắn: có hình xoay từng động tác, sơ đồ biến đổi và mẹo để giải trong 5 đến 10 giây.",
  },
  {
    slug: "giai-rubik-3x3",
    title: "Cách giải Rubik 3x3 cho người mới bắt đầu",
    date: "2026-02-13",
    category: "boardgame",
    excerpt: "Giải khối Rubik theo 7 bước, chỉ với 7 công thức ngắn: có hình xoay từng động tác, sơ đồ biến đổi và mẹo nhớ cho người hay quên.",
  },
  {
    slug: "cha-tom-thanh-hoa",
    title: "Cách làm chả tôm nướng chuẩn vị Thanh Hóa",
    date: "2026-02-07",
    category: "doi-song",
    excerpt: "Vỏ bánh phở nướng than giòn rụm, nhân tôm thịt đỏ cam màu gấc: nguyên liệu cho 4 người, cách làm từng bước và cách ăn đúng điệu.",
  },
  {
    slug: "giai-rubik-square-1",
    title: "Cách giải Rubik Square-1 cho người mới bắt đầu",
    date: "2026-01-15",
    category: "boardgame",
    excerpt: "Khối rubik duy nhất trong thi đấu biết đổi hình dạng: cách đọc ký hiệu, dồn mảnh, đưa về hình vuông rồi giải xong với 9 công thức, có hình xoay và sơ đồ từng bước.",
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
