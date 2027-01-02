/* ==========================================================================
   square1.js — vẽ khối Square-1 bằng SVG, cùng kiểu với các khối trong rubik.js.
   blog.js tải file này thay cho rubik.js khi bài viết có [data-size="sq1"].
   --------------------------------------------------------------------------
   Khối luôn được cầm: vàng ở trên, trắng ở dưới, xanh lá phía trước, nửa nhỏ của tầng giữa ở bên trái.
   Ký hiệu: (x,y) = tầng trên xoay x nấc, tầng dưới xoay y nấc, mỗi nấc 30 độ, số dương = xuôi kim đồng hồ
            khi nhìn thẳng vào mặt đó;  / = lật nửa phải 180 độ.
   <div data-size="sq1"> bọc ngoài, bên trong:
   <div data-cube="3d" data-mask="all"><code>(1,0) / (3,0) /</code></div>
       khối 3D có nút xem xoay; trạng thái đầu = trạng thái mà công thức sẽ giải xong.
   <span data-cube="2d" data-mask="co" data-fix="(1,0) / (-1,0)"></span>
       sơ đồ hai tầng, như mở nắp hộp: tầng trên nhìn từ trên xuống (mặt trước ở phía dưới hình),
       tầng dưới nhìn từ dưới lên (mặt trước ở phía trên hình). Hai vạch ngoài mép = đường cắt.
   Tùy chọn: data-base   trạng thái đích khác khối đã giải (ghi bằng các bước xoay từ khối đã giải)
             data-mask   hinh = mảnh diều tím, tam giác xám;  co = mặt của mảnh diều;  eo = mặt trên và mặt đáy;
                         cp = thêm màu bên của mảnh diều;  ep = mọi mảnh trừ tầng giữa;  all
             data-only   "t" / "b": sơ đồ chỉ vẽ tầng trên / tầng dưới
             data-map    hình 3d kèm sơ đồ hai tầng chạy theo từng bước; "t" / "b" = chỉ một tầng
             data-arrows "c" / "e": mũi tên tới chỗ đúng của mảnh diều / tam giác (trong sơ đồ)
             data-view="d"  lật ngược khối để thấy đáy;  data-twist  hé sẵn bước đầu kèm mũi tên;  data-cut  kẻ vạch trên đường cắt
             data-label  mô tả hình cho trình đọc màn hình
   ========================================================================== */
import { BORDER, COLORS, GREY, LINE, PLASTIC, player, poly, project, pt, rotate, svg, views } from "./rubik.js";

/* ---------- Mô hình ----------
   Mỗi tầng chia 12 nấc, nấc k phủ góc từ -15 + 30k độ, đo từ chính giữa mặt trước vòng sang phải.
   Đường cắt đi qua -15 và 165 độ, nên nửa phải luôn là các nấc 0 đến 5. Mảnh diều chiếm 2 nấc, tam giác 1 nấc. */
const KITE = "#a78bfa", CORE = "#3f3f46", WALL = "#2b2b30";
const RING = [["F"], ["F", "R"], ["R"], ["R", "B"], ["B"], ["B", "L"], ["L"], ["L", "F"]];
const mod = (n) => ((n % 12) + 12) % 12;

export function solved() {
  const pieces = [];
  for (const layer of [1, -1]) {
    let slot = 0;
    for (const sides of RING) {
      pieces.push({ id: (layer > 0 ? "U" : "D") + sides.join(""), cap: layer > 0 ? "U" : "D", wide: sides.length, layer, slot, home: slot, sides });
      slot += sides.length;
    }
  }
  return { pieces, flipped: false };
}
export const parse = (alg) =>
  [...(alg || "").matchAll(/\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)|\//g)].map(([text, x, y]) => (x === undefined ? { text, slice: true } : { text: `(${+x},${+y})`, x: +x, y: +y }));
export const invert = (moves) => moves.map((m) => (m.slice ? m : { ...m, x: -m.x, y: -m.y })).reverse();

/** Đường cắt không đi xuyên qua mảnh diều nào thì mới lật được nửa phải. */
export const canSlice = (state) => state.pieces.every((p) => p.wide === 1 || (p.slot !== 5 && p.slot !== 11));
export const apply = (state, moves) =>
  moves.reduce(({ pieces, flipped }, m) => {
    if (!m.slice) return { flipped, pieces: pieces.map((p) => ({ ...p, slot: mod(p.slot + (p.layer > 0 ? -m.x : m.y)) })) };
    if (!canSlice({ pieces })) throw new Error("Đường cắt đang bị một mảnh diều chặn");
    return { flipped: !flipped, pieces: pieces.map((p) => (p.slot > 5 ? p : { ...p, layer: -p.layer, slot: 6 - p.wide - p.slot, sides: [...p.sides].reverse() })) };
  }, state);

/* ---------- Phần được tô màu: mỗi hàm trả về màu của mặt ("cap") hoặc của cạnh bên thứ i ---------- */
const kite = (p) => p.wide === 2;
const own = (p, part) => COLORS[part === "cap" ? p.cap : p.sides[part]];
const masks = {
  hinh: (p) => (p.core ? CORE : kite(p) ? KITE : GREY),
  co: (p, part) => (!p.core && kite(p) && part === "cap" ? own(p, part) : GREY),
  eo: (p, part) => (!p.core && part === "cap" ? own(p, part) : GREY),
  cp: (p, part) => (!p.core && (kite(p) || part === "cap") ? own(p, part) : GREY),
  ep: (p, part) => (p.core ? GREY : own(p, part)),
  all: own,
};
const showSides = { cp: 1, ep: 1, all: 1 }; // các mask cần thấy màu cạnh bên trong sơ đồ

/* ---------- Hình học ---------- */
const RAD = Math.PI / 180, NEAR = 1.5 / Math.cos(15 * RAD), FAR = 1.5 * Math.SQRT2;
const polar = (deg, r, y = 0) => [r * Math.sin(deg * RAD), y, r * Math.cos(deg * RAD)];
const center = (p) => -15 + 30 * p.slot + 15 * p.wide;
/** Các đỉnh [góc, bán kính] nằm ngoài rìa, theo góc tăng dần. */
const rim = (p) => (kite(p) ? [[-30, NEAR], [0, FAR], [30, NEAR]] : [[-15, NEAR], [15, NEAR]]).map(([d, r]) => [center(p) + d, r]);
/** Hai nửa của tầng giữa; nửa phải bị lật khi số lần cắt là lẻ. */
const cores = (flipped) => [
  { core: true, layer: 0, mid: 255, rim: [[165, NEAR], [225, FAR], [315, FAR], [345, NEAR]], sides: ["B", "L", "F"] },
  flipped
    ? { core: true, layer: 0, slot: 0, mid: 75, rim: [[-15, NEAR], [15, FAR], [105, FAR], [165, NEAR]], sides: ["B", "R", "F"] }
    : { core: true, layer: 0, slot: 0, mid: 75, rim: [[-15, NEAR], [45, FAR], [135, FAR], [165, NEAR]], sides: ["F", "R", "B"] },
];

/** Thu nhỏ một đa giác lồi (tọa độ màn hình) để chừa khe đen; trả về nét vẽ đã bo góc. */
function sticker(pts, fill) {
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

/* ---------- Mũi tên: nét đen viền trắng chạy qua các điểm trên màn hình ---------- */
function arrow(pts, width = 0.17) {
  const [x2, y2] = pts.at(-1), [x1, y1] = pts.at(-2), len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len, k = width / 0.17;
  const line = `M${pts.map(pt).join("L")}`, tip = poly([[x2 - uy * 0.36 * k, y2 + ux * 0.36 * k], [x2 + ux * 0.6 * k, y2 + uy * 0.6 * k], [x2 + uy * 0.36 * k, y2 - ux * 0.36 * k]]);
  return `<path d="${line}" fill="none" stroke="#fff" stroke-width="${0.36 * k}"/><path d="${tip}" fill="#fff" stroke="#fff" stroke-width="${0.2 * k}"/><path d="${line}" fill="none" stroke="${PLASTIC}" stroke-width="${width}"/><path d="${tip}" fill="${PLASTIC}"/>`;
}
const range = (from, to, n = 12) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);

/* Lật nửa phải quanh trục ngang vuông góc với mặt cắt: phía trước đi lên trên */
const AXIS = polar(75, 1), FRONT = polar(-15, 1);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function flip(v, angle) {
  const a = dot(v, AXIS), f = dot(v, FRONT), c = Math.cos(angle), s = Math.sin(angle);
  const f2 = f * c - v[1] * s;
  return [a * AXIS[0] + f2 * FRONT[0], f * s + v[1] * c, a * AXIS[2] + f2 * FRONT[2]];
}

/* ---------- Khối 3D ---------- */
export function draw3d(state, paint, view = views.u, move = null, progress = 0, hint = false) {
  const eye = rotate(rotate([0, 0, 1], 0, -view[1]), 1, -view[0]);
  const all = [...state.pieces.map((p) => ({ ...p, mid: center(p), rim: rim(p) })), ...cores(state.flipped)];
  const spin = { 1: move && !move.slice ? -30 * move.x * progress : 0, 0: 0, "-1": move && !move.slice ? 30 * move.y * progress : 0 };
  const slicing = move?.slice && progress > 0, angle = slicing ? Math.PI * progress : 0;
  let out = "";

  /** Vẽ một nhóm mảnh từ xa đến gần; lift = phép lật của nửa phải. */
  const draw = (pieces, lift) => {
    const look = lift ? flip(eye, -angle) : eye, azimuth = Math.atan2(look[0], look[2]) / RAD, place = (v) => project(lift ? flip(v, angle) : v, view);
    const away = (p) => Math.abs(((((p.mid + spin[p.layer] - azimuth) % 360) + 540) % 360) - 180);
    for (const p of pieces.sort((a, b) => (a.layer - b.layer) * Math.sign(look[1]) || away(b) - away(a))) {
      const low = p.layer - 0.5, high = p.layer + 0.5, edge = p.rim.map(([d, r]) => [d + spin[p.layer], r]);
      const loop = p.core ? edge : [[0, 0], ...edge], first = p.core ? 0 : 1;
      let body = "", walls = "", colors = "";
      for (const [y, side] of [[high, 1], [low, -1]]) {
        if (look[1] * side <= 0.001) continue;
        const face = loop.map(([d, r]) => place(polar(d, r, y)));
        body += poly(face);
        if (side === p.layer) colors += sticker(face, paint(p, "cap"));
      }
      loop.forEach((from, i) => {
        const to = loop[(i + 1) % loop.length], a = polar(...from), b = polar(...to);
        /* pháp tuyến hướng ra ngoài của mặt đứng đi từ a đến b */
        if (-(b[2] - a[2]) * look[0] + (b[0] - a[0]) * look[2] <= 0.001) return;
        const face = [polar(...from, low), polar(...to, low), polar(...to, high), polar(...from, high)].map(place), part = i - first;
        if (part >= 0 && i < loop.length - 1) { body += poly(face); colors += sticker(face, paint(p, part)); } else walls += poly(face);
      });
      out += `<g stroke-linejoin="round">${walls && `<path d="${walls}" fill="${WALL}" stroke="${PLASTIC}" stroke-width=".04"/>`}<path d="${body}" fill="${PLASTIC}" stroke="${PLASTIC}" stroke-width=".05"/>${colors}</g>`;
    }
  };

  if (slicing) {
    const right = all.filter((p) => (p.core ? p.slot === 0 : p.slot < 6)), left = all.filter((p) => !right.includes(p));
    if (dot(eye, AXIS) > 0) { draw(left); draw(right, true); } else { draw(right, true); draw(left); }
  } else draw(all);

  if (hint) {
    const arcs = [];
    if (move.slice) arcs.push(range(-25, 105).map((d) => AXIS.map((n, i) => n * 1 + FRONT[i] * 2.25 * Math.cos(d * RAD) + (i === 1 ? 2.25 * Math.sin(d * RAD) : 0))));
    else for (const [turns, y] of [[-move.x, 1], [move.y, -1]]) if (turns) arcs.push((turns > 0 ? range(-35, 80) : range(100, -15)).map((d) => polar(d, 2.3, y)));
    out += `<g stroke-linejoin="round">${arcs.map((arc) => arrow(arc.map((v) => project(v, view)))).join("")}</g>`;
  }
  return out;
}

/** Vạch đứt chạy theo đường cắt, qua mặt trên và mặt trước của khối vuông. */
function cutLine(view) {
  const d = `M${[polar(165, NEAR, 1.5), polar(-15, NEAR, 1.5), polar(-15, NEAR, -1.5)].map((v) => pt(project(v, view))).join("L")}`;
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#fff" stroke-width=".26"/><path d="${d}" stroke="${PLASTIC}" stroke-width=".13" stroke-dasharray=".22 .24"/></g>`;
}

/* ---------- Sơ đồ hai tầng ---------- */
const MAP = 5.8; // bề rộng của một tầng trong sơ đồ
export function drawMap(state, maskName, { only, arrows } = {}) {
  const paint = masks[maskName || "all"], strip = showSides[maskName || "all"];
  let out = "";
  (only ? [only === "t" ? 1 : -1] : [1, -1]).forEach((layer, col) => {
    /* y của màn hình hướng lên trong pt(), nên mặt trước của tầng trên nằm ở phía dưới hình */
    const flat = (d, r) => { const [x, , z] = polar(d, r); return [x + col * MAP, -z * layer]; };
    let body = "", colors = "";
    for (const p of state.pieces) {
      if (p.layer !== layer) continue;
      const edge = rim(p), face = [[0, 0], ...edge].map((v) => flat(...v));
      body += poly(face);
      colors += sticker(face, paint(p, "cap"));
      if (strip) edge.slice(1).forEach((_, i) => {
        const [a, b] = [flat(...edge[i]), flat(...edge[i + 1])], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
        const sign = layer, at = (d, off) => [a[0] + ux * d + uy * off * sign, a[1] + uy * d - ux * off * sign];
        colors += `<path d="${poly([at(0.08, 0.1), at(len - 0.08, 0.1), at(len - 0.08, 0.34), at(0.08, 0.34)])}" fill="${paint(p, i)}" stroke="${PLASTIC}" stroke-width=".05"/>`;
      });
    }
    out += `<path d="${body}" fill="${PLASTIC}" stroke="${PLASTIC}" stroke-width=".12"/>${colors}`;
    out += `<path d="M${[-15, 165].map((d) => `${pt(flat(d, 1.95))}L${pt(flat(d, 2.75))}`).join("M")}" stroke="currentColor" stroke-width=".12" stroke-linecap="round"/>`;
    const say = (text, x, y, extra) => `<text x="${x + col * MAP}" y="${y}" text-anchor="middle" fill="currentColor" ${extra}>${text}</text>`;
    out += say(layer > 0 ? "Tầng trên" : "Tầng dưới", 0, -3.2, 'font-size=".72" font-weight="600"') + say("trước", 0.55, layer > 0 ? 2.75 : -2.35, 'font-size=".6" opacity=".75"');
    if (arrows) {
      const r = arrows === "c" ? 1.35 : 1.05, mine = state.pieces.filter((p) => p.layer === layer);
      /* cả tầng có thể đang xoay lệch so với chỗ gốc: lấy góc xoay khiến nhiều mảnh diều đúng chỗ nhất */
      const wrong = (shift) => mine.filter((p) => kite(p) && mod(p.home + shift) !== p.slot).length;
      const shift = [0, 3, 6, 9].reduce((a, b) => (wrong(b) < wrong(a) ? b : a));
      const off = mine.map((p) => ({ ...p, home: mod(p.home + shift) })).filter((p) => p.slot !== p.home && kite(p) === (arrows === "c"));
      for (const p of off) {
        const a = flat(center(p), r), b = flat(-15 + 30 * p.home + 15 * p.wide, r), len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
        /* hai mảnh đổi chỗ cho nhau: hai mũi tên lệch sang hai bên */
        const pair = off.some((q) => q.slot === p.home && q.home === p.slot) ? 0.2 : 0, at = (d) => [a[0] + ux * d - uy * pair, a[1] + uy * d + ux * pair];
        out += `<g stroke-linejoin="round">${arrow([at(0.1), at(len - 0.3)], 0.1)}</g>`;
      }
    }
  });
  return out;
}
const mapBox = (only) => `-2.9 -4 ${only ? MAP : MAP * 2} 7`;

/* ---------- Gắn vào trang ---------- */
function mount(el) {
  const { cube, mask, base, fix, view, label = "Khối Square-1", twist, arrows, map, only, cut } = el.dataset, goal = apply(solved(), parse(base));
  if (cube === "2d") {
    el.innerHTML = svg(mapBox(only), label, drawMap(apply(goal, invert(parse(fix))), mask, { only, arrows }));
    if (only) el.classList.add("is-half");
    return;
  }
  const moves = parse(el.querySelector("code")?.textContent), paint = masks[mask || "all"], angle = views[view || "u"];
  const states = [apply(goal, invert(moves))];
  for (const m of moves) states.push(apply(states.at(-1), [m]));
  let plan;
  if (map !== undefined) {
    plan = document.createElement("div");
    plan.className = map ? "cube-map is-half" : "cube-map";
    el.prepend(plan);
  }
  player(el, moves, {
    label,
    time: (m) => (m.slice ? 620 : 320 + 90 * Math.max(Math.abs(m.x), Math.abs(m.y))),
    rest: (at) => {
      const hint = twist !== undefined && at === 0, most = hint && !moves[0].slice ? Math.max(Math.abs(moves[0].x), Math.abs(moves[0].y)) : 1;
      return draw3d(states[at], paint, angle, hint ? moves[0] : null, hint ? (moves[0].slice ? 0.13 : 0.45 / most) : 0, hint) + (cut !== undefined ? cutLine(angle) : "");
    },
    frame: (from, t) => draw3d(states[from], paint, angle, moves[from], t),
    onRest: (at) => { if (plan) plan.innerHTML = svg(mapBox(map), `${label}, sơ đồ hai tầng`, drawMap(states[at], mask, { only: map, arrows: at ? "" : arrows })); },
  });
}

export function mountCubes(root = document) {
  for (const el of root.querySelectorAll("[data-cube]")) mount(el);
}
