/* ==========================================================================
   rubik.js — vẽ khối Rubik bằng SVG ngay trên trình duyệt (không cần file ảnh).
   blog.js chỉ tải file này khi bài viết có phần tử [data-cube].
   --------------------------------------------------------------------------
   Khối luôn được cầm: vàng ở trên, trắng ở dưới, xanh lá phía trước.
   <div data-cube="3d" data-mask="eo"><code>F R U R' U' F'</code></div>
       khối 3D có nút xem xoay; trạng thái đầu = trạng thái mà công thức sẽ giải xong.
   <span data-cube="top" data-mask="co" data-fix="R U R' U R U2 R'"></span>
       hình nhìn từ trên xuống; data-fix = các bước còn lại để giải xong.
   Cỡ khác 3x3: đặt data-size="2", "4", "5", "6", "7"... ở chính phần tử đó hoặc ở phần tử bọc ngoài.
   Từ 4x4 trở lên có thêm: r l u d f b = xoay 2 lớp ngoài cùng lúc;  3r, 4r... = xoay 3, 4... lớp ngoài cùng lúc;
             2R, 3R... = chỉ lớp thứ 2, thứ 3...;  M = phần chính giữa (bậc chẵn: hai lớp giữa, bậc lẻ: một lớp).
   Tùy chọn: data-base   trạng thái đích khác khối đã giải (ghi bằng các bước xoay)
             data-mask   phần được tô màu, xem `masks`; "one:x,y,z" = chỉ một viên, thêm viên bằng dấu ";"
                         "tam:UF" = chỉ tô viên tâm của các mặt được kể tên; 5x5: thêm "+" ở cuối = chỉ tô dấu cộng, "o" = chỉ viên chính giữa;
                         thêm số ở cuối = chỉ phần lõi có tọa độ không quá số đó ("tam:UF1"), "a-b" = chỉ một loại viên, ghép bằng dấu phẩy ("tam:UF1,0-2")
                         "loi:1" = mọi viên tâm và các viên cạnh có tọa độ không quá 1
             data-arrows "c" / "e": mũi tên tới chỗ đúng của góc / cạnh (hình top)
                         hình 3d: "x,y,z>x,y,z;..." = mũi tên giữa các ô, thêm chữ cái mặt nếu viên có nhiều ô ("2,1,2F")
             data-view="d"  lật ngược khối để thấy đáy;  "l" thấy mặt trước và mặt trái;  "t" nhìn cao hơn, rõ mặt trên và mặt trước;  data-twist  hé sẵn bước đầu kèm mũi tên
             data-label  mô tả hình cho trình đọc màn hình
   ========================================================================== */

/* ---------- Mô hình: mỗi ô màu có vị trí viên p và hướng mặt n ----------
   Tọa độ mỗi trục: bậc lẻ đếm liền, ví dụ 5x5 là -2 đến 2;  bậc chẵn không có lớp 0, ví dụ 4x4 là -2, -1, 1, 2. */
/** Tọa độ các lớp trên một trục của khối bậc size, từ nhỏ đến lớn. */
const lineOf = (size) => Array.from({ length: size }, (_, i) => i - (size - 1) / 2).map((v) => (size % 2 ? v : v + Math.sign(v) / 2));
export const COLORS = { U: "#facc15", D: "#ffffff", F: "#16a34a", B: "#2563eb", R: "#f97316", L: "#dc2626" };
export const GREY = "#6b7280", PLASTIC = "#18181b";
const NORMALS = { U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1], R: [1, 0, 0], L: [-1, 0, 0] };
/* [trục, phía, chiều]: chiều -1 = quay âm quanh trục, tức xuôi kim đồng hồ khi nhìn thẳng vào mặt R, U, F */
const MOVES = { R: [0, 1, -1], L: [0, -1, 1], U: [1, 1, -1], D: [1, -1, 1], F: [2, 1, -1], B: [2, -1, 1], M: [0, 0, 1],
  /* xoay cả khối (phía null): x theo chiều R, y theo U, z theo F */
  x: [0, null, -1], y: [1, null, -1], z: [2, null, -1] };

/** Các lớp mà một bước xoay làm chuyển động; null = cả khối. */
function layersOf(count, letter, side, size) {
  if (side === null) return null;
  if (size < 4) return [side];
  if (letter === "M") return size % 2 ? [0] : [-1, 1];
  const order = side > 0 ? lineOf(size).reverse() : lineOf(size); // từ lớp ngoài cùng phía đó trở vào
  return letter === letter.toLowerCase() ? order.slice(0, +count || 2) : [order[(+count || 1) - 1]];
}
export const parse = (alg, size = 3) =>
  (alg || "").replace(/’/g, "'").split(/\s+/).filter(Boolean).map((text) => {
    const [, count, letter, suffix] = text.match(/^(\d*)([a-zA-Z])(.?)/);
    const [axis, side, dir] = MOVES[letter] ?? MOVES[letter.toUpperCase()];
    return { text, axis, layers: layersOf(count, letter, side, size), turns: suffix === "2" ? dir * 2 : suffix === "'" ? -dir : dir };
  });
export const invert = (moves) => moves.map((m) => ({ ...m, turns: -m.turns })).reverse();

export function rotate(v, axis, angle) {
  const c = Math.cos(angle), s = Math.sin(angle), a = (axis + 1) % 3, b = (axis + 2) % 3, r = [...v];
  r[a] = v[a] * c - v[b] * s;
  r[b] = v[a] * s + v[b] * c;
  return r;
}
const snap = (v) => v.map((n) => Math.round(n) + 0);

/** Khối đã giải. 2x2 chính là 8 viên góc của 3x3, nên mọi cách xoay và công thức dùng chung được. */
export function solved(size = 3) {
  const out = [], line = lineOf(size === 2 ? 3 : size);
  for (const [face, n] of Object.entries(NORMALS))
    for (const i of line)
      for (const j of line) {
        const axis = n.findIndex(Boolean), p = n.map((v) => v * line.at(-1));
        p[(axis + 1) % 3] = i;
        p[(axis + 2) % 3] = j;
        out.push({ face, home: p, p, n });
      }
  return size === 2 ? out.filter((s) => kind(s) === 3) : out;
}
export const apply = (state, moves) =>
  moves.reduce((st, m) => st.map((s) => {
    if (m.layers && !m.layers.includes(s.p[m.axis])) return s;
    const turn = (v) => snap(rotate(v, m.axis, (m.turns * Math.PI) / 2));
    return { ...s, p: turn(s.p), n: turn(s.n) };
  }), state);

/* ---------- Phần được tô màu theo từng bước giải (xét theo vị trí gốc của viên) ---------- */
const edge = (s) => Math.max(...s.home.map(Math.abs)); // tọa độ lớp ngoài cùng
const kind = (s) => s.home.filter((v) => Math.abs(v) === edge(s)).length; // 1 tâm, 2 cạnh, 3 góc
const low = (s) => s.home[1] < edge(s);
const masks = {
  all: () => true,
  tc: (s) => kind(s) < 3, // tâm và cạnh
  cross: (s) => kind(s) === 1 || (kind(s) === 2 && s.home[1] === -edge(s)),
  l1: (s) => kind(s) === 1 || s.home[1] === -edge(s),
  l2: (s) => kind(s) === 1 || low(s),
  eo: (s) => low(s) || (s.face === "U" && kind(s) < 3),
  co: (s) => low(s) || s.face === "U",
  cp: (s) => low(s) || s.face === "U" || kind(s) === 3,
};
/** "tam:UF", "tam:UF+", "tam:UFo", "tam:UF1", "tam:UF1,0-2" (xem đầu file). */
function centerMask(spec) {
  const [, faces, rest] = spec.match(/^([A-Z]+)(.*)$/), parts = rest.split(",");
  return (s) => {
    if (kind(s) !== 1 || !faces.includes(s.face)) return false;
    const [near, far] = s.home.map(Math.abs).sort((a, b) => a - b); // số lớn nhất là lớp ngoài cùng
    return parts.some((part) =>
      part === "" ? true : part === "+" ? near === 0 : part === "o" ? far === 0 : part.includes("-") ? part === `${near}-${far}` : far <= +part);
  };
}
const maskOf = (name = "all") => {
  const [type, spec] = name.split(":");
  if (type === "tam") return centerMask(spec);
  if (type === "one") return (s) => kind(s) === 1 || spec.split(";").includes(String(s.home));
  if (type === "loi") return (s) => kind(s) === 1 || (kind(s) === 2 && s.home.some((v) => Math.abs(v) <= +spec));
  return masks[type];
};

/* ---------- Vẽ khối 3D ---------- */
/* Mọi cỡ đều vẽ trong khung rộng 3 đơn vị: cell = bề rộng một viên, at(lớp) = khoảng cách từ tâm khối tới tâm viên */
function makeGrid(size) {
  const cell = 3 / size, layers = lineOf(size);
  return { layers, cell, at: (v) => (size % 2 ? v : v - Math.sign(v) / 2) * cell };
}
const grids = {};
export const LINE = 0.085, BORDER = 0.12; // bề rộng khe đen giữa các mảnh và nét viền (bo góc) của ô màu, tính trên màn hình
const gridOf = (state) => (grids[state.length] ??= makeGrid(Math.round(Math.sqrt(state.length / 6))));
/* từ 6x6, ô nhỏ hơn hẳn nên khe và viền thu nhỏ theo cùng tỉ lệ */
const fine = (cell) => Math.min(1, cell / 0.6);
/* [xoay ngang, ngả, lật]: d = lật ngược khối để thấy đáy trắng, mặt trước vẫn hướng về người xem */
export const views = { u: [-0.62, 0.5, 0], d: [0.62, -0.5, Math.PI], l: [0.62, 0.5, 0], t: [-0.45, 0.72, 0] };
export const project = (v, [yaw, pitch, roll]) => rotate(rotate(rotate(v, 1, yaw), 0, pitch), 2, roll);
export const pt = (v) => `${Math.round(v[0] * 100) / 100} ${Math.round(-v[1] * 100) / 100}`;
export const poly = (pts) => `M${pts.map(pt).join("L")}Z`;

/* ---------- Dùng chung với square1.js và pyraminx.js ---------- */
/** Thu nhỏ một đa giác lồi (tọa độ màn hình) để chừa khe đen; trả về nét vẽ đã bo góc. */
export function sticker(pts, fill) {
  let area = 0, around = 0;
  const n = pts.length, next = (i) => pts[(i + 1) % n];
  pts.forEach((p, i) => { const q = next(i); area += (p[0] * q[1] - q[0] * p[1]) / 2; around += Math.hypot(q[0] - p[0], q[1] - p[1]); });
  const full = (LINE + BORDER) / 2, gap = Math.min(full, (1.1 * Math.abs(area)) / around), turn = Math.sign(area);
  if (gap < 0.012) return "";
  /* mỗi cạnh lùi vào trong `gap`, đỉnh mới là giao điểm của hai cạnh kề */
  const lines = pts.map((p, i) => { const q = next(i), len = Math.hypot(q[0] - p[0], q[1] - p[1]), a = (-(q[1] - p[1]) / len) * turn, b = ((q[0] - p[0]) / len) * turn; return [a, b, a * p[0] + b * p[1] + gap]; });
  const inner = lines.map(([a, b, c], i) => { const [d, e, f] = lines[(i + 1) % n], det = a * e - b * d; return [(c * e - b * f) / det, (a * f - c * d) / det]; });
  return `<path d="${poly(inner)}" fill="${fill}" stroke="${fill}" stroke-width="${+((BORDER * gap) / full).toFixed(3)}"/>`;
}

/** Mũi tên nét đen viền trắng chạy qua các điểm trên màn hình. */
export function arrow(pts, width = 0.17) {
  const [x2, y2] = pts.at(-1), [x1, y1] = pts.at(-2), len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len, k = width / 0.17;
  const line = `M${pts.map(pt).join("L")}`, tip = poly([[x2 - uy * 0.36 * k, y2 + ux * 0.36 * k], [x2 + ux * 0.6 * k, y2 + uy * 0.6 * k], [x2 + uy * 0.36 * k, y2 - ux * 0.36 * k]]);
  return `<path d="${line}" fill="none" stroke="#fff" stroke-width="${0.36 * k}"/><path d="${tip}" fill="#fff" stroke="#fff" stroke-width="${0.2 * k}"/><path d="${line}" fill="none" stroke="${PLASTIC}" stroke-width="${width}"/><path d="${tip}" fill="${PLASTIC}"/>`;
}

/** Bốn góc của một ô vuông tâm c, pháp tuyến dọc trục `axis`, nửa cạnh ha / hb. */
function quad(c, axis, ha, hb) {
  const a = (axis + 1) % 3, b = (axis + 2) % 3;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
    const v = [...c];
    v[a] += i * ha;
    v[b] += j * hb;
    return v;
  });
}

/**
 * Nửa cạnh [ha, hb] của ô màu, sao cho khe đen rộng đúng LINE trên màn hình ở mọi mặt và mọi cỡ khối:
 * mặt càng nghiêng, khe trong không gian càng phải rộng để bù lại.
 */
function halfSize(cell, axis, place) {
  const [a, b] = [1, 2].map((k) => { const v = [0, 0, 0]; v[(axis + k) % 3] = 1; return place(v); });
  const area = Math.abs(a[0] * b[1] - a[1] * b[0]) || 1e-6;
  return [b, a].map((v) => cell / 2 - Math.min(cell * 0.32, ((LINE + BORDER) / 2) * fine(cell) * (Math.hypot(v[0], v[1]) / area)));
}

/** Mũi tên chạy theo chiều xoay, vòng qua hai mặt đang nhìn thấy của lớp. */
function arrow3d(move, place, view, grid) {
  const { axis, layers, turns } = move, a = (axis + 1) % 3, b = (axis + 2) % 3, R = 1.54;
  /* mũi tên nằm giữa các lớp cùng xoay */
  const mid = layers ? layers.reduce((sum, l) => sum + grid.at(l), 0) / layers.length : 0;
  const at = (i, j) => { const v = [0, 0, 0]; v[axis] = mid; v[a] = i; v[b] = j; return v; };
  const sa = a === 1 && view[1] < 0 ? -1 : 1, sb = b === 1 && view[1] < 0 ? -1 : 1;
  let path = [at(sa * R, -sb * 0.8), at(sa * R, sb * R), at(-sa * 0.8, sb * R)];
  if ((turns > 0) !== (sa * sb > 0)) path = path.reverse();
  const end = path[2], along = path[1].map((x, i) => Math.sign(Math.round((end[i] - x) * 10)));
  const side = [0, 0, 0];
  side[axis] = Math.min(0.46, (grid.cell * (layers?.length ?? 2)) / 2);
  const back = end.map((x, i) => x - along[i] * 0.55);
  const head = [back.map((x, i) => x + side[i]), end.map((x, i) => x + along[i] * 0.2), back.map((x, i) => x - side[i])];
  const line = `M${[path[0], path[1], back].map((v) => pt(place(v))).join("L")}`, tip = poly(head.map(place));
  return `<g stroke-linejoin="round"><path d="${line}" fill="none" stroke="#fff" stroke-width=".36"/><path d="${tip}" fill="#fff" stroke="#fff" stroke-width=".2"/><path d="${line}" fill="none" stroke="#18181b" stroke-width=".17"/><path d="${tip}" fill="#18181b"/></g>`;
}

/** Mũi tên cong nối các ô đang nhìn thấy: "x,y,z>x,y,z;..." (xem data-arrows ở đầu file). */
function links3d(spec, state, view) {
  const { cell, at } = gridOf(state);
  const spot = (text) => {
    const [, p, face] = text.match(/^([-\d,]+)([A-Z]?)$/);
    const s = state.find((q) => String(q.p) === p && (!face || String(q.n) === String(NORMALS[face])));
    return project(s.p.map((x, i) => at(x) + (s.n[i] * cell) / 2), view);
  };
  return spec.split(";").map((link) => {
    const [[x1, y1], [x2, y2]] = link.split(">").map(spot), len = Math.hypot(x2 - x1, y2 - y1);
    const ux = (x2 - x1) / len, uy = (y2 - y1) / len, bend = 0.16 * len;
    /* d = quãng đường dọc theo mũi tên, off = độ lệch sang bên */
    const on = (d, off) => pt([x1 + ux * d - uy * off, y1 + uy * d + ux * off]);
    const line = `M${on(0, 0)}Q${on(len / 2, bend * 2)} ${on(len - 0.2, bend * 0.45)}`;
    const tip = `M${on(len - 0.34, bend * 0.45 + 0.24)}L${on(len + 0.06, 0)}L${on(len - 0.36, bend * 0.45 - 0.2)}Z`;
    return `<g stroke-linejoin="round" stroke-linecap="round"><path d="${line}" fill="none" stroke="#fff" stroke-width=".24"/><path d="${tip}" fill="#fff" stroke="#fff" stroke-width=".14"/><path d="${line}" fill="none" stroke="#18181b" stroke-width=".11"/><path d="${tip}" fill="#18181b"/></g>`;
  }).join("");
}

export function draw3d(state, mask, view = views.u, move = null, progress = 0, arrow = false) {
  const axis = move?.axis ?? 1, eye = rotate(rotate([0, 0, 1], 0, -view[1]), 1, -view[0]);
  const angle = move ? (move.turns * Math.PI * progress) / 2 : 0;
  const grid = gridOf(state), { layers, cell, at } = grid, order = eye[axis] > 0 ? layers : [...layers].reverse();
  /* vẽ mũi tên sau lớp xoay cuối cùng để không bị lớp khác đè lên */
  const last = move && (move.layers ? order.filter((l) => move.layers.includes(l)).at(-1) : order[1]);
  let out = "";
  for (const layer of order) {
    const moving = move && (!move.layers || move.layers.includes(layer));
    const turn = (v) => (moving ? rotate(v, axis, angle) : v);
    const place = (v) => project(turn(v), view);
    const visible = (n) => place(n)[2] > 0.001;
    let body = "";
    for (const n of Object.values(NORMALS)) {
      if (!visible(n)) continue;
      const na = n.findIndex(Boolean), c = [0, 0, 0];
      c[axis] = at(layer);
      c[na] += n[na] * (na === axis ? cell / 2 : 1.5);
      const half = [1.5, 1.5, 1.5];
      half[axis] = cell / 2;
      body += poly(quad(c, na, half[(na + 1) % 3], half[(na + 2) % 3]).map(place));
    }
    const fills = {}, halves = [0, 1, 2].map((a) => halfSize(cell, a, place));
    for (const s of state) {
      if (s.p[axis] !== layer || !visible(s.n)) continue;
      const fill = mask(s) ? COLORS[s.face] : GREY;
      fills[fill] = (fills[fill] || "") + poly(quad(s.p.map((x, i) => at(x) + (s.n[i] * cell) / 2), s.n.findIndex(Boolean), ...halves[s.n.findIndex(Boolean)]).map(place));
    }
    out += `<path d="${body}" fill="${PLASTIC}" stroke="${PLASTIC}" stroke-width=".06"/>`;
    for (const [fill, d] of Object.entries(fills)) out += `<path d="${d}" fill="${fill}" stroke="${fill}" stroke-width="${+(BORDER * fine(cell)).toFixed(3)}" stroke-linejoin="round"/>`;
    if (moving && arrow && layer === last) out += arrow3d(move, place, view, grid);
  }
  return out;
}

/* ---------- Vẽ mặt trên nhìn từ trên xuống, kèm viền 4 mặt bên ---------- */
export function drawTop(state, mask, arrows) {
  const { layers, cell, at: pos } = gridOf(state), wide = +(cell - 0.16 * fine(cell)).toFixed(3), side = cell / 2 + 0.26;
  let out = `<rect x="-1.56" y="-1.56" width="3.12" height="3.12" rx=".16" fill="${PLASTIC}"/>`;
  for (const s of state) {
    if (s.p[1] !== layers.at(-1)) continue;
    const [nx, ny, nz] = s.n, fill = mask(s) ? COLORS[s.face] : GREY;
    const w = nx ? 0.24 : wide, h = nz ? 0.24 : wide;
    const x = pos(s.p[0]) + nx * side, y = pos(s.p[2]) + nz * side;
    if (ny < 0) continue;
    const edge = ny ? "" : ` stroke="${PLASTIC}" stroke-width=".05"`;
    out += `<rect x="${+(x - w / 2).toFixed(2)}" y="${+(y - h / 2).toFixed(2)}" width="${w}" height="${h}" rx=".1" fill="${fill}"${edge}/>`;
  }
  if (arrows) {
    const size = arrows === "c" ? 3 : 2;
    const links = state.filter((s) => s.face === "U" && kind(s) === size && String(s.p) !== String(s.home)).map((s) => [s.p, s.home]);
    /* bậc chẵn: các viên của cùng một cạnh dùng chung một mũi tên */
    const last = layers.at(-1), mid = (p) => (size === 2 && layers.length % 2 === 0 ? p.map((v) => (Math.abs(v) < last ? 0 : v)) : p);
    const pairs = new Map(links.map((link) => link.map(mid)).map((link) => [String(link), link]));
    let halo = "", lines = ""; // viền trắng nằm dưới mọi mũi tên, để mũi tên không chìm vào khe đen
    for (const [from, to] of pairs.values()) {
      const [x1, y1, x2, y2] = [from[0], from[2], to[0], to[2]].map(pos), len = Math.hypot(x2 - x1, y2 - y1);
      const ux = (x2 - x1) / len, uy = (y2 - y1) / len, f = (n) => +n.toFixed(2);
      const at = (d, off) => `${f(x1 + ux * d - uy * off)} ${f(y1 + uy * d + ux * off)}`;
      halo += `<path d="M${at(0.2, 0)}L${at(len - 0.1, 0)}M${at(len - 0.42, 0.2)}L${at(len - 0.02, 0)}L${at(len - 0.42, -0.2)}Z" stroke="#fff" stroke-width=".3" stroke-linejoin="round" fill="#fff"/>`;
      lines += `<path d="M${at(0.2, 0)}L${at(len - 0.35, 0)}" stroke="#18181b" stroke-width=".13"/><path d="M${at(len - 0.42, 0.2)}L${at(len - 0.02, 0)}L${at(len - 0.42, -0.2)}Z" fill="#18181b"/>`;
    }
    out += halo + lines;
  }
  return out;
}

/* ---------- Gắn vào trang ---------- */
const icon = (d) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;
const ICONS = { play: icon("M7 4v16l13-8z"), pause: icon("M6 4h4v16H6zm8 0h4v16h-4z"), step: icon("M5 4v16l10-8zm11 0h3v16h-3z"), reset: icon("M12 5V1L6 6l6 5V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z") };
const attr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
export const svg = (box, label, body) => `<svg viewBox="${box}" role="img" aria-label="${attr(label)}">${body}</svg>`;
const sizeOf = (el) => +(el.closest("[data-size]")?.dataset.size ?? 3);
const still = matchMedia?.("(prefers-reduced-motion: reduce)");

function mountPlayer(el) {
  const { mask: name, base, view: v, label = "Khối Rubik", twist, arrows } = el.dataset, size = sizeOf(el);
  const moves = parse(el.querySelector("code")?.textContent, size);
  const mask = maskOf(name), view = views[v || "u"];
  const states = [apply(apply(solved(size), parse(base, size)), invert(moves))];
  for (const m of moves) states.push(apply(states.at(-1), [m]));
  player(el, moves, {
    label,
    time: (m) => 380 + 170 * (Math.abs(m.turns) - 1),
    rest: (at) => {
      const hint = twist !== undefined && at === 0;
      return draw3d(states[at], mask, view, hint ? moves[0] : null, hint ? 0.22 / Math.abs(moves[0].turns) : 0, hint) + (arrows && at === 0 ? links3d(arrows, states[0], view) : "");
    },
    frame: (from, t) => draw3d(states[from], mask, view, moves[from], t),
  });
}

/**
 * Gắn khung hình và các nút xem xoay vào el, dùng chung cho mọi loại khối.
 * moves: các bước, mỗi bước có `text`;  rest(at): hình đứng yên sau `at` bước;  frame(from, t): hình giữa bước `from`, t từ 0 đến 1;
 * time(move): số mili giây của một bước;  onRest(at): gọi mỗi khi khối dừng lại.
 */
export function player(el, moves, { label, rest: draw, frame: drawFrame, time: timeOf, onRest }) {
  const code = el.querySelector("code"), box = document.createElement("div");
  box.className = "cube-3d";
  box.innerHTML = svg("-2.75 -2.75 5.5 5.5", label, "");
  el.prepend(box);
  const canvas = box.firstChild;
  let at = 0, raf = 0, timer = 0, playing = false;
  const rest = () => { canvas.innerHTML = draw(at); onRest?.(at); };
  rest();
  if (!moves.length) return;

  code.innerHTML = moves.map((m) => `<span>${m.text}</span>`).join(" ");
  const chips = [...code.children];
  const bar = document.createElement("div");
  bar.className = "cube-bar";
  bar.innerHTML = `<button type="button" data-do="play"></button>${moves.length > 1 ? `<button type="button" data-do="step" aria-label="Xoay một bước" title="Xoay một bước">${ICONS.step}</button><button type="button" data-do="reset" aria-label="Về đầu" title="Về đầu">${ICONS.reset}</button>` : ""}`;
  el.append(bar);
  const main = bar.firstChild;
  const sync = () => {
    chips.forEach((c, i) => c.classList.toggle("is-on", i === at - 1));
    main.innerHTML = playing ? `${ICONS.pause} Dừng` : `${ICONS.play} Xem xoay`;
  };
  const stop = () => { cancelAnimationFrame(raf); clearTimeout(timer); playing = false; rest(); sync(); };

  function step(done) {
    const from = at, move = moves[from], time = still?.matches ? 0 : timeOf(move);
    at++;
    sync();
    if (!time) { rest(); return done(); }
    let start;
    const frame = (now) => {
      start ??= now;
      const t = Math.min(1, (now - start) / time);
      if (t === 1) { rest(); return done(); }
      canvas.innerHTML = drawFrame(from, t * t * (3 - 2 * t));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }
  const run = () => {
    if (at === moves.length || !el.isConnected) return stop();
    step(() => { timer = setTimeout(run, still?.matches ? 700 : 160); });
  };
  bar.addEventListener("click", (e) => {
    const action = e.target.closest("button")?.dataset.do;
    if (!action) return;
    const wasPlaying = playing;
    stop();
    if (action === "play" && !wasPlaying) {
      if (at === moves.length) { at = 0; rest(); }
      playing = true;
      sync();
      timer = setTimeout(run, at ? 0 : 250);
    } else if (action === "step") {
      if (at === moves.length) at = 0;
      step(() => {});
    } else if (action === "reset") {
      at = 0;
      rest();
      sync();
    }
  });
  sync();
}

function mountTop(el) {
  const { mask, base, fix, arrows, label = "Mặt trên của khối Rubik" } = el.dataset;
  const size = sizeOf(el), state = apply(apply(solved(size), parse(base, size)), invert(parse(fix, size)));
  el.innerHTML = svg("-1.9 -1.9 3.8 3.8", label, drawTop(state, maskOf(mask), arrows));
}

export function mountCubes(root = document) {
  for (const el of root.querySelectorAll("[data-cube]")) (el.dataset.cube === "top" ? mountTop : mountPlayer)(el);
}
