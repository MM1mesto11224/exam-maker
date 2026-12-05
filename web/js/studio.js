/* محرر المعادلات والرسم: معادلات KaTeX (رياضيات/كيمياء/فيزياء) + عملية عمودية. يُدرج الناتج في السؤال كصورة */
"use strict";
window.EM = window.EM || {};

EM.studio = (function () {
  const $ = id => document.getElementById(id);
  const NS = "http://www.w3.org/2000/svg";
  const mods = {};            // وحدات التبويبات الأخرى (draw, chem)
  let built = false, tab = "eq";

  /* ---------- أدوات مشتركة ---------- */
  const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

  /* نص SVG ← صورة PNG بدقة مضاعفة (الحجم المنطقي w×h) */
  async function svgToPng(svgText, w, h, scale) {
    scale = scale || 2;
    const im = await loadImg("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgText));
    const c = document.createElement("canvas"); c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale);
    const g = c.getContext("2d"); g.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL("image/png");
  }

  /* إدراج صورة في حقل النص النشط (width بالبكسل المنطقي) */
  function insertPng(url, wLogical, extra, sc) {
    if (!EM.editor.hasActive()) { EM.toast("اضغط داخل نص سؤال أو فرع أولًا، ثم أعد فتح المحرر وأدرج", true); return false; }
    EM.editor.insertHTML("<img src='" + url + "' data-sc='" + (sc || 2).toFixed(3) + "' style='width:" + Math.round(wLogical) + "px;max-width:100%;vertical-align:middle;max-height:95mm;object-fit:contain' alt='" + (extra || "") + "'>&nbsp;");
    EM.toast("تم الإدراج في السؤال ✓");
    return true;
  }

  function download(url, name) {
    try { const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); EM.toast("تم تجهيز الصورة للتنزيل"); }
    catch (e) { EM.toast("تعذّر التنزيل على هذا الجهاز", true); }
  }

  /* ---------- المعادلات ---------- */
  const L = (tex, name) => [tex, name || ""];
  const PAL = {
    math: [
      ["الرموز والعلاقات والمجموعات", ["=", "\\neq", "<", ">", "\\leq", "\\geq", "\\approx", "\\equiv", "\\propto", "\\in", "\\notin", "\\subset", "\\not\\subset", "\\cup", "\\cap", "\\emptyset", "\\mathbb{N}", "\\mathbb{Z}", "\\mathbb{Q}", "\\mathbb{R}", "\\mathbb{C}", "\\forall", "\\exists", "\\therefore", "\\because", "\\infty", "\\Rightarrow", "\\Leftrightarrow", "\\to"]],
      ["العمليات والدوال والتفاضل", ["+", "-", "\\times", "\\div", "\\cdot", "\\pm", "\\mp", L("\\frac{a}{b}", "كسر"), L("\\sqrt{x}", "جذر"), L("\\sqrt[n]{x}", "جذر نوني"), "|x|", "x^2", "x^n", "x_n", "n!", "\\sum_{i=1}^{n}", "\\prod", "\\lim_{x\\to\\infty}", "\\int_a^b f(x)\\,dx", "\\int \\,dx", "f'(x)", "f''(x)", "\\frac{dy}{dx}", "\\log_a x", "\\ln x", "e^x", "f(x)", "g(x)", "f^{-1}(x)"]],
      ["المثلثات والهندسة والأشكال", ["\\triangle ABC", "\\angle ABC", "\\perp", "\\parallel", "\\overline{AB}", "\\overrightarrow{AB}", "\\widehat{AB}", "^\\circ", "\\sin x", "\\cos x", "\\tan x", "\\theta", "\\pi", "\\alpha", "\\beta", "\\gamma", "m(\\angle A)", "\\cong", "\\sim", "\\odot", "\\square ABCD"]],
      ["المتجهات والمصفوفات والأعداد المركبة", ["\\vec{v}", "\\|\\vec{v}\\|", "\\hat{i},\\hat{j},\\hat{k}", L("\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}", "مصفوفة 2×2"), L("\\begin{pmatrix}a&b&c\\\\d&e&f\\\\g&h&i\\end{pmatrix}", "مصفوفة 3×3"), "\\det(A)", "A^{-1}", "A^{T}", "z=a+bi", "\\bar{z}", "|z|", L("\\begin{cases}x+y=a\\\\x-y=b\\end{cases}", "جملة معادلتين")]],
      ["الإحصاء والاحتمال", ["\\mu", "\\sigma", "\\sigma^2", "\\bar{x}", "s", "s^2", "P(A)", "P(A|B)", "\\binom{n}{r}", "{}^{n}P_{r}", "{}^{n}C_{r}"]]
    ],
    chem: [
      ["أسهم وشروط التفاعل", [L("\\ce{->}", "ينتج"), L("\\ce{<=>}", "تفاعل عكوس"), L("\\ce{<->}", "رنين"), L("\\ce{->[\\Delta]}", "حرارة"), L("\\ce{->[Pt]}", "وسيط"), L("\\ce{->[H2SO4]}", "حمض"), L("\\ce{->[\\text{ضوء}]}", "ضوء"), L("\\ce{->[\\text{تحليل كهربائي}]}", "تحليل كهربائي"), "\\downarrow", "\\uparrow"]],
      ["حالات المادة والشحنات", ["\\text{(s)}", "\\text{(l)}", "\\text{(g)}", "\\text{(aq)}", L("\\ce{^+}", "+"), L("\\ce{^-}", "-"), L("\\ce{^2+}", "2+"), L("\\ce{^2-}", "2-"), L("\\ce{^3+}", "3+"), L("\\ce{^3-}", "3-")]],
      ["مركبات وأيونات شائعة", ["\\ce{H2O}", "\\ce{CO2}", "\\ce{O2}", "\\ce{H2}", "\\ce{N2}", "\\ce{NaCl}", "\\ce{HCl}", "\\ce{H2SO4}", "\\ce{HNO3}", "\\ce{NaOH}", "\\ce{Ca(OH)2}", "\\ce{CaCO3}", "\\ce{NH3}", "\\ce{CH4}", "\\ce{C6H12O6}", "\\ce{C2H5OH}", "\\ce{CH3COOH}", "\\ce{H2O2}", "\\ce{OH-}", "\\ce{SO4^2-}", "\\ce{NO3-}", "\\ce{CO3^2-}", "\\ce{NH4+}", "\\ce{H3O+}", "\\ce{Fe^3+}", "\\ce{Cu^2+}", "\\ce{Al^3+}"]],
      ["معادلات جاهزة", [L("\\ce{HCl + NaOH -> NaCl + H2O}", "تعادل"), L("\\ce{2H2 + O2 -> 2H2O}", "تكوين الماء"), L("\\ce{CaCO3 ->[\\Delta] CaO + CO2 ^}", "تفكك حراري"), L("\\ce{CH4 + 2O2 -> CO2 + 2H2O}", "احتراق الميثان"), L("\\ce{N2 + 3H2 <=> 2NH3}", "هابر"), L("\\ce{Zn + 2HCl -> ZnCl2 + H2 ^}", "زنك + حمض"), L("\\ce{AgNO3 + NaCl -> AgCl v + NaNO3}", "ترسيب"), L("\\ce{2Mg + O2 -> 2MgO}", "احتراق المغنيسيوم"), L("\\ce{CuSO4 + Fe -> FeSO4 + Cu}", "إزاحة"), L("\\ce{CH3COOH + C2H5OH <=> CH3COOC2H5 + H2O}", "أسترة"), L("\\ce{2H2O ->[\\text{كهرباء}] 2H2 ^ + O2 ^}", "تحليل الماء")]],
      ["قوانين كيميائية", [L("pH=-\\log[\\ce{H+}]", "pH"), L("K_c=\\frac{[C]^c[D]^d}{[A]^a[B]^b}", "ثابت الاتزان"), L("PV=nRT", "الغاز المثالي"), L("n=\\frac{m}{M}", "عدد المولات"), L("C=\\frac{n}{V}", "التركيز المولاري"), L("M_1V_1=M_2V_2", "التخفيف"), L("\\Delta H", "حرارة التفاعل"), L("\\Delta G=\\Delta H-T\\Delta S", "طاقة غيبس"), L("q=mc\\Delta T", "الحرارة"), L("\\%=\\frac{\\text{الجزء}}{\\text{الكل}}\\times100", "نسبة مئوية"), L("k=Ae^{-E_a/RT}", "أرهينيوس")]],
      ["رموز عامة", ["\\Delta", "\\rightleftharpoons", "\\longrightarrow", "^{\\circ}\\mathrm{C}", "\\mathrm{mol}", "\\mathrm{g/mol}", "\\mathrm{mol/L}", "\\mathrm{atm}", "\\mathrm{kJ/mol}", "\\mathrm{K}", "\\mathrm{L}", "\\mathrm{mL}"]]
    ],
    phys: [
      ["كميات ورموز", ["\\vec{F}", "\\vec{v}", "\\vec{a}", "\\Delta", "\\omega", "\\lambda", "\\rho", "\\mu", "\\tau", "\\Omega", "\\varepsilon", "\\Phi", "\\theta", "\\alpha", "\\beta", "\\gamma", "\\pi"]],
      ["الوحدات", ["\\mathrm{m/s}", "\\mathrm{m/s^2}", "\\mathrm{N}", "\\mathrm{J}", "\\mathrm{W}", "\\mathrm{Pa}", "\\mathrm{Hz}", "\\mathrm{V}", "\\mathrm{A}", "\\Omega", "\\mathrm{C}", "\\mathrm{T}", "\\mathrm{kg}", "\\mathrm{m}", "\\mathrm{s}", "^{\\circ}\\mathrm{C}", "\\mathrm{kg/m^3}"]],
      ["الميكانيك", [L("v=\\frac{d}{t}", "السرعة"), L("v=v_0+at", "السرعة المتسارعة"), L("x=v_0t+\\frac{1}{2}at^2", "الموضع"), L("v^2=v_0^2+2a\\Delta x", ""), L("F=ma", "نيوتن الثاني"), L("W=Fd\\cos\\theta", "الشغل"), L("KE=\\frac{1}{2}mv^2", "الطاقة الحركية"), L("PE=mgh", "طاقة الوضع"), L("P=\\frac{W}{t}", "القدرة"), L("p=mv", "كمية الحركة"), L("F=G\\frac{m_1m_2}{r^2}", "الجذب العام"), L("T=2\\pi\\sqrt{\\frac{l}{g}}", "البندول"), L("P=\\frac{F}{A}", "الضغط")]],
      ["الكهرباء والمغناطيسية", [L("V=IR", "أوم"), L("P=VI", "القدرة الكهربائية"), L("R=\\rho\\frac{L}{A}", "المقاومة"), L("R_{eq}=R_1+R_2", "توالي"), L("\\frac{1}{R_{eq}}=\\frac{1}{R_1}+\\frac{1}{R_2}", "توازي"), L("F=k\\frac{q_1q_2}{r^2}", "كولوم"), L("E=\\frac{F}{q}", "المجال الكهربائي"), L("C=\\frac{Q}{V}", "السعة"), L("\\varepsilon=-N\\frac{\\Delta\\Phi}{\\Delta t}", "فاراداي"), L("F=BIL\\sin\\theta", "قوة مغناطيسية")]],
      ["الضوء والموجات", [L("v=f\\lambda", "الموجة"), L("f=\\frac{1}{T}", "التردد"), L("n=\\frac{c}{v}", "معامل الانكسار"), L("n_1\\sin\\theta_1=n_2\\sin\\theta_2", "سنيل"), L("\\frac{1}{f}=\\frac{1}{d_o}+\\frac{1}{d_i}", "العدسات"), L("m=-\\frac{d_i}{d_o}", "التكبير")]],
      ["الحرارة والذرة", [L("Q=mc\\Delta T", "الحرارة"), L("Q=mL", "حرارة كامنة"), L("E=mc^2", "التكافؤ"), L("E=hf", "بلانك"), L("\\lambda=\\frac{h}{p}", "دي برولي"), "{}^{A}_{Z}X", L("N=N_0e^{-\\lambda t}", "الاضمحلال"), "\\alpha", "\\beta", "\\gamma"]]
    ]
  };
  const SUBJ = { math: "📐 الرياضيات", chem: "🧪 الكيمياء", phys: "⚡ الفيزياء" };
  let subj = "math", cat = 0, kt = null;

  const ktRender = (tex, el, big) => {
    try { katex.render(tex, el, { throwOnError: false, strict: "ignore", displayMode: false, trust: false, output: "html" }); }
    catch (e) { el.textContent = tex; }
  };

  function ensureKatexCss() {
    if ($("stKatexCss")) return;
    const s = document.createElement("style"); s.id = "stKatexCss"; s.textContent = EM.katexCss || ""; document.head.appendChild(s);
  }

  function renderPalette() {
    const cats = PAL[subj];
    $("stSubj").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.s === subj));
    const q = $("stSearch").value.trim().toLowerCase();
    let list;
    if (q) {
      $("stCats").innerHTML = "";
      list = [];
      Object.keys(PAL).forEach(k => PAL[k].forEach(c => c[1].forEach(it => { const t = Array.isArray(it) ? it : [it, ""]; if ((t[0] + " " + t[1]).toLowerCase().includes(q)) list.push(t); })));
    } else {
      $("stCats").innerHTML = cats.map((c, i) => "<button data-c='" + i + "' class='" + (i === cat ? "on" : "") + "'>" + EM.esc(c[0]) + "</button>").join("");
      list = cats[cat][1].map(it => Array.isArray(it) ? it : [it, ""]);
    }
    const box = $("stGrid"); box.innerHTML = "";
    list.forEach(t => {
      const b = document.createElement("button"); b.type = "button"; b.className = "stsym" + (t[0].length > 22 ? " wide" : "");
      b.title = t[1] || t[0]; ktRender(t[0], b); if (t[1]) { const s = document.createElement("small"); s.textContent = t[1]; b.appendChild(s); }
      b.addEventListener("click", () => putTex(t[0]));
      box.appendChild(b);
    });
  }

  function putTex(t) {
    const a = $("stTex"), s = a.selectionStart == null ? a.value.length : a.selectionStart, e = a.selectionEnd == null ? s : a.selectionEnd;
    a.value = a.value.slice(0, s) + t + a.value.slice(e);
    const p = s + t.length; a.focus(); try { a.setSelectionRange(p, p); } catch (x) {}
    preview();
  }

  function preview() {
    const v = $("stTex").value.trim(), box = $("stPrev");
    if (!v) { box.innerHTML = "<span class='hint'>ستظهر المعاينة هنا…</span>"; return; }
    ktRender(v, box);
  }

  /* معادلة ← صورة PNG */
  async function texPng(tex, fs) {
    ensureKatexCss();
    const box = document.createElement("div");
    box.style.cssText = "position:fixed;left:-9999px;top:0;white-space:nowrap;padding:4px;font-size:" + fs + "px;direction:ltr";
    document.body.appendChild(box);
    katex.render(tex, box, { throwOnError: true, strict: "ignore", output: "html" });
    try { await document.fonts.ready; } catch (e) {}
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const r = box.getBoundingClientRect(), w = Math.ceil(r.width) + 2, h = Math.ceil(r.height) + 2;
    const xml = new XMLSerializer().serializeToString(box.firstChild);
    box.remove();
    const svg = "<svg xmlns='" + NS + "' width='" + w + "' height='" + h + "'><foreignObject x='0' y='0' width='" + w + "' height='" + h + "'>" +
      "<div xmlns='http://www.w3.org/1999/xhtml' style='padding:4px;white-space:nowrap;direction:ltr;font-size:" + fs + "px'><style>" + (EM.katexCss || "").replace(/</g, "&lt;") + "</style>" + xml + "</div></foreignObject></svg>";
    return { url: await svgToPng(svg, w, h, 2), w, h };
  }

  async function insertEq() {
    const v = $("stTex").value.trim(); if (!v) return EM.toast("اكتب معادلة أولًا", true);
    if (!EM.editor.hasActive()) return EM.toast("اضغط داخل نص سؤال أو فرع أولًا، ثم أعد فتح المحرر وأدرج", true);
    try {
      const r = await texPng(v, +$("stFs").value);
      insertPng(r.url, r.w, v.replace(/'/g, ""));
    } catch (e) { EM.toast("المعادلة غير صحيحة، راجع المعاينة", true); }
  }

  /* ---------- العملية العمودية ---------- */
  function colSvg() {
    const op = $("stOp").value, show = $("stShow").checked;
    const raw = $("stNums").value.trim().split(/[\s,،]+/).filter(Boolean);
    const nums = raw.map(x => x.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)));
    if (nums.length < 2 || nums.some(n => !/^\d+(\.\d+)?$/.test(n))) return { err: "اكتب عددين على الأقل مفصولين بمسافة" };
    const CW = 22, RH = 34, font = "font:22px 'Courier New',monospace;fill:#111", cells = [];
    const T = (c, r, s, extra) => "<text x='" + (c * CW + CW / 2) + "' y='" + (r * RH + 24) + "' text-anchor='middle' style=\"" + font + (extra || "") + "\">" + s + "</text>";
    const line = (c1, c2, r) => "<line x1='" + (c1 * CW) + "' x2='" + (c2 * CW) + "' y1='" + (r * RH + 3) + "' y2='" + (r * RH + 3) + "' stroke='#111' stroke-width='2'/>";
    let body = "", cols = 0, rows = 0;
    if (op === "+" || op === "-") {
      const useNums = op === "-" ? nums.slice(0, 2) : nums;
      const dec = Math.max(...useNums.map(n => (n.split(".")[1] || "").length));
      const norm = useNums.map(n => { const [i, f = ""] = n.split("."); return i + (dec ? "." + f.padEnd(dec, "0") : ""); });
      const width = Math.max(...norm.map(n => n.length));
      let res;
      const toBig = s => BigInt(s.replace(".", ""));
      const sc = norm.map(toBig);
      let tot = op === "+" ? sc.reduce((a, b) => a + b, 0n) : sc[0] - sc[1];
      if (tot < 0n) return { err: "ناتج الطرح سالب: اكتب العدد الأكبر أولًا" };
      res = tot.toString(); if (dec) { res = res.padStart(dec + 1, "0"); res = res.slice(0, -dec) + "." + res.slice(-dec); }
      const W = Math.max(width, res.length); cols = W + 2; rows = norm.length + 2;
      norm.forEach((n, i) => {
        for (let k = 0; k < n.length; k++) body += T(cols - n.length + k, i, n[k]);
        if (i === norm.length - 1) body += T(0, i, op === "+" ? "+" : "−");
      });
      body += line(0, cols, norm.length);
      if (show) for (let k = 0; k < res.length; k++) body += T(cols - res.length + k, norm.length, res[k], ";fill:#0b57d0");
    } else if (op === "x") {
      if (nums.length !== 2 || nums.some(n => n.includes("."))) return { err: "الضرب: عددان صحيحان فقط" };
      const [a, b] = nums, prods = []; const bd = b.split("").reverse();
      bd.forEach((d, i) => prods.push((BigInt(a) * BigInt(d)).toString() + "0".repeat(i)));
      const res = (BigInt(a) * BigInt(b)).toString();
      const W = Math.max(a.length, b.length + 1, res.length, ...prods.map(p => p.length)); cols = W + 2; rows = 2 + (bd.length > 1 ? bd.length + 2 : 1);
      for (let k = 0; k < a.length; k++) body += T(cols - a.length + k, 0, a[k]);
      for (let k = 0; k < b.length; k++) body += T(cols - b.length + k, 1, b[k]);
      body += T(0, 1, "×") + line(0, cols, 2);
      if (show) {
        if (bd.length > 1) {
          prods.forEach((p, i) => { const s = p.replace(/0+$/, "") === "" ? "0" : p; for (let k = 0; k < p.length; k++) body += T(cols - p.length + k, 2 + i, k >= p.length - i && i ? "" : p[k], ";fill:#0b57d0"); });
          body += line(0, cols, 2 + bd.length);
          for (let k = 0; k < res.length; k++) body += T(cols - res.length + k, 2 + bd.length, res[k], ";fill:#0b57d0");
        } else for (let k = 0; k < res.length; k++) body += T(cols - res.length + k, 2, res[k], ";fill:#0b57d0");
      }
      rows = 3 + (bd.length > 1 ? bd.length : 0) + (bd.length > 1 ? 0 : 0);
    } else {
      if (nums.length !== 2 || nums.some(n => n.includes("."))) return { err: "القسمة: عددان صحيحان فقط (المقسوم ثم المقسوم عليه)" };
      const dv = nums[0], d = BigInt(nums[1]); if (d === 0n) return { err: "لا يمكن القسمة على صفر" };
      const digs = dv.split("").map(Number), steps = []; let rem = 0n, q = "";
      digs.forEach((x, i) => { const cur = rem * 10n + BigInt(x), qd = cur / d, sub = qd * d; rem = cur - sub; q += qd.toString(); steps.push({ i, sub, rem, qd }); });
      const dl = String(d).length; cols = dl + 2 + digs.length + 1;
      const x0 = dl + 1.5;   // بداية أعمدة المقسوم
      let rowsN = 1;
      // الصف 0: الخارج فوق المقسوم، الصف 1: المقسوم
      const qs = q.replace(/^0+(?=\d)/, "");
      if (show) for (let k = 0; k < qs.length; k++) body += T(x0 + digs.length - qs.length + k, 0, qs[k], ";fill:#0b57d0");
      for (let k = 0; k < digs.length; k++) body += T(x0 + k, 1, digs[k]);
      for (let k = 0; k < dl; k++) body += T(0.5 + k, 1, String(d)[k]);
      body += "<path d='M " + (dl + 0.6) * CW + " " + (RH + 3) + " V " + (RH * 2 - 29) + " H " + (x0 + digs.length) * CW + "' fill='none' stroke='#111' stroke-width='2'/>";
      let r = 2; const first = steps.findIndex(s => s.qd > 0n);
      const start = first < 0 ? digs.length - 1 : first;
      if (show) {
        for (let si = start; si < steps.length; si++) {
          const s = steps[si], ps = s.sub.toString();
          for (let k = 0; k < ps.length; k++) body += T(x0 + s.i - ps.length + 1 + k, r, ps[k]);
          body += line(x0 + s.i - Math.max(ps.length, 1) + 1 - 0.2, x0 + s.i + 1.2, r + 1) .replace("stroke-width='2'", "stroke-width='1.5'");
          r++;
          const rs = s.rem.toString() + (si + 1 < steps.length ? String(digs[si + 1]) : "");
          const endCol = si + 1 < steps.length ? s.i + 1 : s.i;
          for (let k = 0; k < rs.length; k++) body += T(x0 + endCol - rs.length + 1 + k, r, rs[k], si + 1 >= steps.length ? ";fill:#0b57d0" : "");
          if (si + 1 < steps.length) { /* السطر التالي يبدأ من هذا الصف */ }
          if (si + 1 < steps.length) r++;
        }
        rowsN = r + 1;
      } else rowsN = Math.max(4, digs.length * 2);
      rows = rowsN + 1;
    }
    const w = cols * CW + 10, h = rows * RH + 10;
    return { svg: "<svg xmlns='" + NS + "' width='" + w + "' height='" + h + "' viewBox='-5 -5 " + w + " " + h + "'>" + body + "</svg>", w, h };
  }

  let colCur = null;
  function colPreview() {
    const r = colSvg(), box = $("stColPrev");
    if (r.err) { box.innerHTML = "<span class='hint'>" + EM.esc(r.err) + "</span>"; colCur = null; return; }
    colCur = r; box.innerHTML = r.svg;
  }
  async function colInsert() {
    colPreview(); if (!colCur) return EM.toast("أدخل أعدادًا صحيحة", true);
    insertPng(await svgToPng(colCur.svg, colCur.w, colCur.h, 2), colCur.w * 0.8, "عملية عمودية");
  }

  /* ---------- واجهة النافذة ---------- */
  function build() {
    if (built) return; built = true;
    ensureKatexCss();
    const m = document.createElement("div"); m.id = "studio"; m.className = "studio"; m.hidden = true;
    m.innerHTML =
      "<div class='st-box'>" +
      "<div class='st-top'><div class='st-tabs' id='stTabs'>" +
      "<button data-t='eq'>✏️ محرر المعادلات</button><button data-t='draw'>🎨 الرسم الهندسي والفيزيائي</button><button data-t='chem'>🧪 رسم كيميائي</button><button data-t='maps'>🗺️ خرائط</button><button data-t='col'>🧮 عملية عمودية</button><button data-t='figs'>📚 مكتبة الرسومات</button></div>" +
      "<button class='st-x' id='stClose' aria-label='إغلاق'>✕</button></div>" +
      "<div class='st-body'>" +
      /* معادلات */
      "<div class='st-pane' data-p='eq'>" +
      "<div class='st-two'><div><label>✏️ محرر KaTeX:</label><textarea id='stTex' dir='ltr' rows='6' placeholder='اكتب معادلة هنا مثل: \\frac{x^2+1}{2x-3}'></textarea></div>" +
      "<div><label>👁 المعاينة الحية:</label><div class='st-prev' id='stPrev'></div></div></div>" +
      "<div class='st-act'><label>حجم الخط <select id='stFs'><option>16</option><option selected>20</option><option>24</option><option>30</option></select></label>" +
      "<button class='btn' id='stEqClear'>مسح</button><button class='btn primary' id='stEqIns'>✅ إدراج في السؤال</button></div>" +
      "<details class='st-fold' id='stPalFold'><summary>🔣 لوحة الرموز والمعادلات الجاهزة (اضغط للفتح/الطي)</summary>" + "<div class='st-row'><div class='st-subj' id='stSubj'>" + Object.keys(SUBJ).map(k => "<button data-s='" + k + "'>" + SUBJ[k] + "</button>").join("") + "</div>" +
      "<input id='stSearch' class='st-search' placeholder='🔍 بحث سريع عن رمز أو معادلة…'></div>" +
      "<div class='st-cats' id='stCats'></div><div class='st-grid' id='stGrid'></div>" + "</details></div>" +
/* رسم */ "<div class='st-pane' data-p='draw' hidden id='stDraw'></div>" +
      "<div class='st-pane' data-p='figs' hidden id='stFigs'></div>" +
      "<div class='st-pane' data-p='chem' hidden id='stChem'></div>" +
      "<div class='st-pane' data-p='maps' hidden id='stMaps'></div>" +
      /* عملية عمودية */
      "<div class='st-pane' data-p='col' hidden>" +
      "<div class='st-row wrap'><label>العملية <select id='stOp'><option value='+'>جمع +</option><option value='-'>طرح −</option><option value='x'>ضرب ×</option><option value='/'>قسمة ÷</option></select></label>" +
      "<label class='grow'>الأعداد (مفصولة بمسافة) <input id='stNums' dir='ltr' value='4528 3769'></label>" +
      "<label class='chk'><input type='checkbox' id='stShow' checked> إظهار الناتج والحل</label></div>" +
      "<div class='hint'>للجمع يمكن كتابة أكثر من عددين. في القسمة: المقسوم ثم المقسوم عليه. أزل علامة إظهار الناتج للحصول على ورقة فارغة للطالب.</div>" +
      "<div class='st-prev big' id='stColPrev'></div><div class='st-act'><button class='btn primary' id='stColIns'>✅ إدراج في السؤال</button></div></div>" +
      "</div></div>";
    document.body.appendChild(m);
    try { if (Math.min(window.innerWidth, window.innerHeight) > 700) m.querySelector("#stPalFold").open = true; } catch (e) {}

    $("stClose").addEventListener("click", close);
    m.addEventListener("mousedown", e => { if (e.target === m) close(); });
    $("stTabs").querySelectorAll("button").forEach(b => b.addEventListener("click", () => setTab(b.dataset.t)));
    $("stSubj").querySelectorAll("button").forEach(b => b.addEventListener("click", () => { subj = b.dataset.s; cat = 0; $("stSearch").value = ""; renderPalette(); }));
    $("stCats").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { cat = +b.dataset.c; renderPalette(); } });
    $("stSearch").addEventListener("input", renderPalette);
    $("stTex").addEventListener("input", preview);
    $("stEqClear").addEventListener("click", () => { $("stTex").value = ""; preview(); });
    $("stEqIns").addEventListener("click", insertEq);
    ["stOp", "stNums", "stShow"].forEach(id => $(id).addEventListener("input", colPreview));
    $("stColIns").addEventListener("click", colInsert);
    Object.keys(mods).forEach(k => mods[k].init($({ draw: "stDraw", chem: "stChem", figs: "stFigs", maps: "stMaps" }[k])));
    renderPalette(); preview(); colPreview();
  }

  function setTab(t) {
    tab = t;
    $("stTabs").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.t === t));
    document.querySelectorAll("#studio .st-pane").forEach(p => (p.hidden = p.dataset.p !== t));
    if (mods[t] && mods[t].show) mods[t].show();
  }

  const api = {};
  function open(t) { build(); $("studio").hidden = false; document.body.classList.add("st-open"); setTab(t || tab); }
  function close() { api.pickCb = null; if ($("studio")) $("studio").hidden = true; document.body.classList.remove("st-open"); if (mods.figs && mods.figs.mode) mods.figs.mode(false); }
  /* وضع الاختيار: يفتح مكتبة الرسومات، وعند «اعتماد» يُمرَّر ناتج الرسمة (JPEG) إلى cb بدل الإدراج في نص السؤال */
  function pick(cb, src) {
    open("figs"); api.pickCb = cb;
    if (mods.figs && mods.figs.mode) mods.figs.mode(true);
    if (src && mods.figs && mods.figs.edit) mods.figs.edit(src, "");
  }
  function register(name, mod) { mods[name] = mod; }

  function init() {
    const b = $("tbStudio"); if (!b) return;
    b.addEventListener("mousedown", e => e.preventDefault());
    b.addEventListener("click", () => open());
  }

  return Object.assign(api, { init, open, close, pick, register, svgToPng, insertPng, download, NS, $ });
})();
