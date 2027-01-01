/* ==========================================================================
   rubik.js — vẽ khối Rubik bằng SVG ngay trên trình duyệt (không cần file ảnh).
   blog.js chỉ tải file này khi bài viết có phần tử [data-cube].
   --------------------------------------------------------------------------
   Khối luôn được cầm: vàng ở trên, trắng ở dưới, xanh lá phía trước.
   <div data-cube="3d" data-mask="eo"><code>F R U R' U' F'</code></div>
       khối 3D có nút xem xoay; trạng thái đầu = trạng thái mà công thức sẽ giải xong.
   <span data-cube="top" data-mask="co" data-fix="R U R' U R U2 R'"></span>
       hình nhìn từ trên xuống; data-fix = các bước còn lại để giải xong.
   Khối 2x2: đặt data-size="2" ở chính phần tử đó hoặc ở phần tử bọc ngoài (mặc định là 3x3).
   Tùy chọn: data-base   trạng thái đích khác khối đã giải (ghi bằng các bước xoay)
             data-mask   phần được tô màu, xem `masks`; "one:x,y,z" = chỉ một viên, thêm viên bằng dấu ";"
             data-arrows "c" / "e": mũi tên tới chỗ đúng của góc / cạnh (hình top)
             data-view="d"  lật ngược khối để thấy đáy;  "l" thấy mặt trước và mặt trái;  data-twist  hé sẵn bước đầu kèm mũi tên
             data-label  mô tả hình cho trình đọc màn hình
   ========================================================================== */

/* ---------- Mô hình: 54 ô màu, mỗi ô có vị trí viên p và hướng mặt n ---------- */
const COLORS = { U: "#facc15", D: "#ffffff", F: "#16a34a", B: "#2563eb", R: "#f97316", L: "#dc2626" };
const GREY = "#6b7280", PLASTIC = "#18181b";
const NORMALS = { U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1], R: [1, 0, 0], L: [-1, 0, 0] };
/* [trục, lớp, chiều]: chiều -1 = quay âm quanh trục, tức xuôi kim đồng hồ khi nhìn thẳng vào mặt R, U, F */
const MOVES = { R: [0, 1, -1], L: [0, -1, 1], U: [1, 1, -1], D: [1, -1, 1], F: [2, 1, -1], B: [2, -1, 1], M: [0, 0, 1],
  /* xoay cả khối (lớp null): x theo chiều R, y theo U, z theo F */
  x: [0, null, -1], y: [1, null, -1], z: [2, null, -1] };

export const parse = (alg) =>
  (alg || "").replace(/’/g, "'").split(/\s+/).filter(Boolean).map((text) => {
    const [axis, layer, dir] = MOVES[text[0]];
    return { text, axis, layer, turns: text[1] === "2" ? dir * 2 : text[1] === "'" ? -dir : dir };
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
  const out = [];
  for (const [face, n] of Object.entries(NORMALS))
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const axis = n.findIndex(Boolean), p = [...n];
        p[(axis + 1) % 3] = i;
        p[(axis + 2) % 3] = j;
        out.push({ face, home: p, p, n });
      }
  return size === 2 ? out.filter((s) => kind(s) === 3) : out;
}
export const apply = (state, moves) =>
  moves.reduce((st, m) => st.map((s) => {
    if (m.layer !== null && s.p[m.axis] !== m.layer) return s;
    const turn = (v) => snap(rotate(v, m.axis, (m.turns * Math.PI) / 2));
    return { ...s, p: turn(s.p), n: turn(s.n) };
  }), state);

/* ---------- Phần được tô màu theo từng bước giải (xét theo vị trí gốc của viên) ---------- */
const kind = (s) => s.home.filter(Boolean).length; // 1 tâm, 2 cạnh, 3 góc
const low = (s) => s.home[1] < 1;
const masks = {
  all: () => true,
  cross: (s) => kind(s) === 1 || (kind(s) === 2 && s.home[1] === -1),
  l1: (s) => kind(s) === 1 || s.home[1] === -1,
  l2: (s) => kind(s) === 1 || low(s),
  eo: (s) => low(s) || (s.face === "U" && kind(s) < 3),
  co: (s) => low(s) || s.face === "U",
  cp: (s) => low(s) || s.face === "U" || kind(s) === 3,
};
const maskOf = (name = "all") =>
  name.startsWith("one:") ? (s) => kind(s) === 1 || name.slice(4).split(";").includes(String(s.home)) : masks[name];

/* ---------- Vẽ khối 3D ---------- */
/* Cả hai cỡ đều vẽ trong khung rộng 3 đơn vị: cell = bề rộng một viên, step = khoảng cách từ tâm khối tới tâm viên */
const gridOf = (state) =>
  state.length === 24 ? { layers: [-1, 1], cell: 1.5, step: 0.75, gap: 0.19 } : { layers: [-1, 0, 1], cell: 1, step: 1, gap: 0.14 };
/* [xoay ngang, ngả, lật]: d = lật ngược khối để thấy đáy trắng, mặt trước vẫn hướng về người xem */
const views = { u: [-0.62, 0.5, 0], d: [0.62, -0.5, Math.PI], l: [0.62, 0.5, 0] };
const project = (v, [yaw, pitch, roll]) => rotate(rotate(rotate(v, 1, yaw), 0, pitch), 2, roll);
const pt = (v) => `${Math.round(v[0] * 100) / 100} ${Math.round(-v[1] * 100) / 100}`;
const poly = (pts) => `M${pts.map(pt).join("L")}Z`;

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

/** Mũi tên chạy theo chiều xoay, vòng qua hai mặt đang nhìn thấy của lớp. */
function arrow3d(move, place, view, step) {
  const { axis, layer, turns } = move, a = (axis + 1) % 3, b = (axis + 2) % 3, R = 1.54;
  const at = (i, j) => { const v = [0, 0, 0]; v[axis] = (layer ?? 0) * step; v[a] = i; v[b] = j; return v; };
  const sa = a === 1 && view[1] < 0 ? -1 : 1, sb = b === 1 && view[1] < 0 ? -1 : 1;
  let path = [at(sa * R, -sb * 0.8), at(sa * R, sb * R), at(-sa * 0.8, sb * R)];
  if ((turns > 0) !== (sa * sb > 0)) path = path.reverse();
  const end = path[2], along = path[1].map((x, i) => Math.sign(Math.round((end[i] - x) * 10)));
  const side = [0, 0, 0];
  side[axis] = 0.46;
  const back = end.map((x, i) => x - along[i] * 0.55);
  const head = [back.map((x, i) => x + side[i]), end.map((x, i) => x + along[i] * 0.2), back.map((x, i) => x - side[i])];
  const line = `M${[path[0], path[1], back].map((v) => pt(place(v))).join("L")}`, tip = poly(head.map(place));
  return `<g stroke-linejoin="round"><path d="${line}" fill="none" stroke="#fff" stroke-width=".36"/><path d="${tip}" fill="#fff" stroke="#fff" stroke-width=".2"/><path d="${line}" fill="none" stroke="#18181b" stroke-width=".17"/><path d="${tip}" fill="#18181b"/></g>`;
}

export function draw3d(state, mask, view = views.u, move = null, progress = 0, arrow = false) {
  const axis = move?.axis ?? 1, eye = rotate(rotate([0, 0, 1], 0, -view[1]), 1, -view[0]);
  const angle = move ? (move.turns * Math.PI * progress) / 2 : 0;
  const { layers, cell, step, gap } = gridOf(state), order = eye[axis] > 0 ? layers : [...layers].reverse();
  let out = "";
  for (const layer of order) {
    const moving = move && (move.layer === null || move.layer === layer);
    const turn = (v) => (moving ? rotate(v, axis, angle) : v);
    const place = (v) => project(turn(v), view);
    const visible = (n) => place(n)[2] > 0.001;
    let body = "";
    for (const n of Object.values(NORMALS)) {
      if (!visible(n)) continue;
      const na = n.findIndex(Boolean), c = [0, 0, 0];
      c[axis] = layer * step;
      c[na] += n[na] * (na === axis ? cell / 2 : 1.5);
      const half = [1.5, 1.5, 1.5];
      half[axis] = cell / 2;
      body += poly(quad(c, na, half[(na + 1) % 3], half[(na + 2) % 3]).map(place));
    }
    const fills = {};
    for (const s of state) {
      if (s.p[axis] !== layer || !visible(s.n)) continue;
      const fill = mask(s) ? COLORS[s.face] : GREY;
      fills[fill] = (fills[fill] || "") + poly(quad(s.p.map((x, i) => x * step + (s.n[i] * cell) / 2), s.n.findIndex(Boolean), cell / 2 - gap, cell / 2 - gap).map(place));
    }
    out += `<path d="${body}" fill="${PLASTIC}" stroke="${PLASTIC}" stroke-width=".06"/>`;
    for (const [fill, d] of Object.entries(fills)) out += `<path d="${d}" fill="${fill}" stroke="${fill}" stroke-width=".12"/>`;
    if (moving && arrow && layer === (move.layer ?? order[1])) out += arrow3d(move, place, view, step);
  }
  return out;
}

/* ---------- Vẽ mặt trên nhìn từ trên xuống, kèm viền 4 mặt bên ---------- */
export function drawTop(state, mask, arrows) {
  const { cell, step } = gridOf(state), wide = cell - 0.16, side = cell / 2 + 0.26;
  let out = `<rect x="-1.56" y="-1.56" width="3.12" height="3.12" rx=".16" fill="${PLASTIC}"/>`;
  for (const s of state) {
    if (s.p[1] !== 1) continue;
    const [nx, ny, nz] = s.n, fill = mask(s) ? COLORS[s.face] : GREY;
    const w = nx ? 0.24 : wide, h = nz ? 0.24 : wide;
    const x = s.p[0] * step + nx * side, y = s.p[2] * step + nz * side;
    if (ny < 0) continue;
    const edge = ny ? "" : ` stroke="${PLASTIC}" stroke-width=".05"`;
    out += `<rect x="${+(x - w / 2).toFixed(2)}" y="${+(y - h / 2).toFixed(2)}" width="${w}" height="${h}" rx=".1" fill="${fill}"${edge}/>`;
  }
  if (arrows) {
    const size = arrows === "c" ? 3 : 2;
    const links = state.filter((s) => s.face === "U" && kind(s) === size && String(s.p) !== String(s.home)).map((s) => [s.p, s.home]);
    for (const [from, to] of links) {
      const [x1, y1, x2, y2] = [from[0], from[2], to[0], to[2]].map((v) => v * step), len = Math.hypot(x2 - x1, y2 - y1);
      const ux = (x2 - x1) / len, uy = (y2 - y1) / len, f = (n) => +n.toFixed(2);
      const at = (d, off) => `${f(x1 + ux * d - uy * off)} ${f(y1 + uy * d + ux * off)}`;
      out += `<path d="M${at(0.2, 0)}L${at(len - 0.35, 0)}" stroke="#18181b" stroke-width=".13"/><path d="M${at(len - 0.42, 0.2)}L${at(len - 0.02, 0)}L${at(len - 0.42, -0.2)}Z" fill="#18181b"/>`;
    }
  }
  return out;
}

/* ---------- Gắn vào trang ---------- */
const icon = (d) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;
const ICONS = { play: icon("M7 4v16l13-8z"), pause: icon("M6 4h4v16H6zm8 0h4v16h-4z"), step: icon("M5 4v16l10-8zm11 0h3v16h-3z"), reset: icon("M12 5V1L6 6l6 5V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z") };
const attr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
const svg = (box, label, body) => `<svg viewBox="${box}" role="img" aria-label="${attr(label)}">${body}</svg>`;
const sizeOf = (el) => +(el.closest("[data-size]")?.dataset.size ?? 3);
const still = matchMedia?.("(prefers-reduced-motion: reduce)");

function mountPlayer(el) {
  const { mask: name, base, view: v, label = "Khối Rubik", twist } = el.dataset;
  const code = el.querySelector("code"), moves = parse(code?.textContent);
  const mask = maskOf(name), view = views[v || "u"];
  const states = [apply(apply(solved(sizeOf(el)), parse(base)), invert(moves))];
  for (const m of moves) states.push(apply(states.at(-1), [m]));

  const box = document.createElement("div");
  box.className = "cube-3d";
  box.innerHTML = svg("-2.75 -2.75 5.5 5.5", label, "");
  el.prepend(box);
  const canvas = box.firstChild;
  let at = 0, raf = 0, timer = 0, playing = false;
  const rest = () => {
    const hint = twist !== undefined && at === 0;
    canvas.innerHTML = draw3d(states[at], mask, view, hint ? moves[0] : null, hint ? 0.22 / Math.abs(moves[0].turns) : 0, hint);
  };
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
    const from = at, move = moves[from], time = still?.matches ? 0 : 380 + 170 * (Math.abs(move.turns) - 1);
    at++;
    sync();
    if (!time) { rest(); return done(); }
    let start;
    const frame = (now) => {
      start ??= now;
      const t = Math.min(1, (now - start) / time);
      if (t === 1) { rest(); return done(); }
      canvas.innerHTML = draw3d(states[from], mask, view, move, t * t * (3 - 2 * t));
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
  const state = apply(apply(solved(sizeOf(el)), parse(base)), invert(parse(fix)));
  el.innerHTML = svg("-1.9 -1.9 3.8 3.8", label, drawTop(state, maskOf(mask), arrows));
}

export function mountCubes(root = document) {
  for (const el of root.querySelectorAll("[data-cube]")) (el.dataset.cube === "top" ? mountTop : mountPlayer)(el);
}
