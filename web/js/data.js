/* صانع الامتحانات المفتوح — بيانات ثابتة (مواد، صفوف، رموز، قوانين، أشكال، تدقيق) */
"use strict";
window.EM = window.EM || {};

EM.CREDIT = { name: "المدرس محمد مسطو", url: "https://wa.me/963944943481" };

EM.SUBJECTS = ["التربية الإسلامية", "اللغة العربية", "اللغة الإنجليزية", "اللغة الفرنسية", "الرياضيات",
  "الفيزياء", "الكيمياء", "الأحياء", "علم الأحياء", "العلوم", "العلوم العامة", "علم الأرض", "الاجتماعيات",
  "التاريخ", "الجغرافية", "التربية الوطنية", "الحاسوب", "التربية الرياضية", "التربية الفنية", "التربية الموسيقية"];

EM.GRADES = ["الأول الابتدائي", "الثاني الابتدائي", "الثالث الابتدائي", "الرابع الابتدائي", "الخامس الابتدائي",
  "السادس الابتدائي", "السابع", "الثامن", "التاسع", "الأول المتوسط", "الثاني المتوسط", "الثالث المتوسط",
  "العاشر", "الحادي عشر العلمي", "الحادي عشر الأدبي", "الثالث الثانوي العلمي", "الثالث الثانوي الأدبي",
  "الرابع العلمي", "الرابع الأدبي", "الخامس العلمي", "الخامس الأدبي", "السادس العلمي", "السادس الأدبي"];

EM.TERMS = ["الدور الأول", "الدور الثاني", "الدور الثالث", "الفصل الأول", "الفصل الثاني", "امتحان الشهر الأول",
  "امتحان الشهر الثاني", "امتحان الشهر الثالث", "امتحان نصف السنة", "امتحان نهاية السنة", "مذاكرة", "اختبار قصير"];

EM.PHRASES = ["مع أطيب تمنياتنا لكم بالنجاح والتوفيق", "ثق بنفسك… النجاح حليف المجتهدين",
  "ركّز جيدًا قبل الإجابة، وراجع إجاباتك قبل التسليم", "بالتوفيق والنجاح الدائم إن شاء الله"];

EM.ORD_AR = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر",
  "الحادي عشر", "الثاني عشر", "الثالث عشر", "الرابع عشر", "الخامس عشر"];

/* عبارات الورقة المطبوعة حسب اللغة */
EM.LABELS = {
  ar: { dir: "rtl", question: "السؤال", marks: "درجة", subject: "المادة", grade: "الصف", date: "التاريخ", time: "الزمن",
    total: "الدرجة الكلية", year: "العام الدراسي", teacher: "مدرّس المادة", key: "نموذج الإجابة", obtained: "الدرجة المستحقة",
    full: "الدرجة", sum: "المجموع", marksTitle: "تبويب الدرجات", branch: ["أ", "ب", "ج", "د", "هـ", "و", "ز", "ح", "ط", "ي"], ordinal: true, name_ar: "الاسم", num_ar: "الرقم", partA: "( أ )", partB: "( ب )", tfw: ["صح", "غلط"] },
  en: { dir: "ltr", question: "Question", marks: "marks", subject: "Subject", grade: "Class", date: "Date", time: "Time",
    total: "Total marks", year: "Academic year", teacher: "Teacher", key: "Answer Key", obtained: "Score",
    full: "Marks", sum: "Total", marksTitle: "Marks Table", name: "Name", number: "No.", end: "- End of questions -", partA: "(A)", partB: "(B)", tfw: ["T", "F"], branch: ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"], ordinal: false },
  fr: { dir: "ltr", question: "Question", marks: "points", subject: "Matière", grade: "Classe", date: "Date", time: "Durée",
    total: "Total", year: "Année scolaire", teacher: "Enseignant", key: "Corrigé", obtained: "Note",
    full: "Points", sum: "Total", marksTitle: "Barème", name: "Nom", number: "N°", end: "…………………………………… Fin ……………………………………", partA: "(A)", partB: "(B)", tfw: ["V", "F"], pts: "pts", branch: ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"], ordinal: false },
  tr: { dir: "ltr", question: "Soru", marks: "Puan", subject: "Ders", grade: "Sınıf", date: "Tarih", time: "Süre",
    total: "Toplam", year: "Eğitim yılı", teacher: "Öğretmen", key: "Cevap anahtarı", obtained: "Alınan",
    full: "Puan", sum: "Toplam", marksTitle: "Puan tablosu", name: "Adı", number: "No", end: "…………………………………… Son ……………………………………", partA: "(A)", partB: "(B)", tfw: ["D", "Y"], pts: "Puan", branch: ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"], ordinal: false }
};

/* تمديد حروف الفروع حتى لا تظهر undefined عند أكثر من 10 فروع */
(function () {
  const ext = (a, more) => more.forEach(x => { if (a.indexOf(x) < 0) a.push(x); });
  ext(EM.LABELS.ar.branch, ["ك", "ل", "م", "ن", "س", "ع", "ف", "ص", "ق", "ر", "ش", "ت", "ث", "خ", "ذ", "ض", "ظ", "غ"]);
  ["en", "fr", "tr"].forEach(l => ext(EM.LABELS[l].branch, "klmnopqrstuvwxyz".split("")));
})();
EM.SYMBOLS = [
  ["عمليات", ["+", "−", "×", "÷", "=", "≠", "≈", "±", "<", ">", "≤", "≥", "%", "‰"]],
  ["رياضيات", ["√", "∛", "π", "θ", "Δ", "Σ", "∫", "∞", "∠", "°", "′", "″", "²", "³", "½", "¼", "¾", "∈", "∉", "∩", "∪", "⊂", "∴", "∵", "⊥", "∥", "α", "β", "γ", "λ", "μ", "σ", "φ", "ω"]],
  ["فيزياء وكيمياء", ["Ω", "℃", "℉", "·", "→", "⇌", "↑", "↓", "↔", "⁺", "⁻", "₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈", "₉"]],
  ["أحياء", ["♂", "♀", "×", "→", "⇄", "μm", "%", "°C"]]
];

/* صيغ كيميائية جاهزة (بصيغة المنسّق: الأرقام بعد الحروف تصبح سفلية) */
EM.FORMULAS = ["H2O", "H2SO4", "HCl", "HNO3", "NaOH", "KOH", "NaCl", "CO2", "O2", "N2", "H2", "NH3", "CH4", "C6H12O6",
  "CaCO3", "Ca(OH)2", "Fe2O3", "MgO", "CuSO4", "AgNO3", "H2O2", "C2H5OH", "CH3COOH", "ATP"];

/* قوانين ومعادلات جاهزة: [الوضع، المصدر، الوصف] */
EM.LAWS = [
  ["رياضيات", [
    ["math", "(a+b)^2 = a^2 + 2ab + b^2", "مربع مجموع حدين"],
    ["math", "(a-b)^2 = a^2 - 2ab + b^2", "مربع الفرق"],
    ["math", "a^2 - b^2 = (a-b)(a+b)", "فرق مربعين"],
    ["math", "x = frac{-b \\pm sqrt{b^2-4ac}}{2a}", "القانون العام للمعادلة التربيعية"],
    ["math", "A = \\pi r^2", "مساحة الدائرة"],
    ["math", "a^2 + b^2 = c^2", "فيثاغورس"],
    ["math", "sin^2 θ + cos^2 θ = 1", "متطابقة مثلثية"]
  ]],
  ["فيزياء", [
    ["math", "v = frac{d}{t}", "السرعة"],
    ["math", "F = m a", "قانون نيوتن الثاني"],
    ["math", "W = F d", "الشغل"],
    ["math", "P = frac{W}{t}", "القدرة"],
    ["math", "V = I R", "قانون أوم"],
    ["math", "E_k = frac{1}{2} m v^2", "طاقة الحركة"],
    ["math", "E_p = m g h", "طاقة الوضع"]
  ]],
  ["كيمياء", [
    ["chem", "n = frac{m}{M}", "عدد المولات"],
    ["chem", "C = frac{n}{V}", "التركيز المولاري"],
    ["chem", "pH = -log[H^+]", "الأس الهيدروجيني"],
    ["chem", "2H2 + O2 -> 2H2O", "تكوّن الماء"],
    ["chem", "NaOH + HCl -> NaCl + H2O", "تعادل"],
    ["chem", "N2 + 3H2 <=> 2NH3", "تفاعل انعكاسي"]
  ]],
  ["أحياء", [
    ["chem", "6CO2 + 6H2O -> C6H12O6 + 6O2", "البناء الضوئي"],
    ["chem", "C6H12O6 + 6O2 -> 6CO2 + 6H2O + ATP", "التنفس الخلوي"],
    ["chem", "ATP -> ADP + Pi + \\Delta E", "تحلل ATP"]
  ]]
];

/* أشكال هندسية (SVG). rot = زاوية التدوير */
(function () {
  const wrap = (inner, rot) =>
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 150' width='170' height='128' fill='none' stroke='#111' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'>" +
    "<g transform='rotate(" + (rot || 0) + " 100 75)'>" + inner + "</g></svg>";
  EM.FIGURES = [
    ["مثلث", () => "<polygon points='100,20 30,125 170,125'/>"],
    ["مثلث قائم", () => "<polygon points='40,125 40,25 170,125'/><path d='M40 105H60V125'/>"],
    ["مستطيل", () => "<rect x='30' y='38' width='140' height='74'/>"],
    ["مربع", () => "<rect x='50' y='25' width='100' height='100'/>"],
    ["دائرة", () => "<circle cx='100' cy='75' r='55'/><path d='M100 75H155'/><circle cx='100' cy='75' r='2' fill='#111'/>"],
    ["متوازي أضلاع", () => "<polygon points='55,115 20,40 145,40 180,115'/>"],
    ["شبه منحرف", () => "<polygon points='20,115 65,35 135,35 180,115'/>"],
    ["مستقيمان متوازيان وقاطع", () => "<path d='M20 50H180M20 105H180M60 135L140 20'/>"],
    ["خط الأعداد", () => "<path d='M15 75H185M185 75l-8-5M185 75l-8 5M15 75l8-5M15 75l8 5'/><path d='M40 68v14M70 68v14M100 68v14M130 68v14M160 68v14'/><text x='96' y='100' font-size='13' fill='#111' stroke='none'>0</text>"],
    ["محورا الإحداثيات", () => "<path d='M100 10V140M10 75H190M100 10l-5 8M100 10l5 8M190 75l-8-5M190 75l-8 5'/><text x='108' y='20' font-size='13' fill='#111' stroke='none'>y</text><text x='180' y='95' font-size='13' fill='#111' stroke='none'>x</text>"]
  ].map(([label, f]) => ({ label, svg: rot => wrap(f(), rot) }));

  /* زاوية بقياس محدد */
  EM.angleSvg = function (deg) {
    deg = Math.max(5, Math.min(175, +deg || 45));
    const r = deg * Math.PI / 180, vx = 30, vy = 115;
    const ex = (vx + 150 * Math.cos(r)).toFixed(1), ey = (vy - 150 * Math.sin(r)).toFixed(1);
    const ax = (vx + 30 * Math.cos(r)).toFixed(1), ay = (vy - 30 * Math.sin(r)).toFixed(1);
    const tx = (vx + 52 * Math.cos(r / 2)).toFixed(1), ty = (vy - 52 * Math.sin(r / 2) + 4).toFixed(1);
    return wrap("<path d='M" + ex + " " + ey + "L" + vx + " " + vy + "H185'/><path d='M" + (vx + 30) + " " + vy + "A30 30 0 0 0 " + ax + " " + ay + "'/>" +
      "<text x='" + tx + "' y='" + ty + "' font-size='14' fill='#111' stroke='none' text-anchor='middle'>" + deg + "°</text>", 0);
  };
})();

/* قواعد التدقيق الإملائي الآمنة (الأخطاء الشائعة). حدود الكلمة بحروف عربية لأن \b لا تعمل مع العربية */
(function () {
  const pairs = [
    ["ان شاء الله", "إن شاء الله"], ["إنشاء الله", "إن شاء الله"], ["انشاء الله", "إن شاء الله"],
    ["هاذا", "هذا"], ["هاذه", "هذه"], ["ذالك", "ذلك"], ["لاكن", "لكن"], ["اللذي", "الذي"], ["اللتي", "التي"],
    ["اولئك", "أولئك"], ["الى", "إلى"], ["اذا", "إذا"], ["اجب", "أجب"], ["اكمل", "أكمل"],
    ["الاسلام", "الإسلام"], ["الاسلامية", "الإسلامية"], ["الانسان", "الإنسان"], ["الاجابة", "الإجابة"],
    ["الأجابة", "الإجابة"], ["ماهو", "ما هو"], ["ماهي", "ما هي"], ["مالذي", "ما الذي"]
  ];
  const A = "\\u0600-\\u06FF";
  EM.SPELL = pairs.map(([a, b]) => [new RegExp("(?<![" + A + "])" + a + "(?![" + A + "])", "g"), b]);
})();
