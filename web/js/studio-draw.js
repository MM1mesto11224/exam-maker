/* الرسم الهندسي والفيزيائي: أدوات رسم حر + أشكال جاهزة (هندسة، رياضيات، فيزياء) */
"use strict";
(function () {
  const S = EM.studio, NS = S.NS, VW = 640, VH = (Math.min(window.innerWidth, window.innerHeight) < 700 ? 640 : 400);   /* على الجوال مساحة رسم أطول */
  let root, svg, layer, gridG, ui, hist = [], redo = [], sel = null;
  const st = { tool: "sel", color: "#111111", w: 2, dash: "", fill: "none", snap: true, grid: true, text: "A" };

  const $q = s => root.querySelector(s);
  const mk = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a || {}) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const sn = v => (st.snap ? Math.round(v / 20) * 20 : v);

  /* ---------- الأشكال الجاهزة (مركزها 0,0) ---------- */
  const P = (pts, extra) => "<polygon points='" + pts + "' " + (extra || "") + "/>";
  const Ln = (x1, y1, x2, y2, e) => "<line x1='" + x1 + "' y1='" + y1 + "' x2='" + x2 + "' y2='" + y2 + "' " + (e || "") + "/>";
  const Tx = (x, y, s, sz) => "<text x='" + x + "' y='" + y + "' font-size='" + (sz || 16) + "' font-family='Arial,sans-serif' text-anchor='middle' fill='currentColor' stroke='none'>" + s + "</text>";
  const Ci = (x, y, r, e) => "<circle cx='" + x + "' cy='" + y + "' r='" + r + "' " + (e || "") + "/>";
  const Pa = (d, e) => "<path d='" + d + "' " + (e || "") + "/>";
  const dot = (x, y) => Ci(x, y, 3, "fill='currentColor'");
  const arrowH = (x, y, ang, s) => { s = s || 9; const a1 = ang + 2.7, a2 = ang - 2.7; return "<polygon fill='currentColor' points='" + x + "," + y + " " + (x + s * Math.cos(a1)) + "," + (y + s * Math.sin(a1)) + " " + (x + s * Math.cos(a2)) + "," + (y + s * Math.sin(a2)) + "'/>"; };
  const arr = (x1, y1, x2, y2) => Ln(x1, y1, x2, y2) + arrowH(x2, y2, Math.atan2(y2 - y1, x2 - x1));
  const rightMark = (x, y, dx, dy, s) => { s = s || 10; return "<polyline points='" + (x + dx * s) + "," + y + " " + (x + dx * s) + "," + (y + dy * s) + " " + x + "," + (y + dy * s) + "'/>"; };
  const zig = (x1, x2, y, n, amp) => { let d = "M " + x1 + " " + y, w = (x2 - x1) / n; for (let i = 0; i < n; i++) d += " L " + (x1 + w * (i + .5)) + " " + (y + (i % 2 ? amp : -amp)) + " L " + (x1 + w * (i + 1)) + " " + y; return Pa(d); };

  const SH = {
    geo: ["📐 أشكال هندسية", [
      ["مثلث قائم", () => P("-50,40 -50,-40 50,40") + rightMark(-50, 40, 1, -1, 12)],
      ["مثلث متساوي الأضلاع", () => P("0,-46 -52,44 52,44")],
      ["مثلث متساوي الساقين", () => P("0,-50 -36,44 36,44") + Ln(-4, -22, 4, -22) ],
      ["مثلث مختلف الأضلاع", () => P("-56,42 44,42 20,-44")],
      ["مثلث منفرج", () => P("-60,40 36,40 -34,-30")],
      ["مثلث بارتفاع", () => P("-56,42 56,42 20,-44") + Ln(20, -44, 20, 42, "stroke-dasharray='4 4'") + rightMark(20, 42, -1, -1, 9)],
      ["مثلثان متشابهان", () => P("-70,30 -20,30 -45,-10") + P("0,40 90,40 45,-30")],
      ["مربع", () => P("-40,-40 40,-40 40,40 -40,40")],
      ["مستطيل", () => P("-60,-35 60,-35 60,35 -60,35")],
      ["متوازي أضلاع", () => P("-60,35 30,35 60,-35 -30,-35")],
      ["معين", () => P("0,-50 40,0 0,50 -40,0")],
      ["شبه منحرف", () => P("-60,35 60,35 30,-35 -30,-35")],
      ["دالة (طائرة ورقية)", () => P("0,-55 40,-10 0,50 -40,-10")],
      ["مضلع خماسي", () => P("0,-48 46,-15 28,40 -28,40 -46,-15")],
      ["مضلع سداسي", () => P("-25,-44 25,-44 50,0 25,44 -25,44 -50,0")],
      ["دائرة", () => Ci(0, 0, 45)],
      ["دائرة ومركزها", () => Ci(0, 0, 45) + dot(0, 0) + Tx(10, -6, "O")],
      ["دائرة وقطرها", () => Ci(0, 0, 45) + Ln(-45, 0, 45, 0) + dot(0, 0)],
      ["دائرة ونصف قطر", () => Ci(0, 0, 45) + Ln(0, 0, 32, -32) + dot(0, 0)],
      ["نصف دائرة", () => Pa("M -50 20 A 50 50 0 0 1 50 20 Z")],
      ["ربع دائرة", () => Pa("M -40 40 L -40 -40 A 80 80 0 0 1 40 40 Z")],
      ["قطاع دائري", () => Pa("M 0 0 L 45 0 A 45 45 0 0 0 14 -43 Z")],
      ["وتر في دائرة", () => Ci(0, 0, 45) + Ln(-38, -24, 38, -24) + dot(-38, -24) + dot(38, -24)],
      ["مماس لدائرة", () => Ci(0, 0, 40) + Ln(-70, 40, 70, 40) + dot(0, 40) + Ln(0, 0, 0, 40, "stroke-dasharray='4 4'")],
      ["دائرة محاطة بمثلث", () => P("0,-60 -70,50 70,50") + Ci(0, 14, 30)],
      ["مثلث داخل دائرة", () => Ci(0, 0, 46) + P("0,-46 -40,23 40,23")]
    ]],
    ang: ["∠ زوايا وخطوط", [
      ["زاوية قائمة", () => Ln(-40, 30, 40, 30) + Ln(-40, 30, -40, -40) + rightMark(-40, 30, 1, -1, 14)],
      ["زاوية حادة", () => Ln(-45, 30, 45, 30) + Ln(-45, 30, 25, -20) + Pa("M -20 30 A 25 25 0 0 0 -27 13")],
      ["زاوية منفرجة", () => Ln(-10, 30, 50, 30) + Ln(-10, 30, -50, -20) + Pa("M 10 30 A 20 20 0 0 0 -22 14")],
      ["زاوية مستقيمة", () => Ln(-55, 0, 55, 0) + Pa("M 22 0 A 22 22 0 0 0 -22 0") + dot(0, 0)],
      ["زاويتان متتامتان", () => Ln(-40, 35, 40, 35) + Ln(-40, 35, -40, -40) + Ln(-40, 35, 25, -25)],
      ["زاويتان متقابلتان بالرأس", () => Ln(-50, -35, 50, 35) + Ln(-50, 35, 50, -35)],
      ["مستقيمان متوازيان وقاطع", () => Ln(-60, -18, 60, -18) + Ln(-60, 22, 60, 22) + Ln(-30, 50, 25, -50)],
      ["مستقيمان متعامدان", () => Ln(-50, 0, 50, 0) + Ln(0, -45, 0, 45) + "<polyline points='0,-12 12,-12 12,0'/>"],
      ["قطعة مستقيمة AB", () => Ln(-50, 0, 50, 0) + dot(-50, 0) + dot(50, 0) + Tx(-50, 20, "A") + Tx(50, 20, "B")],
      ["شعاع", () => Ln(-50, 0, 50, 0) + arrowH(55, 0, 0) + dot(-50, 0)],
      ["مستقيم", () => Ln(-55, 0, 55, 0) + arrowH(58, 0, 0) + arrowH(-58, 0, Math.PI)],
      ["منصف زاوية", () => Ln(-45, 30, 45, 30) + Ln(-45, 30, 25, -35) + Ln(-45, 30, 35, -8, "stroke-dasharray='4 4'")]
    ]],
    mth: ["➕ رياضيات", [
      ["مستوى إحداثي", () => Ln(-70, 0, 70, 0) + Ln(0, 60, 0, -60) + arrowH(72, 0, 0) + arrowH(0, -62, -Math.PI / 2) + Tx(80, 14, "x") + Tx(10, -62, "y") + Tx(-8, 14, "O") + [-40, -20, 20, 40].map(i => Ln(i, -3, i, 3) + Ln(-3, i * .8, 3, i * .8)).join("")],
      ["خط الأعداد", () => Ln(-90, 0, 90, 0) + arrowH(94, 0, 0) + arrowH(-94, 0, Math.PI) + [-80, -60, -40, -20, 0, 20, 40, 60, 80].map((x, i) => Ln(x, -5, x, 5) + Tx(x, 20, i - 4, 12)).join("")],
      ["مكعب", () => P("-35,-15 25,-15 25,45 -35,45") + P("-35,-15 -10,-40 50,-40 25,-15") + P("25,-15 50,-40 50,20 25,45") + Ln(-10, -40, -10, 20, "stroke-dasharray='4 4'") + Ln(-10, 20, -35, 45, "stroke-dasharray='4 4'") + Ln(-10, 20, 50, 20, "stroke-dasharray='4 4'")],
      ["أسطوانة", () => "<ellipse cx='0' cy='-38' rx='38' ry='12'/>" + Pa("M -38 -38 V 38 A 38 12 0 0 0 38 38 V -38") + Pa("M -38 38 A 38 12 0 0 1 38 38", "stroke-dasharray='4 4'")],
      ["مخروط", () => "<ellipse cx='0' cy='38' rx='40' ry='12'/>" + Ln(-40, 38, 0, -50) + Ln(40, 38, 0, -50) + Ln(0, -50, 0, 38, "stroke-dasharray='4 4'")],
      ["هرم", () => P("-45,30 25,30 50,5 -20,5") .replace("<polygon", "<polygon fill='none'") + Ln(0, -50, -45, 30) + Ln(0, -50, 25, 30) + Ln(0, -50, 50, 5) + Ln(0, -50, -20, 5, "stroke-dasharray='4 4'")],
      ["كرة", () => Ci(0, 0, 45) + "<ellipse cx='0' cy='0' rx='45' ry='13' stroke-dasharray='4 4'/>"],
      ["متوازي مستطيلات", () => P("-50,-10 30,-10 30,40 -50,40") + P("-50,-10 -25,-35 55,-35 30,-10") + P("30,-10 55,-35 55,15 30,40")],
      ["منشور ثلاثي", () => P("-45,30 5,30 -20,-10") + Ln(-45, 30, 15, 15) + Ln(5, 30, 55, 15) + Ln(-20, -10, 40, -25) + Ln(15, 15, 55, 15) + Ln(15, 15, 40, -25) + Ln(55, 15, 40, -25)],
      ["شبكة تربيعية", () => { let s = ""; for (let i = -60; i <= 60; i += 20) s += Ln(i, -60, i, 60, "stroke-width='.8' stroke='#999'") + Ln(-60, i, 60, i, "stroke-width='.8' stroke='#999'"); return s; }],
      ["رسم أعمدة بياني", () => Ln(-60, 50, 60, 50) + Ln(-60, 50, -60, -50) + P("-48,50 -48,10 -32,10 -32,50") + P("-22,50 -22,-20 -6,-20 -6,50") + P("4,50 4,-5 20,-5 20,50") + P("30,50 30,-40 46,-40 46,50")],
      ["دائرة نسبية (قطاعات)", () => Ci(0, 0, 48) + Ln(0, 0, 48, 0) + Ln(0, 0, -24, -41.5) + Ln(0, 0, -30, 37)]
    ]],
    phy: ["⚡ فيزياء: كهرباء", [
      ["مقاومة", () => Ln(-60, 0, -40, 0) + zig(-40, 40, 0, 6, 12) + Ln(40, 0, 60, 0)],
      ["مقاومة متغيرة", () => Ln(-60, 0, -40, 0) + zig(-40, 40, 0, 6, 12) + Ln(40, 0, 60, 0) + arr(-30, 30, 30, -20)],
      ["بطارية", () => Ln(-60, 0, -8, 0) + Ln(-8, -22, -8, 22) + Ln(8, -12, 8, 12, "stroke-width='4'") + Ln(8, 0, 60, 0) + Tx(-20, -26, "+", 16)],
      ["مصدر تيار متردد", () => Ci(0, 0, 25) + Pa("M -14 0 Q -7 -16 0 0 T 14 0") + Ln(-60, 0, -25, 0) + Ln(25, 0, 60, 0)],
      ["مصباح", () => Ln(-60, 0, -22, 0) + Ci(0, 0, 22) + Ln(-15, -15, 15, 15) + Ln(15, -15, -15, 15) + Ln(22, 0, 60, 0)],
      ["مفتاح مفتوح", () => Ln(-60, 0, -25, 0) + Ci(-25, 0, 3, "fill='currentColor'") + Ln(-25, 0, 20, -28) + Ci(30, 0, 3, "fill='currentColor'") + Ln(30, 0, 60, 0)],
      ["مفتاح مغلق", () => Ln(-60, 0, -25, 0) + Ci(-25, 0, 3, "fill='currentColor'") + Ln(-25, 0, 30, 0) + Ci(30, 0, 3, "fill='currentColor'") + Ln(30, 0, 60, 0)],
      ["أمبيرمتر", () => Ln(-60, 0, -22, 0) + Ci(0, 0, 22) + Tx(0, 6, "A", 20) + Ln(22, 0, 60, 0)],
      ["فولتمتر", () => Ln(-60, 0, -22, 0) + Ci(0, 0, 22) + Tx(0, 6, "V", 20) + Ln(22, 0, 60, 0)],
      ["مكثف", () => Ln(-60, 0, -8, 0) + Ln(-8, -22, -8, 22) + Ln(8, -22, 8, 22) + Ln(8, 0, 60, 0)],
      ["مجموعة (ملف)", () => Ln(-60, 0, -40, 0) + "<path d='M -40 0 c 0 -22 20 -22 20 0 c 0 -22 20 -22 20 0 c 0 -22 20 -22 20 0 c 0 -22 20 -22 20 0'/>" + Ln(40, 0, 60, 0)],
      ["أرضي", () => Ln(0, -30, 0, 0) + Ln(-26, 0, 26, 0) + Ln(-17, 9, 17, 9) + Ln(-8, 18, 8, 18)],
      ["دارة بسيطة", () => "<polyline points='-60,-30 60,-30 60,30 -60,30 -60,-30' fill='none'/>" + Ln(-72, -10, -48, -10, "stroke-width='3'") .replace("stroke-width='3'", "stroke-width='3'") + Ln(-66, 4, -54, 4) ],
      ["مقاومتان على التوالي", () => Ln(-90, 0, -70, 0) + zig(-70, -20, 0, 5, 10) + Ln(-20, 0, 20, 0) + zig(20, 70, 0, 5, 10) + Ln(70, 0, 90, 0) + Tx(-45, -22, "R₁") + Tx(45, -22, "R₂")],
      ["مقاومتان على التوازي", () => Ln(-60, 0, -40, 0) + Ln(-40, -26, -40, 26) + Ln(-40, -26, -20, -26) + zig(-20, 20, -26, 4, 8) + Ln(20, -26, 40, -26) + Ln(-40, 26, -20, 26) + zig(-20, 20, 26, 4, 8) + Ln(20, 26, 40, 26) + Ln(40, -26, 40, 26) + Ln(40, 0, 60, 0) + Tx(0, -40, "R₁") + Tx(0, 52, "R₂")],
      ["مغناطيس", () => P("-50,-16 0,-16 0,16 -50,16", "fill='#e0e0e0'") + P("0,-16 50,-16 50,16 0,16", "fill='#9ec9ff'") + Tx(-25, 6, "N", 18) + Tx(25, 6, "S", 18)]
    ]],
    phm: ["🏹 فيزياء: ميكانيك وضوء", [
      ["سهم قوة", () => arr(-50, 0, 50, 0) + Tx(0, -12, "F", 18)],
      ["سهم سرعة", () => arr(-50, 0, 50, 0) + Tx(0, -12, "v", 18)],
      ["جسم على سطح", () => P("-30,-30 30,-30 30,0 -30,0", "fill='#eee'") + Ln(-70, 0, 70, 0) + arr(0, 0, 0, -58) + arr(0, -15, 0, 45) + Tx(14, -50, "N", 14) + Tx(14, 40, "W", 14)],
      ["مستوى مائل", () => P("-60,40 60,40 60,-30", "fill='none'") + P("10,2 34,-8 44,16 20,26", "fill='#eee'") + Pa("M -26 40 A 25 25 0 0 0 -35 28") + Tx(-20, 34, "θ", 12)],
      ["نابض", () => Ln(-70, 0, -50, 0) + zig(-50, 40, 0, 9, 14) + Ln(40, 0, 60, 0) + P("60,-20 80,-20 80,20 60,20") + Ln(-72, -24, -72, 24, "stroke-width='4'")],
      ["بكرة وثقل", () => Ln(-60, -48, 60, -48) + Ci(0, -20, 22) + dot(0, -20) + Ln(-22, -20, -22, 30) + Ln(22, -20, 22, 20) + P("12,20 32,20 32,44 12,44", "fill='#eee'") + P("-34,30 -10,30 -10,50 -34,50", "fill='#eee'") + Ln(0, -48, 0, -42)],
      ["بندول", () => Ln(-50, -50, 50, -50) + Ln(0, -50, 30, 30) + Ci(30, 38, 10, "fill='#ddd'") + Ln(0, -50, 0, 38, "stroke-dasharray='4 4'")],
      ["عدسة محدبة", () => Ln(-90, 0, 90, 0) + Pa("M 0 -55 Q 22 0 0 55 Q -22 0 0 -55") + arrowH(0, -55, -Math.PI / 2) + arrowH(0, 55, Math.PI / 2) + dot(-45, 0) + dot(45, 0) + Tx(-45, 18, "F") + Tx(45, 18, "F")],
      ["عدسة مقعرة", () => Ln(-90, 0, 90, 0) + Pa("M -14 -55 Q 0 0 -14 55 L 14 55 Q 0 0 14 -55 Z", "fill='none'") + dot(-45, 0) + dot(45, 0) + Tx(-45, 18, "F") + Tx(45, 18, "F")],
      ["مرآة مقعرة", () => Ln(-90, 0, 90, 0) + Pa("M 30 -55 Q -5 0 30 55") + Ln(30, -55, 42, -62) .replace(/.*/, "") + dot(-30, 0) + dot(-60, 0) + Tx(-30, 18, "F") + Tx(-60, 18, "C")],
      ["مرآة مستوية", () => Ln(0, -55, 0, 55, "stroke-width='3'") + [-45, -30, -15, 0, 15, 30, 45].map(y => Ln(0, y, 8, y + 8, "stroke-width='1'")).join("")],
      ["شعاع ضوئي", () => Ln(-60, 0, 60, 0) + arrowH(20, 0, 0)],
      ["انكسار الضوء", () => Ln(-70, 0, 70, 0, "stroke-dasharray='6 4' stroke-width='1.5'") + Ln(0, -60, 0, 60, "stroke-dasharray='3 3' stroke-width='1'") + Ln(-45, -50, 0, 0) + Ln(0, 0, 28, 50) + arrowH(-22, -25, Math.atan2(50, 45)) + arrowH(14, 25, Math.atan2(50, 28))],
      ["انعكاس الضوء", () => Ln(-70, 0, 70, 0, "stroke-width='3'") + Ln(0, -60, 0, 0, "stroke-dasharray='3 3' stroke-width='1'") + Ln(-45, -50, 0, 0) + Ln(0, 0, 45, -50) + arrowH(-22, -25, Math.atan2(50, 45)) + arrowH(22, -25, Math.atan2(-50, 45))],
      ["موشور", () => P("-30,40 30,40 0,-30") + Ln(-70, 10, -15, 5) + Ln(-15, 5, 15, 10) + Ln(15, 10, 70, 38)],
      ["موجة جيبية", () => Pa("M -80 0 C -60 -40 -40 -40 -20 0 S 20 40 40 0 S 80 -40 80 0", "fill='none'") + Ln(-85, 0, 85, 0, "stroke-width='.8' stroke-dasharray='3 3'") + Tx(-60, -44, "λ", 14)],
      ["مقياس حرارة", () => Pa("M -6 -55 A 6 6 0 0 1 6 -55 V 20 A 14 14 0 1 1 -6 20 Z") + Ci(0, 34, 8, "fill='#e33' stroke='none'") + Ln(0, 34, 0, -20, "stroke='#e33' stroke-width='4'")]
    ]]
  };

  /* ---------- لوحة الرسم ---------- */
  function pt(e) { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) * VW / r.width, (e.clientY - r.top) * VH / r.height]; }

  function pushHist() { hist.push(layer.innerHTML); if (hist.length > 60) hist.shift(); redo = []; }
  function undo() { if (!hist.length) return; redo.push(layer.innerHTML); layer.innerHTML = hist.pop(); clearSel(); }
  function redoF() { if (!redo.length) return; hist.push(layer.innerHTML); layer.innerHTML = redo.pop(); clearSel(); }
  function clearAll() { pushHist(); layer.innerHTML = ""; clearSel(); }

  function styleAttrs(fill) {
    return { stroke: st.color, "stroke-width": st.w, fill: fill || "none", "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": st.dash || "none" };
  }
  const gOf = () => mk("g", { "data-tx": 0, "data-ty": 0, "data-r": 0, "data-s": 1, color: st.color }, layer);
  function applyTf(g) {
    const bb = g.getBBox(), cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
    g.setAttribute("transform", "translate(" + g.dataset.tx + " " + g.dataset.ty + ") translate(" + cx + " " + cy + ") rotate(" + g.dataset.r + ") scale(" + g.dataset.s + ") translate(" + -cx + " " + -cy + ")");
  }
  function drawSel() {
    ui.innerHTML = "";
    if (!sel || !sel.parentNode) return;
    const r = sel.getBoundingClientRect(), s = svg.getBoundingClientRect();
    mk("rect", { x: (r.left - s.left) * VW / s.width - 4, y: (r.top - s.top) * VH / s.height - 4, width: r.width * VW / s.width + 8, height: r.height * VH / s.height + 8, fill: "none", stroke: "#0b57d0", "stroke-dasharray": "5 4", "stroke-width": 1.2 }, ui);
  }
  function clearSel() { sel = null; ui.innerHTML = ""; }
  const topEl = t => { while (t && t.parentNode !== layer) t = t.parentNode; return t && t.parentNode === layer ? t : null; };

  function addShape(inner) {
    pushHist();
    const g = gOf(); g.setAttribute("data-tx", VW / 2 + 0); g.setAttribute("data-ty", VH / 2);
    const gi = mk("g", styleAttrs(st.fill !== "none" ? st.fill : "none"), g); gi.innerHTML = inner;
    gi.querySelectorAll("polygon,path,circle,ellipse").forEach(e => { if (st.fill === "none" && !e.getAttribute("fill")) e.setAttribute("fill", "none"); });
    gi.querySelectorAll("[fill='currentColor']").forEach(e => e.setAttribute("fill", st.color));
    gi.querySelectorAll("text").forEach(e => e.setAttribute("fill", st.color));
    gi.setAttribute("color", st.color);
    g.dataset.tx = VW / 2; g.dataset.ty = VH / 2; applyTf(g); sel = g; drawSel();
  }

  /* أدوات الرسم الحر */
  let drag = null;
  function down(e) {
    svg.setPointerCapture && svg.setPointerCapture(e.pointerId);
    let [x, y] = pt(e); const t = st.tool;
    if (t === "sel") {
      const el = topEl(e.target); sel = el; drawSel();
      if (el) { pushHist(); drag = { k: "move", el, x, y, tx: +el.dataset.tx, ty: +el.dataset.ty }; }
      return;
    }
    if (t === "era") { const el = topEl(e.target); if (el) { pushHist(); el.remove(); } drag = { k: "era" }; return; }
    if (t === "text") {
      const v = ($q("#sdTxt").value || "").trim(); if (!v) return EM.toast("اكتب النص في الخانة أولًا", true);
      pushHist(); const g = gOf(); const tt = mk("text", { x: sn(x), y: sn(y), "font-size": +$q("#sdFs").value, "font-family": "Arial,sans-serif", fill: st.color, "text-anchor": "middle" }, g); tt.textContent = v;
      if (/^[؀-ۿ]/.test(v)) tt.setAttribute("direction", "rtl"); sel = g; drawSel(); return;
    }
    if (t === "rmark") { pushHist(); const g = gOf(); mk("polyline", Object.assign(styleAttrs(), { points: (sn(x) + 14) + "," + sn(y) + " " + (sn(x) + 14) + "," + (sn(y) - 14) + " " + sn(x) + "," + (sn(y) - 14) }), g); return; }
    x = sn(x); y = sn(y);
    pushHist(); const g = gOf(); drag = { k: "draw", t, g, x0: x, y0: y, pts: [[x, y]] };
    if (t === "pen") drag.el = mk("path", styleAttrs(), g);
  }

  function move(e) {
    if (!drag) return;
    let [x, y] = pt(e);
    if (drag.k === "move") { drag.el.dataset.tx = drag.tx + (x - drag.x); drag.el.dataset.ty = drag.ty + (y - drag.y); applyTf(drag.el); drawSel(); return; }
    if (drag.k === "era") { const el = topEl(document.elementFromPoint(e.clientX, e.clientY)); if (el) el.remove(); return; }
    const { t, g, x0, y0 } = drag;
    if (t === "pen") { drag.pts.push([x, y]); drag.el.setAttribute("d", "M " + drag.pts.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L ")); return; }
    x = sn(x); y = sn(y);
    if (e.shiftKey || ["line", "arrow", "darrow", "seg"].includes(t)) { /* مع Shift: زوايا 15° */ if (e.shiftKey) { const a = Math.round(Math.atan2(y - y0, x - x0) / (Math.PI / 12)) * Math.PI / 12, d = Math.hypot(x - x0, y - y0); x = x0 + d * Math.cos(a); y = y0 + d * Math.sin(a); } }
    g.innerHTML = "";
    const A = styleAttrs(), F = styleAttrs(st.fill);
    if (t === "line" || t === "arrow" || t === "darrow" || t === "seg") {
      mk("line", Object.assign({ x1: x0, y1: y0, x2: x, y2: y }, A), g);
      const ang = Math.atan2(y - y0, x - x0), hs = 8 + st.w * 1.5;
      const head = (px, py, a) => mk("polygon", { points: px + "," + py + " " + (px + hs * Math.cos(a + 2.7)) + "," + (py + hs * Math.sin(a + 2.7)) + " " + (px + hs * Math.cos(a - 2.7)) + "," + (py + hs * Math.sin(a - 2.7)), fill: st.color, stroke: st.color, "stroke-width": 1 }, g);
      if (t === "arrow" || t === "darrow") head(x, y, ang);
      if (t === "darrow") head(x0, y0, ang + Math.PI);
      if (t === "seg") { mk("circle", { cx: x0, cy: y0, r: 3.2, fill: st.color }, g); mk("circle", { cx: x, cy: y, r: 3.2, fill: st.color }, g); }
    } else if (t === "rect") mk("rect", Object.assign({ x: Math.min(x, x0), y: Math.min(y, y0), width: Math.abs(x - x0), height: Math.abs(y - y0) }, F), g);
    else if (t === "circ") { mk("circle", Object.assign({ cx: x0, cy: y0, r: Math.hypot(x - x0, y - y0) }, F), g); mk("circle", { cx: x0, cy: y0, r: 2.5, fill: st.color }, g); }
    else if (t === "ell") mk("ellipse", Object.assign({ cx: (x + x0) / 2, cy: (y + y0) / 2, rx: Math.abs(x - x0) / 2, ry: Math.abs(y - y0) / 2 }, F), g);
    else if (t === "tri") mk("polygon", Object.assign({ points: ((x + x0) / 2) + "," + Math.min(y, y0) + " " + Math.min(x, x0) + "," + Math.max(y, y0) + " " + Math.max(x, x0) + "," + Math.max(y, y0) }, F), g);
    else if (t === "rtri") mk("polygon", Object.assign({ points: x0 + "," + y0 + " " + x0 + "," + y + " " + x + "," + y }, F), g);
    drag.last = [x, y];
  }

  function up() {
    if (drag && drag.k === "draw") {
      const moved = drag.t === "pen" ? drag.pts.length > 2 : (drag.last && Math.hypot(drag.last[0] - drag.x0, drag.last[1] - drag.y0) > 4);
      if (!moved) { drag.g.remove(); hist.pop(); }
    }
    drag = null;
  }

  function exportSvg(pad) {
    const bb = layer.getBBox();
    let x = 0, y = 0, w = VW, h = VH;
    if ($q("#sdCrop").checked && layer.childNodes.length && bb.width > 0) { pad = pad || 12; x = bb.x - pad; y = bb.y - pad; w = bb.width + pad * 2; h = bb.height + pad * 2; }
    const clone = layer.cloneNode(true);
    let g = "";
    if ($q("#sdGridOut").checked) g = gridG.innerHTML;
    return { svg: "<svg xmlns='" + NS + "' width='" + w + "' height='" + h + "' viewBox='" + x + " " + y + " " + w + " " + h + "'>" + g + clone.outerHTML + "</svg>", w, h };
  }
  async function insert() {
    if (!layer.childNodes.length) return EM.toast("ارسم شيئًا أولًا", true);
    clearSel();
    const e = exportSvg(), url = await S.svgToPng(e.svg, e.w, e.h, 2);
    const wpx = +$q("#sdSize").value; S.insertPng(url, wpx, "رسم");
  }
  async function save() {
    if (!layer.childNodes.length) return EM.toast("ارسم شيئًا أولًا", true);
    clearSel(); const e = exportSvg(); S.download(await S.svgToPng(e.svg, e.w, e.h, 2), "drawing.png");
  }

  function setGrid() {
    gridG.innerHTML = "";
    let s = "";
    for (let i = 0; i <= VW; i += 20) s += "<line x1='" + i + "' y1='0' x2='" + i + "' y2='" + VH + "' stroke='#cfd8e3' stroke-width='" + (i % 100 ? .5 : 1) + "'/>";
    for (let j = 0; j <= VH; j += 20) s += "<line x1='0' y1='" + j + "' x2='" + VW + "' y2='" + j + "' stroke='#cfd8e3' stroke-width='" + (j % 100 ? .5 : 1) + "'/>";
    gridG.innerHTML = s; gridG.style.display = st.grid ? "" : "none";
  }

  const TOOLS = [["sel", "✋", "تحديد/تحريك"], ["pen", "✏️", "قلم حر"], ["line", "╱", "خط"], ["arrow", "→", "سهم"], ["darrow", "↔", "سهم مزدوج"], ["seg", "●─●", "قطعة بنقطتين"], ["rect", "▭", "مستطيل"], ["circ", "◯", "دائرة (من المركز)"], ["ell", "⬭", "قطع ناقص"], ["tri", "△", "مثلث"], ["rtri", "◺", "مثلث قائم"], ["rmark", "∟", "رمز زاوية قائمة"], ["text", "A", "نص"], ["era", "🧽", "ممحاة"]];

  function init(r) {
    root = r;
    root.innerHTML =
      "<div class='sd-tools' id='sdTools'>" + TOOLS.map(t => "<button data-t='" + t[0] + "' title='" + t[2] + "'" + (t[0] === "sel" ? " class='on'" : "") + ">" + t[1] + "</button>").join("") +
      "</div>" +
      "<details class='st-fold' id='sdOptFold'><summary>⚙️ خيارات الرسم: اللون، السمك، النمط، التعبئة، الشبكة، النص، التدوير (اضغط للفتح/الطي)</summary><div class='sd-opts'><label>اللون <input type='color' id='sdCol' value='#111111'></label>" +
      "<label>السمك <input type='range' id='sdW' min='1' max='8' value='2'><b id='sdWv'>2</b></label>" +
      "<label>النمط <select id='sdDash'><option value=''>متصل ―</option><option value='7 5'>متقطع - -</option><option value='2 5'>منقط ···</option></select></label>" +
      "<label>التعبئة <select id='sdFill'><option value='none'>بدون</option><option value='#dbe9ff'>أزرق فاتح</option><option value='#fde2e2'>وردي</option><option value='#dff5df'>أخضر فاتح</option><option value='#fff3b8'>أصفر</option><option value='#e5e5e5'>رمادي</option></select></label>" +
      "<label class='chk'><input type='checkbox' id='sdGrid' checked> الشبكة</label><label class='chk'><input type='checkbox' id='sdSnap' checked> الالتصاق</label></div>" +
      "<div class='sd-opts'><label class='grow'>النص <input id='sdTxt' value='A' placeholder='نص أو رمز (A, B, 5 cm, 30°…)'></label>" +
      "<label>حجمه <select id='sdFs'><option>14</option><option selected>18</option><option>24</option><option>32</option></select></label>" +
      "<button class='btn sm' id='sdRot1'>⟲ 15°</button><button class='btn sm' id='sdRot2'>⟳ 15°</button><button class='btn sm' id='sdBig'>＋ تكبير</button><button class='btn sm' id='sdSmall'>－ تصغير</button><button class='btn sm danger' id='sdDel'>🗑 حذف المحدد</button><button class='btn sm' id='sdClr'>مسح الكل</button></div></details>" +
      "<details class='st-fold' id='sdShapeFold'><summary>📐 مكتبة الأشكال الجاهزة (هندسة، فيزياء، رياضيات…)</summary><div class='sd-shapes' id='sdShapes'></div></details>" +
      "<div class='sd-quick'><label>اللون <input type='color' id='sdColQ' value='#111111'></label><label>السمك <input type='range' id='sdWQ' min='1' max='8' value='2'></label><button class='btn sm' id='sdBigQ'>＋</button><button class='btn sm' id='sdSmallQ'>－</button><button class='btn sm danger' id='sdDelQ'>🗑 حذف المحدد</button></div>" +
      "<div class='sd-canvas'><div class='sd-undo'><button id='sdUndo' title='تراجع'>↶</button><button id='sdRedo' title='إعادة'>↷</button></div><svg id='sdSvg' style='aspect-ratio:" + VW + "/" + VH + "' viewBox='0 0 " + VW + " " + VH + "'><rect width='" + VW + "' height='" + VH + "' fill='#fff'/><g id='sdGridG'></g><g id='sdLayer'></g><g id='sdUi' pointer-events='none'></g></svg></div>" +
      "<div class='st-act'><label>عرض الصورة بالورقة <input type='range' id='sdSize' min='100' max='520' step='10' value='260'></label><label class='chk'><input type='checkbox' id='sdCrop' checked> اقتصاص تلقائي</label><label class='chk'><input type='checkbox' id='sdGridOut'> الشبكة في الصورة</label>" +
      "<button class='btn' id='sdSave'>⬇️ حفظ PNG</button><button class='btn primary' id='sdIns'>✅ إدراج في السؤال</button></div>";
    svg = $q("#sdSvg"); layer = $q("#sdLayer"); gridG = $q("#sdGridG"); ui = $q("#sdUi");
    setGrid();
    /* الأشكال الجاهزة */
    const box = $q("#sdShapes");
    let h = "<div class='sd-cats'>" + Object.keys(SH).map((k, i) => "<button data-k='" + k + "' class='" + (i ? "" : "on") + "'>" + SH[k][0] + "</button>").join("") + "</div><div class='sd-list' id='sdList'></div>";
    box.innerHTML = h;
    const showCat = k => { box.querySelectorAll(".sd-cats button").forEach(b => b.classList.toggle("on", b.dataset.k === k)); $q("#sdList").innerHTML = SH[k][1].map((s, i) => "<button data-i='" + i + "'>" + s[0] + "</button>").join(""); $q("#sdList").dataset.k = k; };
    showCat("geo");
    box.querySelector(".sd-cats").addEventListener("click", e => { const b = e.target.closest("button"); if (b) showCat(b.dataset.k); });
    $q("#sdList").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const k = $q("#sdList").dataset.k; addShape(SH[k][1][+b.dataset.i][1]()); });

    $q("#sdTools").addEventListener("click", e => { const b = e.target.closest("button[data-t]"); if (!b) return; st.tool = b.dataset.t; $q("#sdTools").querySelectorAll("button[data-t]").forEach(x => x.classList.toggle("on", x === b)); });
    $q("#sdCol").addEventListener("input", e => { st.color = e.target.value; if (sel) { pushHist(); sel.querySelectorAll("*").forEach(n => { if (n.getAttribute("stroke") && n.getAttribute("stroke") !== "none") n.setAttribute("stroke", st.color); if (n.getAttribute("fill") === st.color || n.tagName === "text") n.setAttribute("fill", st.color); }); } });
    /* شريط سريع فوق اللوحة: يعكس خيارات القائمة المطوية */
    const fire = (id, v) => { const el = $q(id); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); };
    $q("#sdColQ").addEventListener("input", e => { $q("#sdCol").value = e.target.value; fire("#sdCol", e.target.value); });
    $q("#sdWQ").addEventListener("input", e => { fire("#sdW", e.target.value); });
    $q("#sdBigQ").addEventListener("click", () => $q("#sdBig").click()); $q("#sdSmallQ").addEventListener("click", () => $q("#sdSmall").click()); $q("#sdDelQ").addEventListener("click", () => $q("#sdDel").click());
    $q("#sdW").addEventListener("input", e => { st.w = +e.target.value; $q("#sdWv").textContent = st.w; });
    $q("#sdDash").addEventListener("change", e => (st.dash = e.target.value));
    $q("#sdFill").addEventListener("change", e => (st.fill = e.target.value));
    $q("#sdGrid").addEventListener("change", e => { st.grid = e.target.checked; setGrid(); });
    $q("#sdSnap").addEventListener("change", e => (st.snap = e.target.checked));
    $q("#sdUndo").addEventListener("click", undo); $q("#sdRedo").addEventListener("click", redoF);
    $q("#sdClr").addEventListener("click", clearAll);
    $q("#sdDel").addEventListener("click", () => { if (sel) { pushHist(); sel.remove(); clearSel(); } });
    const tf = (k, d) => () => { if (!sel) return EM.toast("اختر عنصرًا بأداة التحديد أولًا", true); pushHist(); sel.dataset[k] = k === "s" ? Math.max(.2, +sel.dataset.s * d) : +sel.dataset.r + d; applyTf(sel); drawSel(); };
    $q("#sdRot1").addEventListener("click", tf("r", -15)); $q("#sdRot2").addEventListener("click", tf("r", 15));
    $q("#sdBig").addEventListener("click", tf("s", 1.15)); $q("#sdSmall").addEventListener("click", tf("s", 1 / 1.15));
    $q("#sdIns").addEventListener("click", insert); $q("#sdSave").addEventListener("click", save);
    svg.addEventListener("pointerdown", e => { e.preventDefault(); down(e); });
    svg.addEventListener("pointermove", move); svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up);
    svg.style.touchAction = "none";
    st.text = "A";
    if (Math.min(window.innerWidth, window.innerHeight) > 700) { $q("#sdOptFold").open = true; $q("#sdShapeFold").open = true; }
  }

  EM.studio.register("draw", { init, show() { drawSel(); } });
  EM.studioDraw = { shapes: SH };
})();
