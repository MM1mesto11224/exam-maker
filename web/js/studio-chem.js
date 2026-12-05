/* الرسم الكيميائي: صيغ بنائية (ذرات وروابط وحلقات وأسهم) على لوحة تفاعلية */
"use strict";
(function () {
  const S = EM.studio, NS = S.NS, VW = 640, BL = 38, VH = (Math.min(window.innerWidth, window.innerHeight) < 700 ? 720 : 400);   /* على الجوال مساحة رسم أطول */
  let root, svg, layer;
  let M = { atoms: [], bonds: [], items: [] }, nid = 1, hist = [], redo = [];
  const st = { tool: "b1", el: "O", ring: "6k", arrow: "r" };
  const $q = s => root.querySelector(s);

  const atom = id => M.atoms.find(a => a.id === id);
  const snapshot = () => JSON.stringify({ M, nid });
  function push() { hist.push(snapshot()); if (hist.length > 80) hist.shift(); redo = []; }
  function restore(s) { const o = JSON.parse(s); M = o.M; nid = o.nid; render(); }
  const undo = () => { if (hist.length) { redo.push(snapshot()); restore(hist.pop()); } };
  const redoF = () => { if (redo.length) { hist.push(snapshot()); restore(redo.pop()); } };

  function pt(e) { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) * VW / r.width, (e.clientY - r.top) * VH / r.height]; }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const atomAt = (p, r) => M.atoms.find(a => dist([a.x, a.y], p) <= (r || 13));
  function segDist(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
    let t = ((p[0] - a.x) * dx + (p[1] - a.y) * dy) / l2; t = Math.max(0, Math.min(1, t));
    return Math.hypot(p[0] - (a.x + t * dx), p[1] - (a.y + t * dy));
  }
  const bondAt = p => M.bonds.find(b => segDist(p, atom(b.a), atom(b.b)) <= 6);
  const bondOf = (a, b) => M.bonds.find(x => (x.a === a && x.b === b) || (x.a === b && x.b === a));

  function addAtom(x, y, l) {
    const ex = atomAt([x, y], 9); if (ex) { if (l !== undefined && l !== "") ex.l = l; return ex; }
    const a = { id: nid++, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, l: l || "" }; M.atoms.push(a); return a;
  }
  function addBond(a, b, o, s) {
    if (a === b) return null;
    let bd = bondOf(a, b);
    if (bd) { bd.o = o; bd.s = s || "n"; return bd; }
    bd = { a, b, o: o || 1, s: s || "n" }; M.bonds.push(bd); return bd;
  }

  /* اتجاه جديد لبراعم السلسلة (تعرّج 120°) */
  function sproutAngle(a) {
    const nb = M.bonds.filter(b => b.a === a.id || b.b === a.id).map(b => { const o = atom(b.a === a.id ? b.b : b.a); return Math.atan2(o.y - a.y, o.x - a.x); });
    if (!nb.length) return -Math.PI / 6;
    if (nb.length === 1) { const base = nb[0] + Math.PI; const cands = [base + Math.PI / 3, base - Math.PI / 3]; return cands.sort((p, q) => Math.abs(Math.sin(p)) - Math.abs(Math.sin(q)))[0]; }
    const sorted = nb.map(x => (x + 2 * Math.PI) % (2 * Math.PI)).sort((p, q) => p - q);
    let best = 0, bg = -1;
    sorted.forEach((x, i) => { const nx = i + 1 < sorted.length ? sorted[i + 1] : sorted[0] + 2 * Math.PI, g = nx - x; if (g > bg) { bg = g; best = x + g / 2; } });
    return best;
  }
  const bondType = () => ({ b1: [1, "n"], b2: [2, "n"], b3: [3, "n"], bw: [1, "w"], bd: [1, "d"] })[st.tool] || [1, "n"];

  /* ---------- نص الذرة: أرقام سفلية وشحنات علوية ---------- */
  function labelSvg(l, size) {
    let out = "", sup = false;
    for (let i = 0; i < l.length; i++) {
      const c = l[i], prev = l[i - 1] || "";
      if (c === "^") { sup = true; continue; }
      if (sup && c === " ") { sup = false; continue; }
      const esc = c === "<" ? "&lt;" : c === "&" ? "&amp;" : c;
      if (sup || ((c === "+" || c === "-" || c === "−") && i > 0)) out += "<tspan font-size='" + size * .65 + "' dy='-" + size * .38 + "'>" + esc + "</tspan><tspan dy='" + size * .38 + "'></tspan>";
      else if (/\d/.test(c) && /[A-Za-z)\]]/.test(prev)) out += "<tspan font-size='" + size * .68 + "' dy='" + size * .22 + "'>" + esc + "</tspan><tspan dy='-" + size * .22 + "'></tspan>";
      else out += esc;
    }
    return out;
  }

  /* ---------- الرسم ---------- */
  function render() {
    layer.innerHTML = "";
    const g = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a || {}) e.setAttribute(k, a[k]); (p || layer).appendChild(e); return e; };
    const bondsG = g("g", { stroke: "#111", "stroke-width": 2, "stroke-linecap": "round", fill: "none" });
    M.items.filter(i => i.t === "circ").forEach(i => g("circle", { cx: i.x, cy: i.y, r: i.r, stroke: "#111", "stroke-width": 1.8, fill: "none" }, bondsG));
    M.bonds.forEach(b => {
      const A = atom(b.a), B = atom(b.b); if (!A || !B) return;
      const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
      const sa = A.l ? 10 : 0, sb = B.l ? 10 : 0;
      const x1 = A.x + ux * sa, y1 = A.y + uy * sa, x2 = B.x - ux * sb, y2 = B.y - uy * sb;
      const ln = (ox, oy) => g("line", { x1: x1 + nx * ox, y1: y1 + ny * ox, x2: x2 + nx * ox, y2: y2 + ny * ox }, bondsG);
      if (b.s === "w") g("polygon", { points: x1 + "," + y1 + " " + (x2 + nx * 4.5) + "," + (y2 + ny * 4.5) + " " + (x2 - nx * 4.5) + "," + (y2 - ny * 4.5), fill: "#111", stroke: "#111", "stroke-width": 1 }, bondsG);
      else if (b.s === "d") for (let i = 1; i <= 7; i++) { const t = i / 7, w = 4.5 * t, cx = x1 + (x2 - x1) * t, cy = y1 + (y2 - y1) * t; g("line", { x1: cx + nx * w, y1: cy + ny * w, x2: cx - nx * w, y2: cy - ny * w, "stroke-width": 1.5 }, bondsG); }
      else if (b.o === 2) { ln(-2.8); ln(2.8); } else if (b.o === 3) { ln(-4); ln(0); ln(4); } else ln(0);
    });
    M.items.forEach(i => {
      if (i.t === "arrow") {
        const dx = i.x2 - i.x1, dy = i.y2 - i.y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux, ag = g("g", { stroke: "#111", "stroke-width": 2, fill: "#111", "stroke-linecap": "round" });
        const hd = (x, y, sx, sy) => g("polygon", { points: x + "," + y + " " + (x - sx * 11 + sy * 5) + "," + (y - sy * 11 - sx * 5) + " " + (x - sx * 11 - sy * 5) + "," + (y - sy * 11 + sx * 5), stroke: "none" }, ag);
        const half = (x1, y1, x2, y2, dirx, diry, side) => { /* نصف رأس سهم (شوكة واحدة) */
          g("line", { x1, y1, x2, y2 }, ag);
          g("polyline", { points: (x2 - dirx * 11 + (-diry) * 6 * side) + "," + (y2 - diry * 11 + dirx * 6 * side) + " " + x2 + "," + y2, fill: "none" }, ag);
        };
        if (i.k === "eq") {
          half(i.x1 + nx * -3.5, i.y1 + ny * -3.5, i.x2 + nx * -3.5, i.y2 + ny * -3.5, ux, uy, -1);
          half(i.x2 + nx * 3.5, i.y2 + ny * 3.5, i.x1 + nx * 3.5, i.y1 + ny * 3.5, -ux, -uy, -1);
        } else {
          g("line", { x1: i.x1, y1: i.y1, x2: i.x2 - ux * 8, y2: i.y2 - uy * 8 }, ag); hd(i.x2, i.y2, ux, uy);
          if (i.k === "rl") hd(i.x1, i.y1, -ux, -uy);
        }
        const mx = (i.x1 + i.x2) / 2, my = (i.y1 + i.y2) / 2;
        if (i.txt) { const t = g("text", { x: mx - ny * 0, y: my - 12 + (i.k === "eq" ? -2 : 0), "text-anchor": "middle", "font-size": 15, "font-family": "Arial,sans-serif", fill: "#111", stroke: "none" }); t.innerHTML = labelSvg(i.txt, 15); }
        if (i.txt2) { const t = g("text", { x: mx, y: my + 22 + (i.k === "eq" ? 7 : 0), "text-anchor": "middle", "font-size": 15, "font-family": "Arial,sans-serif", fill: "#111", stroke: "none" }); t.innerHTML = labelSvg(i.txt2, 15); }
      } else if (i.t === "text") {
        const t = g("text", { x: i.x, y: i.y, "text-anchor": "middle", "font-size": i.sz || 18, "font-family": "Arial,sans-serif", fill: "#111" }); t.innerHTML = labelSvg(i.txt, i.sz || 18);
        if (/[؀-ۿ]/.test(i.txt)) t.setAttribute("direction", "rtl");
      }
    });
    M.atoms.forEach(a => {
      if (!a.l) return;
      const nb = M.bonds.filter(b => b.a === a.id || b.b === a.id).map(b => atom(b.a === a.id ? b.b : b.a)).filter(Boolean);
      let anchor = "middle", dx = 0;
      if (a.l.replace(/[\d^+\-−]/g, "").length > 1 && nb.length) { const m = nb.reduce((s, o) => s + (o.x - a.x), 0); if (m > 4) { anchor = "start"; dx = -6; } else if (m < -4) { anchor = "end"; dx = 6; } }
      const w = Math.max(14, a.l.length * 8);
      if (anchor === "middle") g("circle", { cx: a.x, cy: a.y, r: 8, fill: "#fff", stroke: "none" });
      else g("rect", { x: anchor === "start" ? a.x - 8 : a.x - w + 8, y: a.y - 9, width: w, height: 18, fill: "#fff", stroke: "none" });
      const t = g("text", { x: a.x + dx, y: a.y + 6, "text-anchor": anchor, "font-size": 18, "font-family": "Arial,sans-serif", fill: "#111", "font-weight": 500 }); t.innerHTML = labelSvg(a.l, 18);
    });
  }

  /* ---------- حلقات ---------- */
  function addRing(n, kind, p, hitAtom, hitBond) {
    const R = BL / (2 * Math.sin(Math.PI / n)); let verts = [];
    if (hitBond) {
      const A = atom(hitBond.a), B = atom(hitBond.b), dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
      const side = ((p[0] - A.x) * nx + (p[1] - A.y) * ny) >= 0 ? 1 : -1, ap = L / (2 * Math.tan(Math.PI / n)), Rr = L / (2 * Math.sin(Math.PI / n));
      const C = [(A.x + B.x) / 2 + nx * side * ap, (A.y + B.y) / 2 + ny * side * ap];
      const a0 = Math.atan2(A.y - C[1], A.x - C[0]), a1 = Math.atan2(B.y - C[1], B.x - C[0]);
      let step = 2 * Math.PI / n; const d = ((a1 - a0 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI; if (d < 0) step = -step;
      for (let k = 0; k < n; k++) verts.push([C[0] + Rr * Math.cos(a0 + step * k), C[1] + Rr * Math.sin(a0 + step * k)]);
      var cen = C, rad = Rr;
    } else {
      let C;
      if (hitAtom) {
        const ang = sproutAngle(hitAtom); C = [hitAtom.x + R * Math.cos(ang), hitAtom.y + R * Math.sin(ang)];
        const a0 = Math.atan2(hitAtom.y - C[1], hitAtom.x - C[0]);
        for (let k = 0; k < n; k++) verts.push([C[0] + R * Math.cos(a0 + 2 * Math.PI * k / n), C[1] + R * Math.sin(a0 + 2 * Math.PI * k / n)]);
      } else {
        C = p; const a0 = -Math.PI / 2 - (n % 2 === 0 && n === 6 ? 0 : 0);
        for (let k = 0; k < n; k++) verts.push([C[0] + R * Math.cos(a0 + 2 * Math.PI * k / n), C[1] + R * Math.sin(a0 + 2 * Math.PI * k / n)]);
      }
      var cen = C, rad = R;
    }
    const ids = verts.map(v => addAtom(v[0], v[1]));
    let made = [];
    ids.forEach((a, k) => { const b = ids[(k + 1) % n], ex = bondOf(a.id, b.id); if (!ex) { made.push(addBond(a.id, b.id, 1, "n")); } else made.push(null); });
    if (kind === "6k") made.forEach((bd, k) => { if (bd && k % 2 === 0) bd.o = 2; });
    if (kind === "6b") { const ex = M.items.find(i => i.t === "circ" && dist([i.x, i.y], cen) < 3); if (!ex) M.items.push({ t: "circ", x: cen[0], y: cen[1], r: rad * 0.58 }); }
  }

  /* ---------- التفاعل ---------- */
  let drag = null, prevLine = null;
  function down(e) {
    svg.setPointerCapture && svg.setPointerCapture(e.pointerId);
    const p = pt(e), t = st.tool, A = atomAt(p), B = A ? null : bondAt(p);
    if (t === "mv") {
      const it = !A && itemAt(p);
      if (A) { push(); drag = { k: "mva", a: A, last: p }; } else if (it) { push(); drag = { k: "mvi", it, last: p }; }
      return;
    }
    if (t === "era") {
      push();
      if (A) { M.bonds = M.bonds.filter(b => b.a !== A.id && b.b !== A.id); M.atoms = M.atoms.filter(x => x !== A); }
      else if (B) M.bonds = M.bonds.filter(x => x !== B);
      else { const it = itemAt(p); if (it) M.items = M.items.filter(x => x !== it); else hist.pop(); }
      /* حذف الذرات المعزولة غير المسمّاة */
      M.atoms = M.atoms.filter(a => a.l || M.bonds.some(b => b.a === a.id || b.b === a.id));
      render(); return;
    }
    if (t === "ring") { push(); addRing(st.ring === "6k" || st.ring === "6b" ? 6 : +st.ring, st.ring, p, A, B); render(); return; }
    if (t === "text") { const v = $q("#chTxt").value.trim(); if (!v) return EM.toast("اكتب النص في الخانة أولًا", true); push(); M.items.push({ t: "text", x: p[0], y: p[1], txt: v, sz: +$q("#chFs").value }); render(); return; }
    if (t === "arrow") { drag = { k: "arr", p0: p }; return; }
    if (t === "el") {
      const lab = $q("#chEl").value.trim() || st.el;
      if (!drag && !A && !B) { push(); addAtom(p[0], p[1], lab); render(); return; }
      if (A) { drag = { k: "bond", from: A, p0: [A.x, A.y], lab, click: true, el: true }; return; }
      return;
    }
    if (t === "b1" || t === "b2" || t === "b3" || t === "bw" || t === "bd") {
      if (B) { push(); const [o, s] = bondType(); if (B.o === o && B.s === s) { if (s === "n") B.o = B.o % 3 + 1; else { const x = B.a; B.a = B.b; B.b = x; } } else { B.o = o; B.s = s; } render(); return; }
      drag = { k: "bond", from: A, p0: A ? [A.x, A.y] : snapPt(p), click: true };
    }
  }
  const snapPt = p => [Math.round(p[0] / 6) * 6, Math.round(p[1] / 6) * 6];

  function itemAt(p) {
    return M.items.slice().reverse().find(i => {
      if (i.t === "text") return Math.abs(p[0] - i.x) < Math.max(14, i.txt.length * 6) && Math.abs(p[1] - i.y + 5) < 14;
      if (i.t === "arrow") { const A = { x: i.x1, y: i.y1 }, Bb = { x: i.x2, y: i.y2 }; return segDist(p, A, Bb) < 10; }
      if (i.t === "circ") return Math.abs(dist([i.x, i.y], p) - i.r) < 6;
    });
  }

  function endFor(d, p) {
    const [x0, y0] = d.p0; let dx = p[0] - x0, dy = p[1] - y0;
    const tgt = atomAt(p, 14); if (tgt && tgt !== d.from) return { pt: [tgt.x, tgt.y], atom: tgt };
    const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 6)) * Math.PI / 6;
    return { pt: [x0 + BL * Math.cos(a), y0 + BL * Math.sin(a)] };
  }

  function move(e) {
    if (!drag) return;
    const p = pt(e);
    if (drag.k === "mva") { drag.a.x += p[0] - drag.last[0]; drag.a.y += p[1] - drag.last[1]; drag.last = p; render(); return; }
    if (drag.k === "mvi") { const i = drag.it, dx = p[0] - drag.last[0], dy = p[1] - drag.last[1]; if (i.t === "arrow") { i.x1 += dx; i.x2 += dx; i.y1 += dy; i.y2 += dy; } else { i.x += dx; i.y += dy; } drag.last = p; render(); return; }
    if (drag.k === "bond") {
      if (dist(p, drag.p0) < 9 && drag.click) return; drag.click = false;
      const en = endFor(drag, p); drag.end = en;
      if (!prevLine) prevLine = document.createElementNS(NS, "line");
      prevLine.setAttribute("x1", drag.p0[0]); prevLine.setAttribute("y1", drag.p0[1]); prevLine.setAttribute("x2", en.pt[0]); prevLine.setAttribute("y2", en.pt[1]); prevLine.setAttribute("stroke", "#0b57d0"); prevLine.setAttribute("stroke-width", 2.5); prevLine.setAttribute("stroke-dasharray", "4 3");
      layer.appendChild(prevLine); return;
    }
    if (drag.k === "arr") {
      let x = p[0], y = p[1]; const [x0, y0] = drag.p0; if (Math.abs(y - y0) < 14) y = y0;
      if (!prevLine) prevLine = document.createElementNS(NS, "line");
      prevLine.setAttribute("x1", x0); prevLine.setAttribute("y1", y0); prevLine.setAttribute("x2", x); prevLine.setAttribute("y2", y); prevLine.setAttribute("stroke", "#0b57d0"); prevLine.setAttribute("stroke-width", 2.5);
      layer.appendChild(prevLine); drag.end = [x, y];
    }
  }

  function up(e) {
    if (!drag) return;
    const d = drag; drag = null;
    if (prevLine && prevLine.parentNode) prevLine.remove();
    if (d.k === "bond") {
      push(); const [o, s] = bondType();
      const lab = d.el ? ($q("#chEl").value.trim() || st.el) : "";
      let A = d.from;
      if (d.click) {
        /* نقرة: إنبات رابطة من الذرة، أو إنشاء رابطة جديدة من نقطة فارغة */
        if (!A) A = addAtom(d.p0[0], d.p0[1]);
        const ang = sproutAngle(A), nx = A.x + BL * Math.cos(ang), ny = A.y + BL * Math.sin(ang);
        const Bb = addAtom(nx, ny, lab); addBond(A.id, Bb.id, d.el ? 1 : o, d.el ? "n" : s);
      } else {
        if (!A) A = addAtom(d.p0[0], d.p0[1]);
        const en = d.end; const Bb = en.atom || addAtom(en.pt[0], en.pt[1], lab);
        if (en.atom && lab) Bb.l = lab;
        addBond(A.id, Bb.id, d.el ? 1 : o, d.el ? "n" : s);
      }
      render();
    } else if (d.k === "arr") {
      if (!d.end || dist(d.p0, d.end) < 14) return;
      push(); M.items.push({ t: "arrow", x1: d.p0[0], y1: d.p0[1], x2: d.end[0], y2: d.end[1], k: st.arrow, txt: $q("#chArrT").value.trim(), txt2: $q("#chArrB").value.trim() }); render();
    }
  }

  /* ---------- إدراج/حفظ ---------- */
  function out() {
    if (!M.atoms.length && !M.items.length) return null;
    const bb = layer.getBBox(), pad = 14, x = bb.x - pad, y = bb.y - pad, w = bb.width + pad * 2, h = bb.height + pad * 2;
    return { svg: "<svg xmlns='" + NS + "' width='" + w + "' height='" + h + "' viewBox='" + x + " " + y + " " + w + " " + h + "'>" + layer.outerHTML + "</svg>", w, h };
  }
  async function insert() { const o = out(); if (!o) return EM.toast("ارسم شيئًا أولًا", true); S.insertPng(await S.svgToPng(o.svg, o.w, o.h, 2), o.w * (+$q("#chSize").value / 100), "رسم كيميائي"); }
  async function save() { const o = out(); if (!o) return EM.toast("ارسم شيئًا أولًا", true); S.download(await S.svgToPng(o.svg, o.w, o.h, 2), "chemistry.png"); }

  /* قوالب جاهزة بالصيغ البنائية */
  function chain(n) { const a0 = addAtom(120, 220); let prev = a0, dir = -1; for (let i = 0; i < n; i++) { const x = prev.x + BL * Math.cos(Math.PI / 6), y = prev.y + dir * BL * Math.sin(Math.PI / 6); const nx = addAtom(x, y); addBond(prev.id, nx.id, 1); prev = nx; dir = -dir; } return a0; }
  const TPL = [
    ["إيثانول", () => { const a = chain(2), ids = M.atoms; const last = M.atoms[M.atoms.length - 1]; const o = addAtom(last.x + BL * .87, last.y + BL * .5, "OH"); addBond(last.id, o.id, 1); }],
    ["حمض الخليك", () => { const a = addAtom(120, 220), b = addAtom(120 + BL * .87, 220 - BL * .5), o1 = addAtom(b.x, b.y - BL, "O"), o2 = addAtom(b.x + BL * .87, b.y + BL * .5, "OH"); addBond(a.id, b.id, 1); addBond(b.id, o1.id, 2); addBond(b.id, o2.id, 1); }],
    ["إيثين", () => { const a = addAtom(260, 200), b = addAtom(260 + BL, 200); addBond(a.id, b.id, 2); }],
    ["إيثاين", () => { const a = addAtom(260, 200), b = addAtom(260 + BL, 200); addBond(a.id, b.id, 3); }],
    ["بنزين", () => addRing(6, "6b", [320, 200])],
    ["سيكلوهكسان", () => addRing(6, "6", [320, 200])],
    ["فينول", () => { addRing(6, "6b", [320, 200]); const top = M.atoms.slice().sort((p, q) => p.y - q.y)[0], o = addAtom(top.x, top.y - BL, "OH"); addBond(top.id, o.id, 1); }],
    ["ميثان (هيكل)", () => { const c = addAtom(320, 200, "C"), hs = [[0, -BL, "H"], [0, BL, "H"], [-BL, 0, "H"], [BL, 0, "H"]]; hs.forEach(h => { const x = addAtom(320 + h[0], 200 + h[1], h[2]); addBond(c.id, x.id, 1); }); }],
    ["ماء", () => { const o = addAtom(320, 200, "O"), h1 = addAtom(320 - BL * .8, 200 + BL * .6, "H"), h2 = addAtom(320 + BL * .8, 200 + BL * .6, "H"); addBond(o.id, h1.id, 1); addBond(o.id, h2.id, 1); }],
    ["ثنائي أكسيد الكربون", () => { const c = addAtom(320, 200, "C"), o1 = addAtom(320 - BL * 1.2, 200, "O"), o2 = addAtom(320 + BL * 1.2, 200, "O"); addBond(c.id, o1.id, 2); addBond(c.id, o2.id, 2); }]
  ];

  const BTN = [["b1", "─", "رابطة أحادية"], ["b2", "═", "رابطة ثنائية"], ["b3", "≡", "رابطة ثلاثية"], ["bw", "◥", "رابطة إسفين"], ["bd", "┈", "إسفين متقطع"], ["el", "O", "ذرة/عنصر"], ["ring", "⬡", "حلقة"], ["arrow", "→", "سهم تفاعل"], ["text", "A", "نص"], ["mv", "✋", "تحريك"], ["era", "🧽", "ممحاة"]];

  function init(r) {
    root = r;
    root.innerHTML =
      "<div class='sd-tools' id='chTools'>" + BTN.map(t => "<button data-t='" + t[0] + "' title='" + t[2] + "'" + (t[0] === "b1" ? " class='on'" : "") + ">" + t[1] + "</button>").join("") +
      "</div>" +
      "<div class='sd-opts'><span class='lbl'>العناصر:</span><span id='chEls'>" + ["C", "H", "O", "N", "S", "P", "F", "Cl", "Br", "I", "OH", "NH2", "COOH", "CH3", "Na+", "Cl-"].map(x => "<button class='chip'>" + x + "</button>").join("") + "</span>" +
      "<label>المحدد <input id='chEl' value='O' style='width:70px'></label></div>" +
      "<details class='ch-more'><summary>⚙️ حلقات · أسهم · نص حر · قوالب · إرشادات</summary>" +
      "<div class='sd-opts'><span class='lbl'>الحلقة:</span><select id='chRing'><option value='3'>ثلاثية</option><option value='4'>رباعية</option><option value='5'>خماسية</option><option value='6'>سداسية (سيكلوهكسان)</option><option value='6k' selected>بنزين (روابط)</option><option value='6b'>بنزين (دائرة)</option><option value='7'>سباعية</option></select>" +
      "<span class='lbl'>السهم:</span><select id='chArrow'><option value='r'>→ ينتج</option><option value='eq'>⇌ عكوس</option><option value='rl'>↔ رنين</option></select>" +
      "<label>فوق السهم <input id='chArrT' placeholder='Δ أو H2SO4' style='width:90px'></label><label>تحته <input id='chArrB' style='width:80px'></label></div>" +
      "<div class='sd-opts'><label class='grow'>نص حر <input id='chTxt' placeholder='مثل: H2O أو CH3COOH أو اسم المركب'></label><label>حجمه <select id='chFs'><option>14</option><option selected>18</option><option>24</option></select></label>" +
      "<button class='btn sm danger' id='chClr'>مسح الكل</button></div>" +
      "<div class='hint'>الرابطة: اسحب من ذرة (أو من نقطة فارغة) — النقر على آخر ذرة يمد السلسلة تلقائيًا بتعرّج. النقر على رابطة بنفس الأداة يغيّر رتبتها. للحلقات انقر مكانًا فارغًا، أو انقر ذرة/رابطة لدمج حلقة معها. الأرقام في اسم العنصر تصبح سفلية تلقائيًا (NH2)، وللشحنة استخدم ^ مثل O^2-</div>" +
      "<div class='sd-shapes'><div class='sd-cats'><span class='lbl'>قوالب:</span></div><div class='sd-list' id='chTpl'>" + TPL.map((t, i) => "<button data-i='" + i + "'>" + t[0] + "</button>").join("") + "</div></div>" +
      "</details>" +
      "<div class='sd-canvas ch-cv'><div class='sd-undo'><button id='chUndo' title='تراجع'>↶</button><button id='chRedo' title='إعادة'>↷</button></div><svg id='chSvg' style='aspect-ratio:" + VW + "/" + VH + "' viewBox='0 0 " + VW + " " + VH + "'><rect width='" + VW + "' height='" + VH + "' fill='#fff'/><g id='chLayer'></g></svg></div>" +
      "<div class='st-act'><label>حجم الصورة بالورقة <input type='range' id='chSize' min='30' max='140' value='70'></label><button class='btn' id='chSave'>⬇️ حفظ PNG</button><button class='btn primary' id='chIns'>✅ إدراج في السؤال</button></div>";
    svg = $q("#chSvg"); layer = $q("#chLayer");
    $q("#chTools").addEventListener("click", e => { const b = e.target.closest("button[data-t]"); if (!b) return; st.tool = b.dataset.t; $q("#chTools").querySelectorAll("button[data-t]").forEach(x => x.classList.toggle("on", x === b)); });
    $q("#chEls").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; $q("#chEl").value = b.textContent; st.el = b.textContent; $q("#chTools").querySelector("[data-t=el]").click(); });
    $q("#chRing").addEventListener("change", e => { st.ring = e.target.value; $q("#chTools").querySelector("[data-t=ring]").click(); });
    $q("#chArrow").addEventListener("change", e => { st.arrow = e.target.value; $q("#chTools").querySelector("[data-t=arrow]").click(); });
    $q("#chTpl").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; push(); M = { atoms: [], bonds: [], items: [] }; TPL[+b.dataset.i][1](); render(); });
    $q("#chUndo").addEventListener("click", undo); $q("#chRedo").addEventListener("click", redoF);
    $q("#chClr").addEventListener("click", () => { push(); M = { atoms: [], bonds: [], items: [] }; render(); });
    $q("#chIns").addEventListener("click", insert); $q("#chSave").addEventListener("click", save);
    svg.addEventListener("pointerdown", e => { e.preventDefault(); down(e); });
    svg.addEventListener("pointermove", move); svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up);
    svg.style.touchAction = "none";
    $q("#chEl").addEventListener("input", e => (st.el = e.target.value));
    render();
  }

  EM.studio.register("chem", { init });
  EM.studioChem = { get model() { return M; }, render };
})();
