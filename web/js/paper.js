/* رسم ورقة الامتحان ونموذج الإجابة (للمعاينة والطباعة) */
"use strict";
window.EM = window.EM || {};

/* ===== خارطة مفاهيم / مخطط هيكلي يُرسم تلقائيًا إلى صورة PNG (تُستعمل في الطباعة وWord) =====
   الفكرة المركزية في الأعلى ثم البنود، وسطر يبدأ بـ «-» يصبح فرعًا تحت البند السابق، والبند الذي يبدأ بـ «*» يبقى ظاهرًا
   حتى عند ترك الخانات فارغة للطالب. */
EM.cmapParse = function (b) {
  const root = { t: String(b.center || "").trim(), kids: [] };
  String(b.nodes || "").split(/\n/).forEach(l => {
    const s = l.trim(); if (!s) return;
    const m = /^[-–—•]\s*(.*)$/.exec(s);
    if (m && root.kids.length) root.kids[root.kids.length - 1].kids.push({ t: m[1].trim(), kids: [] });
    else root.kids.push({ t: s.replace(/^[-–—•]\s*/, ""), kids: [] });
  });
  return root;
};
EM._cmCache = {};
EM.cmapImg = function (b, filled) {
  if (typeof document === "undefined") return "";
  const root = EM.cmapParse(b); if (!root.t && !root.kids.length) return "";
  const d = EM.S.design, rtl = d.lang === "ar", fam = (/'([^']+)'/.exec(d.font) || /^([A-Za-z ]+)/.exec(d.font) || [0, "Arial"])[1];
  const key = JSON.stringify([root, !!filled, !!b.cmBlank, rtl, fam]);
  if (EM._cmCache[key]) return EM._cmCache[key];
  const W = 760, n = root.kids.length || 1, colW = W / n, bw = Math.min(200, colW - 16), bh = 44, gh = 38, gap = 14;
  const maxKids = Math.max(0, ...root.kids.map(k => k.kids.length));
  const H = 20 + 50 + 60 + bh + (maxKids ? 24 + maxKids * (gh + 10) : 0) + 14;
  const c = document.createElement("canvas"); c.width = W * 2; c.height = H * 2;
  const x = c.getContext("2d"); x.scale(2, 2); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
  x.strokeStyle = "#222"; x.fillStyle = "#111"; x.lineWidth = 1.6; x.textAlign = "center"; x.textBaseline = "middle";
  x.direction = rtl ? "rtl" : "ltr";
  const show = t => { const given = /^\*/.test(t); return given ? t.replace(/^\*\s*/, "") : (filled || !b.cmBlank ? t : ""); };
  const wrap = (txt, maxW) => { const words = txt.split(/\s+/), lines = []; let cur = ""; words.forEach(w => { const t = cur ? cur + " " + w : w; if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur); return lines.slice(0, 3); };
  const box = (cx, cy, w, h, txt, size, bold) => {
    const r = 8, x0 = cx - w / 2, y0 = cy - h / 2;
    x.beginPath(); x.moveTo(x0 + r, y0); x.arcTo(x0 + w, y0, x0 + w, y0 + h, r); x.arcTo(x0 + w, y0 + h, x0, y0 + h, r); x.arcTo(x0, y0 + h, x0, y0, r); x.arcTo(x0, y0, x0 + w, y0, r); x.closePath();
    x.fillStyle = "#fff"; x.fill(); x.stroke();
    if (txt) { x.fillStyle = "#111"; x.font = (bold ? "bold " : "") + size + "px '" + fam + "',sans-serif"; const L = wrap(txt, w - 12), lh = size + 3; L.forEach((l, i) => x.fillText(l, cx, cy - (L.length - 1) * lh / 2 + i * lh)); }
  };
  const line = (x1, y1, x2, y2) => { x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); };
  const rootW = Math.min(300, W - 40), ry = 20 + 22;
  box(W / 2, ry, rootW, 44, root.t.replace(/^\*\s*/, ""), 17, true);
  const cy = ry + 22 + 60 + bh / 2 - 22;
  const cxs = root.kids.map((_, i) => (i + 0.5) * colW);
  if (root.kids.length) {
    const midY = ry + 22 + 24; line(W / 2, ry + 22, W / 2, midY);
    if (cxs.length > 1) line(cxs[0], midY, cxs[cxs.length - 1], midY);
    cxs.forEach(cx => line(cx, midY, cx, cy - bh / 2));
  }
  root.kids.forEach((k, i) => {
    box(cxs[i], cy, bw, bh, show(k.t), 15, false);
    k.kids.forEach((g, j) => {
      const gy = cy + bh / 2 + 24 + j * (gh + 10) + gh / 2;
      line(cxs[i], j ? gy - gh / 2 - 10 : cy + bh / 2, cxs[i], gy - gh / 2);
      box(cxs[i], gy, bw, gh, show(g.t), 14, false);
    });
  });
  return (EM._cmCache[key] = c.toDataURL("image/png"));
};

EM.paper = (function () {
  const E = EM.esc;
  const num = v => { const n = parseFloat(v); return isNaN(n) ? "" : (Math.round(n * 100) / 100); };
  const hasTxt = h => !!(h && h.replace(/<[^>]*>|&nbsp;/g, "").trim());
  const dots = n => n > 0 ? "<div class='alines'>" + "<div></div>".repeat(Math.max(0, Math.min(n, 12))) + "</div>" : "";

  function header(S, L) {
    const i = S.info, d = S.design;
    const logo = i.logo ? "<img src='" + i.logo + "' alt=''>" : "";
    const row = (k, v) => v ? "<div><b>" + k + ":</b> " + E(v) + "</div>" : "";
    const dateTxt = i.date || "";
    return "<div class='ph phd-" + d.head + "'>" +
      "<div class='colr'>" + (i.ministry ? "<div class='min'>" + E(i.ministry) + "</div>" : "") + "<div class='sname'>" + E(i.school) + "</div></div>" +
      "<div class='colc'>" + logo + (i.year ? "<div class='yr'>" + E(i.year) + "</div>" : "") + "<div class='trm'>" + E(i.term) + "</div></div>" +
      "<div class='coll'>" + row(L.subject, i.subject) + row(L.grade, i.grade) + row(L.date, dateTxt) + row(L.time, i.time) +
      row(L.total, i.total === "" ? "" : String(i.total)) + "</div></div>";
  }

  function poetry(S) {
    const i = S.info; if (!i.poet && !i.verses.trim()) return "";
    return "<div class='poetry'>" + (i.poet ? "<div class='poet'>" + E(i.poet) + "</div>" : "") +
      "<div class='verses'>" + i.verses.split("\n").filter(x => x.trim()).map(E).join("<br>") + "</div></div>";
  }

  function sep(d) {
    if (d.sep === "none") return "";
    const mid = d.sep === "orn" ? "❖" : d.sep === "star" ? "✦" : "";
    return "<div class='qsep'><span class='ql'></span>" + (mid ? "<span class='qo'>" + mid + "</span><span class='ql'></span>" : "") + "</div>";
  }

  function linesHtml(q, d) {
    const n = q.lines === "" || q.lines == null ? +d.lines || 0 : +q.lines || 0;
    return n > 0 ? "<div class='alines'>" + "<div></div>".repeat(Math.min(n, 12)) + "</div>" : "";
  }

  /* ===== أجزاء مشتركة بين النمطين لأنواع البنود الجديدة ===== */
  const tfWord = (b, L) => (b.tf === "F" ? L.tfw[1] : L.tfw[0]);
  /* جسم البند بعد نصّه: سطور نقطية، أو صورة الخارطة، أو صورة مجاورة للمقالي */
  function kindTail(b, rtlDoc) {
    if (b.kind === "cmap") {
      const src = b.img || EM.cmapImg(b, false);
      return src ? "<div style='text-align:center;margin-top:4px'><img src='" + src + "' alt='' style='max-width:100%'></div>" : "";
    }
    return dots(EM.kindLines(b));
  }
  /* البند مع صورته المجاورة (essay): النص وسطوره في جهة، والصورة في الجهة المختارة */
  /* عرض الصورة الفعلي: بجانب النص لا يتجاوز 60% كي لا تغطي الكلام، وأعلى/أسفل حتى 100%؛ والارتفاع الأقصى 95مم فلا تكبّر الورقة */
  EM.imgBoxW = b => { const w = Math.max(15, Math.min(100, +b.imgW || 40)); return (b.imgSide === "t" || b.imgSide === "b") ? w : Math.min(w, 60); };
  EM.IMG_MAXH_MM = 95;
  function withSide(b, inner, rtlDoc) {
    if (b.kind !== "essay" || !b.img) return inner;
    const w = EM.imgBoxW(b), im = "<img src='" + b.img + "' alt='' style='display:block;max-width:100%;max-height:" + EM.IMG_MAXH_MM + "mm;width:auto;height:auto;margin:0 auto;object-fit:contain'>";
    if (b.imgSide === "t" || b.imgSide === "b") {
      const pc = "<div style='margin:4px auto;width:" + w + "%;max-width:100%;clear:both'>" + im + "</div>";
      return b.imgSide === "t" ? pc + inner : inner + pc;
    }
    const imgFirst = (b.imgSide === "r") === rtlDoc;
    const pic = "<div style='flex:0 0 " + w + "%;max-width:" + w + "%;overflow:hidden'>" + im + "</div>", txt = "<div style='flex:1 1 0;min-width:35%'>" + inner + "</div>";
    return "<div style='display:flex;gap:10px;align-items:flex-start'>" + (imgFirst ? pic + txt : txt + pic) + "</div>";
  }
  const boxSpan = "<span class='exbox' style='white-space:nowrap;font-weight:700;padding-inline-start:6px'>( &nbsp;&nbsp;&nbsp;&nbsp; )</span>";
  const bmTxt = (b, L) => { const m = num(b.mark); return m === "" ? "" : "(" + m + (L.pts ? " " + L.pts : "") + ")"; };

  /* مزاوجة: العمود (أ) مرقّم و(ب) بحروف */
  function matchTable(grp, tags, L, sfx) {
    return "<table class='exmatch' style='width:100%;border-collapse:collapse;margin:4px 0'><tr><th>" + L.partA + "</th><th>" + L.partB + "</th></tr>" + grp.map((m, k) =>
      "<tr><td style='padding:2px 6px'><b>" + tags[k] + "</b> " + m.html + " " + boxSpan + "</td><td style='padding:2px 6px'><b>" + (L.branch[k % 10]) + sfx + "</b> " + E(m.right) + "</td></tr>").join("") + "</table>";
  }

  function questionHtml(q, idx, S, key) {
    const d = S.design, L = EM.LABELS[d.lang], rtlDoc = L.dir === "rtl";
    const bl = k => L.branch[k] || String(k + 1);
    let h = "<div class='pq'><div class='pqtitle'><span><span class='qnum'>" + E(EM.qName(idx, d.lang)) + "</span>" +
      (q.note ? " <span class='pqnote'>" + E(q.note) + "</span>" : "") + "</span>" +
      "<span class='pm'>(" + num(EM.qMark(q)) + " " + L.marks + ")</span></div>";
    const labs = EM.stdLabels(q, L);
    if (!key) {
      if (q.html) h += "<div class='pqtext'>" + q.html + "</div>";
      if (q.type === "mcq") {
        h += "<div class='mcq'>" + q.opts.map((o, k) => (o || (q.oimg && q.oimg[k])) ? "<div><b>" + bl(k) + ")</b> " + EM.optInner(o, q.oimg && q.oimg[k]) + "</div>" : "").join("") + "</div>";
      }
      for (let k = 0; k < q.branches.length; k++) {
        const b = q.branches[k];
        if (b.kind === "head") { h += "<div class='sthead'>" + b.html + "</div>"; continue; }
        if (b.kind === "match") {
          const st = k, grp = []; while (k < q.branches.length && q.branches[k].kind === "match") grp.push(q.branches[k++]); k--;
          h += matchTable(grp, labs.slice(st, st + grp.length).map(x => x + "-"), L, ")"); continue;
        }
        const body = b.html + (b.kind === "mcq" ? EM.stdOpts(b, L) : "") + kindTail(b, rtlDoc);
        h += "<div class='pbranch'><span class='bl'>" + labs[k] + "-</span><div class='bt'>" + withSide(b, body, rtlDoc) + "</div>" +
          (b.kind === "tf" ? boxSpan : "") + "</div>";
      }
      h += linesHtml(q, d);
    } else {
      let any = false;
      if (q.type === "mcq" && (q.opts[q.correct] || (q.oimg && q.oimg[q.correct]))) { any = true; h += "<div class='ansprint'><span class='alab'>✔</span> " + bl(q.correct) + ") " + EM.optInner(q.opts[q.correct], q.oimg && q.oimg[q.correct]) + "</div>"; }
      if (q.ans && q.ans.replace(/<[^>]*>|&nbsp;/g, "").trim()) { any = true; h += "<div class='ansprint'>" + q.ans + "</div>"; }
      q.branches.forEach((b, k) => {
        if (b.kind === "head") return;
        let pre = b.kind === "mcq" && (b.opts[b.correct] || (b.oimg && b.oimg[b.correct])) ? L.branch[b.correct] + ") " + EM.optInner(b.opts[b.correct], b.oimg && b.oimg[b.correct]) + " " : "";
        if (b.kind === "tf") pre = "<b>" + tfWord(b, L) + "</b> ";
        if (b.kind === "match" && hasTxt(b.ans)) pre = "→ ";
        const pic = b.kind === "cmap" ? (b.img || EM.cmapImg(b, true)) : "";
        if (pre || hasTxt(b.ans) || pic) {
          any = true;
          h += "<div class='pbranch'><span class='bl'>" + labs[k] + "-</span><div class='bt ansprint'>" + pre + (b.ans || "") +
            (pic ? "<div style='text-align:center'><img src='" + pic + "' alt='' style='max-width:100%'></div>" : "") + "</div>" +
            (num(b.mark) !== "" ? "<span class='bm'>" + bmTxt(b, L) + "</span>" : "") + "</div>";
        }
      });
      if (!any) h += "<div class='pqtext meta2'>—</div>";
    }
    return h + "</div>";
  }

  function marksTable(S, L) {
    const qs = S.questions;
    const th = qs.map((q, i) => "<th>" + (i + 1) + "</th>").join("");
    const full = qs.map(q => "<td>" + num(EM.qMark(q)) + "</td>").join("");
    const blank = qs.map(() => "<td>&nbsp;</td>").join("");
    return "<div class='mtabp'><div class='mtabh'>" + L.marksTitle + "</div><table><tr><th></th>" + th + "<th>" + L.sum + "</th></tr>" +
      "<tr><th>" + L.full + "</th>" + full + "<td><b>" + num(EM.totalMarks()) + "</b></td></tr>" +
      "<tr><th>" + L.obtained + "</th>" + blank + "<td>&nbsp;</td></tr></table></div>";
  }


  /* ===== نمط الامتحان الإنكليزي / الفرنسي / التركي: أقسام بترقيم متسلسل ===== */
  const secLetter = i => String.fromCharCode(65 + (i % 26));
  const optLetters = ["a", "b", "c", "d"];
  const frLike = lang => lang === "fr" || lang === "tr";

  /* رقم كل فرع (الفروع من نوع head بلا رقم) */
  function examNumbers(S) {
    let n = 0; const map = new Map();
    S.questions.forEach(q => q.branches.forEach(b => { if (b.kind !== "head") map.set(b.id, ++n); }));
    return map;
  }

  const bmk = (b, L) => { const m = num(b.mark); return m === "" ? "" : "<span class='exbm'>(" + m + (L.pts ? " " + L.pts : "") + ")</span>"; };
  function examBranches(q, nums, L, key, lang) {
    let h = "", i = 0; const br = q.branches, sf = lang === "fr" ? "-" : ".", fr = frLike(lang);
    while (i < br.length) {
      const b = br[i], n = nums.get(b.id);
      if (b.kind === "head") { if (!key) h += "<div class='exhead'" + (fr ? " style='text-decoration:underline'" : "") + ">" + b.html + "</div>"; i++; continue; }
      if (b.kind === "match") {
        const grp = []; while (i < br.length && br[i].kind === "match") grp.push(br[i++]);
        if (!key) h += matchTable(grp, grp.map(m => nums.get(m.id) + sf), L, sf);
        else h += "<div class='ansprint'>" + grp.map(m => "<span class='exn'>" + nums.get(m.id) + "</span> → " + (hasTxt(m.ans) ? m.ans : "—")).join(" &nbsp; ") + "</div>";
        continue;
      }
      i++;
      let t = "";
      if (!key) {
        const head = "<div class='exb'><span class='exn'>" + n + sf + "</span><div class='bt'>" + b.html + "</div>";
        if (b.kind === "mcq") {
          t += head + "</div><div class='exopts'>" +
            b.opts.map((o, k) => "<div><b>" + optLetters[k] + (lang === "tr" ? ")" : sf) + "</b> " + EM.optInner(o, b.oimg && b.oimg[k], "…………") + "</div>").join("") + "</div>";
        } else if (b.kind === "tf") {
          t += head + (fr ? "" : boxSpan) + "</div>";
        } else if (b.kind === "essay" && b.img) {
          t += withSide(b, head + "</div>" + dots(EM.kindLines(b)), false);
        } else {
          t += head + "</div>" + kindTail(b, false);
        }
      } else {
        let a = "";
        if (b.kind === "mcq") a = optLetters[b.correct] + ". " + EM.optInner(b.opts[b.correct] || "", b.oimg && b.oimg[b.correct]);
        else if (b.kind === "tf") a = tfWord(b, L);
        if (hasTxt(b.ans)) a += (a ? " — " : "") + b.ans;
        const pic = b.kind === "cmap" ? (b.img || EM.cmapImg(b, true)) : "";
        t += "<div class='exb ansprint'><span class='exn'>" + n + sf + "</span><div class='bt'>" + (a || (pic ? "" : "—")) +
          (pic ? "<div style='text-align:center'><img src='" + pic + "' alt='' style='max-width:100%'></div>" : "") + "</div></div>";
      }
      h += "<div class='xqitem'>" + t + "</div>";
    }
    return h;
  }

  function renderExam(S, key) {
    const d = S.design, lang = frLike(d.lang) ? d.lang : "en", L = EM.LABELS[lang], A = EM.LABELS.ar, nums = examNumbers(S), fr = frLike(lang);
    const style = "--hc:" + d.hcolor + ";--qc:" + d.qcolor + ";--qgap:" + d.qgap + "mm;font-family:" + d.font +
      ";font-size:" + d.size + "px;line-height:" + d.lineH + ";color:" + d.tcolor + ";--hs:" + d.hsize + "px;padding-top:" + d.padTop + "mm";
    let h = "<div class='paper examp' dir='rtl' style=\"" + style + "\"><div class='frame " + d.frame + "'></div><div class='pcontent'>";
    h += header(S, A);
    h += "<div class='exname'><span>" + A.name_ar + ": ..............................</span><span>" + A.num_ar + ": ...............................</span></div>";
    if (key) h += "<div class='akey' dir='ltr'>" + L.key + "</div>";
    h += "<div class='exbody" + (fr ? " c1" : "") + "' dir='ltr'>";
    S.questions.forEach((q, i) => {
      const t = (q.title || "").trim(), m = num(EM.qMark(q)), tag = q.tag || secLetter(i) + ".";
      const mk = m !== "" ? " <span class='exm'>(" + m + " " + L.marks + ")</span>" : "";
      if (fr && !key) {
        /* الفرنسية والتركية: سطر الجزء بخط عريض «I- Compréhension écrite :» ثم سطر التعليمة مسطّرًا مع الدرجة */
        const rm = /^([IVX]+)/.exec(tag), ptag = rm ? rm[1] + "-" : tag;
        h += "<div class='exsec'>";
        if (t) h += "<div class='exh'><b>" + E(ptag + " " + t) + "</b>" + (q.note ? "" : mk) + "</div>";
        if (q.note) h += "<div class='exnote'><u>" + E(tag + " " + q.note) + "</u>" + mk + "</div>";
        else if (!t) h += "<div class='exh'><b>" + E(tag) + "</b>" + mk + "</div>";
      } else {
        h += "<div class='exsec'><div class='exh'><u>" + E(tag) + (t ? " " + E(t) : "") + "</u>" + mk + "</div>";
        if (!key && q.note) h += "<div class='exnote'><u>" + E(q.note) + "</u></div>";
      }
      if (!key && (hasTxt(q.html) || (q.box && fr))) h += "<div class='expass" + (fr ? " frbox" : "") + "'>" + q.html + "</div>";
      if (key && hasTxt(q.ans)) h += "<div class='ansprint'>" + q.ans + "</div>";
      h += examBranches(q, nums, L, key, lang) + (!key && +q.lines > 0 ? dots(+q.lines) : "") + "</div>";
    });
    h += "</div>";
    if (key && d.marksTable) h += marksTable(S, L);
    h += "<div class='exend' dir='ltr'>" + (key ? "" : L.end) + "</div></div></div>";
    return h;
  }

  /* key=true: نموذج الإجابة */
  function render(S, opts) {
    opts = opts || {};
    if (S.design.layout === "exam") return renderExam(S, !!opts.key);
    const d = S.design, L = EM.LABELS[d.lang], key = !!opts.key;
    const style = "--hc:" + d.hcolor + ";--qc:" + d.qcolor + ";--qgap:" + d.qgap + "mm;font-family:" + d.font +
      ";font-size:" + d.size + "px;line-height:" + d.lineH + ";color:" + d.tcolor + ";--hs:" + d.hsize + "px;padding-top:" + d.padTop + "mm";
    let h = "<div class='paper' dir='" + L.dir + "' style=\"" + style + "\"><div class='frame " + d.frame + "'></div><div class='pcontent'>";
    h += header(S, L);
    if (key) h += "<div class='akey'>" + L.key + "</div>";
    else {
      h += poetry(S);
      if (d.instr && d.instrText) h += "<div class='instr " + d.instrColor + "'>" + E(d.instrText) + "</div>";
    }
    S.questions.forEach((q, i) => { if (i) h += sep(d); h += questionHtml(q, i, S, key); });
    if (key && d.marksTable) h += marksTable(S, L);
    h += "<div class='pfoot'><span>" + (S.info.teacher ? L.teacher + ": " + E(S.info.teacher) : "") + "</span></div>";
    if (d.phrase && !key) h += "<div class='phrase'>" + E(d.phrase) + "</div>";
    return h + "</div></div>";
  }

  /* تجميع صفحات الطباعة: نسخ × عدد في الصفحة × ملاءمة */
  function printHtml(S, mode, o) {
    o = o || {};
    const d = S.design, per = +d.perPage || 1, copies = Math.max(1, +d.copies || 1);
    const sheets = Math.ceil(copies / per);
    const key = mode === "key";
    const one = render(S, { key });
    let out = "";
    for (let s = 0; s < sheets; s++) {
      if (per === 1) out += "<div class='sheet'>" + one + "</div>";
      else out += "<div class='sheet land n" + per + "'>" + ("<div class='cell'>" + one + "</div>").repeat(per) + "</div>";
    }
    if (mode === "exam" && d.answersSheet && !o.noKey) out += "<div class='sheet'>" + render(S, { key: true }) + "</div>";
    return out;
  }

  return { render, printHtml, examNumbers };
})();
