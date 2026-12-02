/* مكتبة الشعارات: اختيار شعار جاهز (مثل الأوقاف) أو شعار محفوظ بدل شعار المدرسة.
   لا تغيّر أي ملف آخر سوى سطر <script> في index.html، فتعمل مع كل القوالب وفي أندرويد وويندوز. */
"use strict";
(function () {
  window.EM = window.EM || {};
  const KEY = "examMaker:logos:v1";
  const $ = id => document.getElementById(id);
  const OK = /^data:image\/(png|jpe?g|gif|webp);base64,/i;
  const builtin = () => (window.EM_BUILTIN_LOGOS || []).filter(x => x && x.name && OK.test(x.data || ""));
  const saved = () => { try { return (JSON.parse(localStorage.getItem(KEY)) || []).filter(x => x && x.name && OK.test(x.data || "")); } catch (e) { return []; } };
  const store = a => { try { localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch (e) { EM.toast("الذاكرة ممتلئة — احذف شعاراً محفوظاً", true); return false; } };

  function setLogo(data) {
    EM.S.info.logo = data || "";
    EM.save(true);
    const p = $("logoPreview"); p.hidden = !data; if (data) p.src = data;
    sync();
  }

  function sync() {
    const sel = $("logoSel"); if (!sel) return;
    const cur = EM.S.info.logo || "";
    const all = builtin().map((x, i) => ["b" + i, x.data]).concat(saved().map(x => ["s" + x.id, x.data]));
    const hit = all.find(x => x[1] === cur);
    sel.value = !cur ? "none" : hit ? hit[0] : "custom";
    $("logoSaveRow").hidden = sel.value !== "custom";
    $("btnLogoDel").hidden = !(sel.value || "").startsWith("s");
  }

  function fillSelect() {
    const sel = $("logoSel");
    const opt = (v, t) => "<option value='" + v + "'>" + EM.esc(t) + "</option>";
    sel.innerHTML = opt("none", "— بدون شعار —") +
      builtin().map((x, i) => opt("b" + i, x.name)).join("") +
      saved().map(x => opt("s" + x.id, x.name)).join("") +
      opt("custom", "شعار مرفوع (غير محفوظ)");
    sync();
  }

  function init() {
    const row = document.querySelector(".logo-row"); if (!row || !$("logoPreview")) return;
    const old = $("btnLogo"); if (old) old.textContent = "🖼️ رفع شعار";
    const box = document.createElement("div");
    box.style.cssText = "margin:0 0 10px";
    box.innerHTML =
      "<label>الشعار في أعلى الورقة<select id='logoSel'></select></label>" +
      "<div class='actions' id='logoSaveRow' hidden>" +
      "<input id='logoName' placeholder='اسم لحفظ الشعار (مثال: وزارة الأوقاف)' style='flex:1;min-width:150px'>" +
      "<button class='btn sm green' id='btnLogoSave' type='button'>💾 حفظ في المكتبة</button></div>" +
      "<div class='actions'><button class='btn sm danger' id='btnLogoDel' type='button' hidden>🗑️ حذف من المكتبة</button></div>";
    row.parentNode.insertBefore(box, row.nextSibling);
    fillSelect();

    $("logoSel").addEventListener("change", e => {
      const v = e.target.value;
      if (v === "none") return setLogo("");
      if (v === "custom") { sync(); return; }
      const all = builtin().map((x, i) => ["b" + i, x.data]).concat(saved().map(x => ["s" + x.id, x.data]));
      const hit = all.find(x => x[0] === v); if (hit) setLogo(hit[1]);
    });
    $("btnLogoSave").addEventListener("click", () => {
      const name = $("logoName").value.trim(), cur = EM.S.info.logo;
      if (!cur) return;
      if (!name) { EM.toast("اكتب اسماً للشعار أولاً", true); return; }
      const a = saved(); a.push({ id: EM.uid(), name, data: cur });
      if (store(a)) { $("logoName").value = ""; fillSelect(); EM.toast("تم حفظ الشعار في المكتبة"); }
    });
    $("btnLogoDel").addEventListener("click", () => {
      const v = $("logoSel").value; if (!v.startsWith("s")) return;
      if (!confirm("حذف هذا الشعار من المكتبة؟")) return;
      store(saved().filter(x => "s" + x.id !== v)); setLogo(""); fillSelect();
    });
    /* مزامنة القائمة عند رفع شعار بالزر القديم أو إزالته */
    new MutationObserver(sync).observe($("logoPreview"), { attributes: true, attributeFilter: ["src", "hidden"] });
    sync();
  }
  /* يُشغَّل بعد init الخاص بـ app.js (مسجَّل قبله لأن هذا الملف يُحمَّل بعده) */
  document.addEventListener("DOMContentLoaded", () => setTimeout(init, 0));
})();
