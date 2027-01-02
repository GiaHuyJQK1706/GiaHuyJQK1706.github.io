/* ==========================================================================
   pyraminx.js — vẽ khối Pyraminx (Rubik tam giác) bằng SVG, cùng kiểu với các khối trong rubik.js.
   blog.js tải file này thay cho rubik.js khi bài viết có [data-size="pyra"].
   --------------------------------------------------------------------------
   Khối luôn được cầm: đỉnh U ở trên, xanh lá phía trước, đỏ bên trái, xanh dương bên phải, vàng ở đáy.
   Ký hiệu: U L R B = xoay hai lớp ở đỉnh trên, trái, phải, sau;  u l r b = chỉ xoay viên đỉnh nhọn;
            y = [U] = quay cả khối quanh đỉnh trên, tương tự với [L] [R] [B];  dấu ' = ngược kim đồng hồ.
   <div data-size="pyra"> bọc ngoài, bên trong:
   <div data-cube="3d" data-mask="all"><code>R U R' U'</code></div>
       khối 3D có nút xem xoay; trạng thái đầu = trạng thái mà công thức sẽ giải xong.
   <span data-cube="top" data-fix="R U R' U'"></span>
       chóp trên (hai lớp của U) nhìn thẳng từ đỉnh xuống, mặt trước ở phía dưới hình; data-fix = các bước còn lại để giải xong.
   Tùy chọn: data-base   trạng thái đích khác khối đã giải (ghi bằng các bước xoay)
             data-mask   phần được tô màu, xem `masks`;  "e:LR,UB" = logo và các viên cạnh được kể tên (theo chỗ gốc);
                         thêm "-" ở đầu ("-e:LR") = chỉ viên cạnh, không tô logo
             data-match  đánh dấu chấm lên các ô cạnh tầng trên đã khớp màu với logo của mặt đó
             data-view   "d" nhìn từ dưới lên để thấy đáy
             data-twist  hé sẵn bước đầu kèm mũi tên;  data-label  mô tả hình cho trình đọc màn hình
   ========================================================================== */
import { arrow, COLORS, GREY, invert, PLASTIC, player, poly, project, rotate, sticker, svg } from "./rubik.js";

/* ---------- Mô hình ----------
   Mọi điểm trên khối ghi bằng 4 số nguyên [u, l, r, b] có tổng bằng 3: càng gần đỉnh nào thì số đó càng lớn.
   Mỗi ô màu là một tam giác gồm 3 điểm như vậy, nên xoay 120 độ quanh một đỉnh chỉ là hoán vị 3 số còn lại. */
const NAMES = "ULRB", FACE = { B: "F", R: "L", L: "R", U: "D" }; // mặt đối diện đỉnh B là mặt trước, ...
/* CYCLE[v][i] = chỗ mà đỉnh i đi tới khi xoay đỉnh v xuôi kim đồng hồ */
const CYCLE = [[0, 3, 1, 2], [2, 1, 3, 0], [3, 0, 2, 1], [1, 2, 0, 3]];
const sum = (s, v) => s.p.reduce((n, q) => n + q[v], 0);

export function solved() {
  const out = [];
  for (let away = 0; away < 4; away++) {
    const [a, b, c] = [0, 1, 2, 3].filter((v) => v !== away);
    const at = (i, j) => { const q = [0, 0, 0, 0]; q[a] = i; q[b] = j; q[c] = 3 - i - j; return q; };
    for (let i = 0; i < 3; i++)
      for (let j = 0; i + j < 3; j++) {
        out.push([at(i + 1, j), at(i, j + 1), at(i, j)]);
        if (i + j < 2) out.push([at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)]);
      }
    out.forEach((p, i) => {
      if (!Array.isArray(p)) return;
      const total = [0, 1, 2, 3].map((v) => p.reduce((n, q) => n + q[v], 0)), top = Math.max(...total);
      /* tổng lớn nhất: 7 = đỉnh nhọn, 5 = trụ, 4 = cạnh */
      out[i] = { p, face: FACE[NAMES[away]], kind: top === 7 ? "tip" : top === 5 ? "axis" : "edge", id: [0, 1, 2, 3].filter((v) => (top === 4 ? total[v] === 4 : total[v] === top)).map((v) => NAMES[v]).join("") };
    });
  }
  return out;
}

export const parse = (alg) =>
  (alg || "").replace(/’/g, "'").split(/\s+/).filter(Boolean).map((text) => {
    const [, name, prime] = text.match(/^(\[[ULRB]\]|[ULRBulrby])('?)$/), letter = name.replace(/[[\]]/g, "").replace("y", "U");
    /* from = lớp bắt đầu từ đâu: 0 cả khối, 1 hai lớp, 2 chỉ đỉnh nhọn */
    return { text, v: NAMES.indexOf(letter.toUpperCase()), from: /[[y]/.test(name) ? 0 : letter === letter.toUpperCase() ? 1 : 2, turns: prime ? -1 : 1 };
  });
/** Ô màu có nằm trong phần đang xoay không. */
const inside = (s, m) => m.from === 0 || sum(s, m.v) > 3 * m.from;
const spin = (q, v, turns) => {
  for (let n = (turns + 3) % 3; n > 0; n--) { const r = []; q.forEach((x, i) => { r[CYCLE[v][i]] = x; }); q = r; }
  return q;
};
export const apply = (state, moves) => moves.reduce((st, m) => st.map((s) => (inside(s, m) ? { ...s, p: s.p.map((q) => spin(q, m.v, m.turns)) } : s)), state);

/* ---------- Phần được tô màu (xét theo chỗ gốc của viên) ---------- */
const masks = {
  all: () => true,
  tip: (s) => s.kind === "tip",
  axis: (s) => s.kind === "axis",
  edge: (s) => s.kind === "edge",
  logo: (s) => s.kind !== "edge",
  l1: (s) => s.kind !== "edge" || !s.id.includes("U"),
};
const maskOf = (name = "all") => {
  const [type, spec] = name.split(":");
  if (!spec) return masks[type];
  const ids = spec.split(",");
  return (s) => (s.kind === "edge" ? ids.includes(s.id) : type === "e");
};

/* ---------- Hình học ---------- */
const EDGE = 4.5, H = EDGE * Math.sqrt(2 / 3), R3 = EDGE / Math.sqrt(3);
const VERTS = [[0, 0.75 * H, 0], [-EDGE / 2, -H / 4, R3 / 2], [EDGE / 2, -H / 4, R3 / 2], [0, -H / 4, -R3]];
const place = (q) => [0, 1, 2].map((k) => q.reduce((n, x, i) => n + (x * VERTS[i][k]) / 3, 0));
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => a.map((x) => x / Math.hypot(...a));
const AXES = VERTS.map(unit);
/** Quay quanh trục của đỉnh v; góc dương = xuôi kim đồng hồ khi nhìn thẳng vào đỉnh. */
function turnBy(v, angle) {
  const k = AXES[v], c = Math.cos(angle), s = -Math.sin(angle);
  return (p) => { const x = cross(k, p), d = dot(k, p) * (1 - c); return p.map((n, i) => n * c + x[i] * s + k[i] * d); };
}
const mean = (pts) => [0, 1, 2].map((k) => pts.reduce((n, p) => n + p[k], 0) / pts.length);

/* [xoay ngang, ngả, lật] như rubik.js, kèm độ dời để hình nằm giữa khung */
const centered = (view) => { const ys = VERTS.map((p) => project(p, view)[1]), xs = VERTS.map((p) => project(p, view)[0]); return [...view, (Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2]; };
const views = { u: [-0.7, 0.42, 0], d: [-0.62, -0.62, 0] };
for (const k in views) views[k] = centered(views[k]);
const TOP = [0, Math.PI / 2, 0, 0, 0], CAP = { v: 0, from: 1, turns: 1 };
const screen = (p, view) => { const q = project(p, view); return [q[0] - view[3], q[1] - view[4], q[2]]; };

/** Hướng nhìn, tính theo trục của khối. */
const eyeOf = (view) => rotate(rotate([0, 0, 1], 0, -view[1]), 1, -view[0]);

/** Các mặt của phần khối nằm giữa hai lát cắt vuông góc trục v (lo, hi tính theo tọa độ 0..3). */
function slab(v, lo, hi) {
  const rest = [0, 1, 2, 3].filter((i) => i !== v);
  const at = (i, h) => { const q = [0, 0, 0, 0]; q[v] = h; q[i] = 3 - h; return q; };
  const corners = (h) => (h === 3 ? [at(rest[0], 3)] : rest.map((i) => at(i, h)));
  const sides = rest.map((i, k) => { const j = rest[(k + 1) % 3]; return { pts: hi === 3 ? [at(i, lo), at(j, lo), at(i, 3)] : [at(i, lo), at(j, lo), at(j, hi), at(i, hi)] }; });
  const caps = [{ pts: corners(lo), cut: lo > 0 }];
  if (hi < 3) caps.push({ pts: corners(hi), cut: true });
  return [...sides, ...caps];
}

/* ---------- Vẽ khối 3D ---------- */
const TAU = Math.PI * 2, WALL = "#2b2b30";
export function draw3d(state, mask, view = views.u, move = null, progress = 0, hint = false, mark = false) {
  const top = view === TOP; // chỉ vẽ chóp trên
  const eye = eyeOf(view), v = move?.v ?? 0, cut = move?.from ?? 0;
  const turned = turnBy(v, ((move?.turns ?? 0) * TAU * progress) / 3), still = (p) => p;
  /* khối tách làm tối đa hai phần lồi: phần đứng yên và phần đang xoay, phần nào xa mắt hơn thì vẽ trước */
  const parts = cut ? [{ lo: 0, hi: cut, turn: still }, { lo: cut, hi: 3, turn: turned }] : [{ lo: 0, hi: 3, turn: turned }];
  if (dot(eye, AXES[v]) < 0) parts.reverse();
  let out = "";
  for (const { lo, hi, turn } of top ? parts.slice(1) : parts) {
    const faces = slab(v, lo, hi).map((f) => ({ ...f, pts: f.pts.map((q) => turn(place(q))) })), middle = mean(faces.flatMap((f) => f.pts));
    let body = "", walls = "";
    for (const { pts, cut: inner } of faces) {
      const n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
      if (dot(n, sub(pts[0], middle)) * dot(n, eye) <= 0.001) continue;
      const d = poly(pts.map((p) => screen(p, view)));
      if (inner) walls += d; else body += d;
    }
    let colors = "", dots = "";
    for (const s of state) {
      const height = sum(s, v) / 3;
      if (height < lo || height > hi) continue;
      const pts = s.p.map((q) => turn(place(q))), n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
      if (dot(n, pts[0]) * dot(n, eye) <= 0.001) continue;
      colors += sticker(pts.map((p) => screen(p, view)), mask(s) ? COLORS[PAINT[s.face]] : GREY);
      if (mark && matches(state, s)) { const [x, y] = screen(mean(pts), view); dots += `<circle cx="${x.toFixed(2)}" cy="${(-y).toFixed(2)}" r=".15" fill="#fff" stroke="${PLASTIC}" stroke-width=".09"/>`; }
    }
    out += `<g stroke-linejoin="round">${walls && `<path d="${walls}" fill="${WALL}" stroke="${PLASTIC}" stroke-width=".05"/>`}<path d="${body}" fill="${PLASTIC}" stroke="${PLASTIC}" stroke-width=".1"/>${colors}${dots}</g>`;
  }
  return hint ? out + `<g stroke-linejoin="round">${arrow(hintPath(move, turned, view), cut === 1 ? 0.17 : 0.14)}</g>` : out;
}
const PAINT = { F: "F", L: "L", R: "B", D: "U" }; // màu lấy từ bảng của rubik.js: trước xanh lá, trái đỏ, phải xanh dương, đáy vàng

/** Mặt (đỉnh đối diện) mà ô màu đang nằm. */
const awayFrom = (s) => [0, 1, 2, 3].find((v) => sum(s, v) === 0);
/** Ô cạnh tầng trên đã cùng màu với viên trụ trên cùng của mặt đó. */
const matches = (state, s) => s.kind === "edge" && sum(s, 0) === 4 && state.some((c) => c.kind === "axis" && sum(c, 0) === 5 && awayFrom(c) === awayFrom(s) && c.face === s.face);

/** Đường đi của mũi tên, tính trên màn hình. */
function hintPath(move, turned, view) {
  const { v, from, turns } = move, rest = [0, 1, 2, 3].filter((i) => i !== v);
  if (from === 1) {
    /* hai lớp: chạy ngang mặt đang nhìn rõ nhất, từ mép này sang mép kia */
    const c = 1.62, at = (i, j, t) => { const q = [0, 0, 0, 0]; q[v] = c; q[i] = (3 - c) * (1 - t); q[j] = (3 - c) * t; return place(q); };
    const best = rest.map((i) => { const j = CYCLE[v][i]; return { i, j, z: screen(turned(mean([at(i, j, 0), at(i, j, 1), VERTS[v]])), view)[2] }; }).sort((a, b) => b.z - a.z)[0];
    const [i, j] = turns > 0 ? [best.i, best.j] : [best.j, best.i];
    return [0.04, 0.76].map((t) => screen(turned(at(i, j, t).map((x) => x * 1.03)), view));
  }
  /* đỉnh nhọn hoặc cả khối: cung tròn quanh trục, ở phía gần người xem */
  const eye = eyeOf(view), axis = AXES[v], base = from ? 1.28 : 0.35, r = from ? 0.95 : 2.2, span = from ? 1.15 : 0.75;
  const near = unit(sub(eye, axis.map((x) => x * dot(eye, axis)))), side = cross(axis, near);
  const pts = Array.from({ length: 17 }, (_, i) => (span * (1 - i / 8)) * turns).map((t) => axis.map((x, k) => x * (from ? H * 0.75 - (3 - 2.35) * H / 3 : base) + r * (near[k] * Math.cos(t) + side[k] * Math.sin(t))));
  return pts.map((p) => screen(p, view));
}

/* ---------- Gắn vào trang ---------- */
function mount(el) {
  const { cube, mask: name, base, fix, view: v, label = "Khối Pyraminx", twist, match } = el.dataset;
  const mask = maskOf(name), goal = apply(solved(), parse(base)), mark = match !== undefined;
  if (cube === "top") {
    const state = apply(goal, invert(parse(fix)));
    el.innerHTML = svg("-1.7 -1.93 3.4 3", label, draw3d(state, mask, TOP, CAP, 0, false, mark));
    return;
  }
  const moves = parse(el.querySelector("code")?.textContent), view = views[v || "u"], states = [apply(goal, invert(moves))];
  for (const m of moves) states.push(apply(states.at(-1), [m]));
  player(el, moves, {
    label,
    time: () => 430,
    rest: (at) => { const hint = twist !== undefined && at === 0; return draw3d(states[at], mask, view, hint ? moves[0] : null, hint ? 0.16 : 0, hint, mark); },
    frame: (from, t) => draw3d(states[from], mask, view, moves[from], t),
  });
}

export function mountCubes(root = document) {
  for (const el of root.querySelectorAll("[data-cube]")) mount(el);
}
