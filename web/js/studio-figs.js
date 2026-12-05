/* مكتبة الرسومات: رسومات الكتب بلا تسميات + محرر (ممحاة، ممحاة ذكية، أرقام عربية/هندية) + إدراج في السؤال */
"use strict";
window.EM = window.EM || {};
(function () {
  const S = EM.studio;
  const loaded = {};            // book id -> [{p,w,h,src}]
  const waiting = {};
  let root, bookId = null, view = "grid";

  EM.figsLoad = function (id, n, rows) {
    (loaded[id] = loaded[id] || [])[n - 1] = rows.map(r => ({ p: r[0], w: r[1], h: r[2], src: r[3] }));
    if (waiting[id]) waiting[id]();
  };
  const $q = s => root.querySelector(s);
  const books = () => EM.figBooks || [];

  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error(src)); document.head.appendChild(s); });
  }
  async function loadBook(id) {
    const b = books().find(x => x.id === id); if (!b) return [];
    loaded[id] = loaded[id] || [];
    const st = $q("#fgStat");
    for (let i = 1; i <= b.packs; i++) {
      if (loaded[id][i - 1]) continue;
      st.textContent = "⏳ جارٍ تحميل الرسومات… " + i + "/" + b.packs;
      try { await loadScript("figs/" + id + "-" + i + ".js"); } catch (e) { st.textContent = "تعذّر تحميل جزء من الرسومات، تأكد من رفع مجلد figs"; return []; }
    }
    st.textContent = "";
    return [].concat(...loaded[id]);
  }

  /* ---------- الشبكة ---------- */
  let all = [];
  async function showBook() {
    bookId = $q("#fgBook").value;
    $q("#fgGrid").innerHTML = "";
    all = await loadBook(bookId); renderGrid();
  }
  function renderGrid() {
    const q = $q("#fgPage").value.trim(), g = $q("#fgGrid");
    let list = all;
    if (q) {
      const m = q.match(/^(\d+)\s*[-–]\s*(\d+)$/), n = parseInt(q, 10);
      list = all.filter(f => m ? f.p >= +m[1] && f.p <= +m[2] : f.p === n);
    }
    $q("#fgCount").textContent = list.length + " رسمة" + (q ? " (مصفّاة)" : " في الكتاب");
    g.innerHTML = "";
    const groups = new Map();
    list.forEach(f => { if (!groups.has(f.p)) groups.set(f.p, []); groups.get(f.p).push(f); });
    const pages = [...groups.keys()].sort((x, y) => x - y);
    /* شريط الصفحات للانتقال السريع */
    const chips = $q("#fgChips");
    chips.innerHTML = pages.map(p => "<button type='button' data-p='" + p + "'>ص " + p + "<small>" + groups.get(p).length + "</small></button>").join("");
    chips.hidden = !pages.length;
    if (!pages.length) { g.innerHTML = "<div class='fg-empty'>لا توجد رسومات في هذه الصفحة. جرّب رقمًا آخر أو امسح خانة الصفحة.</div>"; return; }
    const fr = document.createDocumentFragment();
    pages.forEach(p => {
      const arr = groups.get(p), sec = document.createElement("section"); sec.className = "fg-grp"; sec.dataset.p = p;
      const h = document.createElement("h4"); h.innerHTML = "📄 صفحة " + p + " <small>" + arr.length + (arr.length === 1 ? " رسمة" : " رسومات") + "</small>"; sec.appendChild(h);
      const gr = document.createElement("div"); gr.className = "fg-grid";
      arr.forEach((f, i) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "fgi"; b.title = "صفحة " + f.p;
        const im = document.createElement("img"); im.loading = "lazy"; im.src = f.src; im.alt = ""; b.appendChild(im);
        const sp = document.createElement("span"); sp.textContent = "ص " + f.p + (arr.length > 1 ? " · " + (i + 1) : ""); b.appendChild(sp);
        b.addEventListener("click", () => openEditor(f.src, "ص " + f.p));
        gr.appendChild(b);
      });
      sec.appendChild(gr); fr.appendChild(sec);
    });
    g.appendChild(fr); g.scrollTop = 0;
  }

  /* ---------- المحرر ---------- */
  const DIG = {
    w: n => String(n),
    h: n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]),
    a: n => ["أ", "ب", "ج", "د", "هـ", "و", "ز", "ح", "ط", "ي", "ك", "ل", "م", "ن", "س", "ع", "ف", "ص", "ق", "ر"][(n - 1) % 20],
    e: n => String.fromCharCode(64 + ((n - 1) % 26) + 1)
  };
  let cv, ctx, base, bctx, nums = [], hist = [], tool = "num", cur = null, dragN = null, brushing = null, srcName = "";
  const opt = { size: 26, color: "#c00000", digits: "w", next: 1, badge: "none", brush: 22 };

  function snap() { hist.push({ img: bctx.getImageData(0, 0, base.width, base.height), nums: JSON.parse(JSON.stringify(nums)) }); if (hist.length > 25) hist.shift(); }
  function undo() { const h = hist.pop(); if (!h) return; bctx.putImageData(h.img, 0, 0); nums = h.nums; opt.next = nums.length ? Math.max(...nums.map(n => n.n)) + 1 : 1; $q("#feNext").value = opt.next; draw(); }

  function drawNum(c, n, scale) {
    const t = DIG[n.d](n.n), r = n.s * scale;
    c.save(); c.font = "bold " + r + "px Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    const x = n.x * scale, y = n.y * scale;
    if (n.b !== "none") {
      const rad = r * 0.82; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fillStyle = n.b === "white" ? "#fff" : n.c; c.fill();
      c.lineWidth = Math.max(1.5, r * 0.07); c.strokeStyle = n.c; c.stroke();
      c.fillStyle = n.b === "white" ? n.c : "#fff"; c.fillText(t, x, y + r * 0.04);
    } else {
      c.lineJoin = "round"; c.lineWidth = Math.max(3, r * 0.28); c.strokeStyle = "rgba(255,255,255,.95)"; c.strokeText(t, x, y);
      c.fillStyle = n.c; c.fillText(t, x, y);
    }
    c.restore();
  }
  function draw() {
    ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(base, 0, 0);
    nums.forEach(n => drawNum(ctx, n, 1));
    if (dragN) { const n = dragN; ctx.save(); ctx.strokeStyle = "#0b57d0"; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5; ctx.strokeRect(n.x - n.s, n.y - n.s, n.s * 2, n.s * 2); ctx.restore(); }
    if (brushing && tool === "smart") { ctx.save(); ctx.fillStyle = "rgba(11,87,208,.35)"; ctx.beginPath(); brushing.pts.forEach(q => { ctx.moveTo(q[0] + opt.brush / 2, q[1]); ctx.arc(q[0], q[1], opt.brush / 2, 0, 7); }); ctx.fill(); ctx.restore(); }
  }
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  const hitNum = p => nums.slice().reverse().find(n => Math.hypot(n.x - p[0], n.y - p[1]) <= n.s);

  /* تعبئة ذكية: نشر لابلاسي لقيم الجوار داخل البصمة */
  function smartFill(mask, bx, by, bw, bh) {
    const pad = 6, x0 = Math.max(0, bx - pad), y0 = Math.max(0, by - pad), x1 = Math.min(base.width, bx + bw + pad), y1 = Math.min(base.height, by + bh + pad), w = x1 - x0, h = y1 - y0;
    if (w < 2 || h < 2) return;
    const id = bctx.getImageData(x0, y0, w, h), d = id.data, m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = mask[(y + y0) * base.width + (x + x0)];
    // قيمة ابتدائية: متوسط الجوار
    let sr = 0, sg = 0, sb = 0, c = 0;
    for (let i = 0; i < w * h; i++) if (!m[i]) { sr += d[i * 4]; sg += d[i * 4 + 1]; sb += d[i * 4 + 2]; c++; }
    if (!c) return; sr /= c; sg /= c; sb /= c;
    const f = new Float32Array(w * h * 3);
    for (let i = 0; i < w * h; i++) { f[i * 3] = m[i] ? sr : d[i * 4]; f[i * 3 + 1] = m[i] ? sg : d[i * 4 + 1]; f[i * 3 + 2] = m[i] ? sb : d[i * 4 + 2]; }
    for (let it = 0; it < 90; it++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!m[i]) continue;
      for (let k = 0; k < 3; k++) {
        let s = 0, n = 0;
        if (x > 0) { s += f[(i - 1) * 3 + k]; n++; } if (x < w - 1) { s += f[(i + 1) * 3 + k]; n++; }
        if (y > 0) { s += f[(i - w) * 3 + k]; n++; } if (y < h - 1) { s += f[(i + w) * 3 + k]; n++; }
        f[i * 3 + k] = s / n;
      }
    }
    for (let i = 0; i < w * h; i++) if (m[i]) { d[i * 4] = f[i * 3]; d[i * 4 + 1] = f[i * 3 + 1]; d[i * 4 + 2] = f[i * 3 + 2]; }
    bctx.putImageData(id, x0, y0);
  }

  function down(e) {
    e.preventDefault(); cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
    const p = pt(e);
    if (tool === "num") {
      const h = hitNum(p);
      if (h) { dragN = h; cur = { k: "move", dx: p[0] - h.x, dy: p[1] - h.y, moved: false }; return; }
      snap(); nums.push({ x: p[0], y: p[1], n: opt.next, d: opt.digits, s: opt.size, c: opt.color, b: opt.badge });
      opt.next++; $q("#feNext").value = opt.next; draw(); return;
    }
    if (tool === "del") { const h = hitNum(p); if (h) { snap(); nums = nums.filter(n => n !== h); draw(); } return; }
    if (tool === "white" || tool === "smart") {
      snap(); brushing = { mask: tool === "smart" ? new Uint8Array(base.width * base.height) : null, pts: [p], last: p, minx: p[0], miny: p[1], maxx: p[0], maxy: p[1] };
      stroke(p, p);
    }
  }
  function stroke(a, b) {
    const r = opt.brush / 2, steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (r / 2)));
    for (let i = 0; i <= steps; i++) {
      const x = a[0] + (b[0] - a[0]) * i / steps, y = a[1] + (b[1] - a[1]) * i / steps;
      if (tool === "white") { bctx.fillStyle = "#fff"; bctx.beginPath(); bctx.arc(x, y, r, 0, 7); bctx.fill(); }
      else {
        const x0 = Math.max(0, Math.floor(x - r)), y0 = Math.max(0, Math.floor(y - r)), x1 = Math.min(base.width - 1, Math.ceil(x + r)), y1 = Math.min(base.height - 1, Math.ceil(y + r));
        for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) if ((xx - x) * (xx - x) + (yy - y) * (yy - y) <= r * r) brushing.mask[yy * base.width + xx] = 1;
        // معاينة بيضاء شفافة
        bctx.save(); bctx.fillStyle = "rgba(255,255,255,.0)"; bctx.restore();
      }
    }
    brushing.minx = Math.min(brushing.minx, a[0] - r, b[0] - r); brushing.miny = Math.min(brushing.miny, a[1] - r, b[1] - r);
    brushing.maxx = Math.max(brushing.maxx, a[0] + r, b[0] + r); brushing.maxy = Math.max(brushing.maxy, a[1] + r, b[1] + r);
  }
  function move(e) {
    const p = pt(e);
    if (cur && cur.k === "move" && dragN) { if (!cur.moved) { snap(); cur.moved = true; } dragN.x = p[0] - cur.dx; dragN.y = p[1] - cur.dy; draw(); return; }
    if (brushing) {
      stroke(brushing.last, p); brushing.last = p; brushing.pts.push(p); draw();
    }
  }
  function up() {
    if (cur && cur.k === "move") { cur = null; dragN = null; draw(); return; }
    if (brushing) {
      if (tool === "smart" && brushing.mask) {
        const bx = Math.max(0, Math.floor(brushing.minx)), by = Math.max(0, Math.floor(brushing.miny)), bw = Math.min(base.width, Math.ceil(brushing.maxx)) - bx, bh = Math.min(base.height, Math.ceil(brushing.maxy)) - by;
        smartFill(brushing.mask, bx, by, bw, bh);
      }
      brushing = null; draw();
    }
  }

  function openEditor(src, name) {
    srcName = name || ""; view = "edit";
    $q("#fgList").hidden = true; $q("#fgEdit").hidden = false;
    const im = new Image();
    im.onload = () => {
      base = document.createElement("canvas"); base.width = im.naturalWidth; base.height = im.naturalHeight; bctx = base.getContext("2d");
      bctx.fillStyle = "#fff"; bctx.fillRect(0, 0, base.width, base.height); bctx.drawImage(im, 0, 0);
      cv = $q("#feCv"); cv.width = base.width; cv.height = base.height; ctx = cv.getContext("2d");
      nums = []; hist = []; opt.next = 1; $q("#feNext").value = 1;
      $q("#feSize").value = Math.min(520, Math.max(120, Math.round(base.width * 0.6)));
      opt.size = Math.max(16, Math.round(Math.min(base.width, base.height) / 14)); $q("#feFs").value = opt.size;
      opt.brush = Math.max(14, Math.round(Math.min(base.width, base.height) / 18)); $q("#feBrush").value = opt.brush;
      draw();
    };
    im.src = src;
  }
  function closeEditor() { view = "grid"; $q("#fgList").hidden = false; $q("#fgEdit").hidden = true; }

  function compose(scale) {
    const c = document.createElement("canvas"); c.width = Math.round(base.width * scale); c.height = Math.round(base.height * scale);
    const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(base, 0, 0, c.width, c.height);
    nums.forEach(n => drawNum(g, n, scale)); return c;
  }
  function insert() {
    if (S.pickCb) {
      const k = Math.min(1, 1000 / Math.max(base.width, base.height)), cb = S.pickCb;
      S.close(); cb(compose(k).toDataURL("image/jpeg", 0.9)); return;
    }
    const wl = +$q("#feSize").value, c = compose(1), url = c.toDataURL("image/jpeg", 0.92);
    S.insertPng(url, wl, "رسم " + srcName, c.width / wl);
  }
  function save() { S.download(compose(1).toDataURL("image/jpeg", 0.92), "figure.jpg"); }

  function init(r) {
    root = r;
    root.innerHTML =
      "<div id='fgList'>" +
      "<div class='fg-bar'><label>📘 الكتاب <select id='fgBook'>" + books().map(b => "<option value='" + b.id + "'>" + b.name + "</option>").join("") + "</select></label>" +
      "<label>📄 الصفحة <input id='fgPage' inputmode='numeric' placeholder='20 أو 20-30'></label>" +
      "<button class='btn sm' id='fgOpen'>📂 صورة من جهازي</button><input type='file' id='fgFile' accept='image/*' hidden></div>" +
      "<div class='fg-meta'><b id='fgCount'></b><b id='fgStat'></b></div>" +
      "<div class='fg-chips' id='fgChips' hidden></div>" +
      "<div class='hint' id='fgPick' hidden style='background:#e8f0fe;border-radius:6px;padding:6px 8px;color:#0b3d91'>🧬 وضع اختيار رسمة للسؤال: اضغط رسمة من المكتبة (أو «صورة من جهازي»)، أضف الأرقام إن أردت، ثم اضغط «اعتماد الرسمة في السؤال».</div>" +
      "<details class='st-fold fg-help'><summary>ℹ️ كيف أستخدم المكتبة؟</summary><div class='hint' style='padding:6px 10px'>الرسومات مستخلصة من الكتب بعد مسح نصوص التسميات وإبقاء خطوط المؤشرات. اختر الكتاب ثم اضغط رسمة لفتحها، أضف الأرقام ثم أدرجها في السؤال. استعمل شريط الصفحات للانتقال السريع.</div></details>" +
      "<div class='fg-wrap' id='fgGrid'></div></div>" +
      "<div id='fgEdit' hidden>" +
      "<div class='sd-tools' id='feTools'><button data-t='num' class='on' title='إضافة رقم'>①</button><button data-t='white' title='ممحاة بيضاء'>⬜</button><button data-t='smart' title='ممحاة ذكية (تملأ بلون المحيط)'>🪄</button><button data-t='del' title='حذف رقم'>🗑</button><span class='sp'></span><button id='feUndo' title='تراجع'>↶</button><button id='feBack' class='btn sm'>⬅ المكتبة</button></div>" +
      "<details class='st-fold' id='feOptFold'><summary>⚙️ خيارات الأرقام والممحاة</summary><div class='sd-opts'><label>الأرقام <select id='feDig'><option value='w'>1 2 3</option><option value='h'>١ ٢ ٣</option><option value='a'>أ ب ج</option><option value='e'>A B C</option></select></label>" +
      "<label>يبدأ من <input id='feNext' type='number' min='1' value='1' style='width:60px'></label>" +
      "<label>الحجم <input type='range' id='feFs' min='10' max='80' value='26'></label>" +
      "<label>اللون <input type='color' id='feCol' value='#c00000'></label>" +
      "<label>الشكل <select id='feBadge'><option value='none'>رقم فقط</option><option value='white'>دائرة بيضاء</option><option value='fill'>دائرة ملوّنة</option></select></label>" +
      "<label>حجم الممحاة <input type='range' id='feBrush' min='6' max='90' value='22'></label></div>" +
      "<div class='hint'>① انقر على الرسمة لوضع رقم (يزداد تلقائيًا) — اسحب الرقم لتحريكه. ⬜ لمسح بقايا نص. 🪄 لمسح جزء مع ملء المكان بلون محيطه.</div></details>" +
      "<div class='sd-canvas fg-cv'><canvas id='feCv'></canvas></div>" +
      "<div class='st-act'><label>عرض الصورة بالورقة <input type='range' id='feSize' min='100' max='520' step='10' value='300'></label><button class='btn' id='feSave'>⬇️ حفظ</button><button class='btn primary' id='feIns'>✅ إدراج في السؤال</button></div></div>";
    $q("#fgBook").addEventListener("change", showBook);
    $q("#fgPage").addEventListener("input", renderGrid);
    $q("#fgChips").addEventListener("click", e => { const b = e.target.closest("button[data-p]"); if (!b) return; const sec = $q("#fgGrid").querySelector(".fg-grp[data-p='" + b.dataset.p + "']"); if (sec) $q("#fgGrid").scrollTo({ top: sec.offsetTop - $q("#fgGrid").offsetTop, behavior: "smooth" }); });
    $q("#fgOpen").addEventListener("click", () => $q("#fgFile").click());
    $q("#fgFile").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; const fr = new FileReader(); fr.onload = () => openEditor(fr.result, f.name); fr.readAsDataURL(f); });
    $q("#feTools").addEventListener("click", e => { const b = e.target.closest("button[data-t]"); if (!b) return; tool = b.dataset.t; $q("#feTools").querySelectorAll("button[data-t]").forEach(x => x.classList.toggle("on", x === b)); });
    $q("#feUndo").addEventListener("click", undo); $q("#feBack").addEventListener("click", closeEditor);
    $q("#feDig").addEventListener("change", e => (opt.digits = e.target.value));
    $q("#feNext").addEventListener("input", e => (opt.next = Math.max(1, +e.target.value || 1)));
    $q("#feFs").addEventListener("input", e => (opt.size = +e.target.value));
    $q("#feCol").addEventListener("input", e => (opt.color = e.target.value));
    $q("#feBadge").addEventListener("change", e => (opt.badge = e.target.value));
    $q("#feBrush").addEventListener("input", e => (opt.brush = +e.target.value));
    $q("#feIns").addEventListener("click", insert); $q("#feSave").addEventListener("click", save);
    const c = $q("#feCv"); c.style.touchAction = "none";
    c.addEventListener("pointerdown", down); c.addEventListener("pointermove", move); c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
    if (!books().length) $q("#fgStat").textContent = "لم يتم رفع مجلد figs بعد";
  }
  function mode(on) {
    if (!root) return;
    const b = $q("#feIns"), sz = $q("#feSize"); if (!b) return;
    b.textContent = on ? "✅ اعتماد الرسمة في السؤال" : "✅ إدراج في السؤال";
    sz.parentNode.style.display = on ? "none" : "";
    $q("#fgPick").hidden = !on;
    if (on) closeEditor();
  }
  EM.studio.register("figs", { init, mode, edit: openEditor, show() { if (books().length && !all.length && view === "grid") showBook(); } });
})();
