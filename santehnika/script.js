function switchTab(id, btn) {
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
  btn.classList.add("active");
  document.getElementById("tab-" + id).classList.add("active");
}

function updateCalc() {
  const modeEl = document.querySelector("input[name=cmode]:checked");
  const pipeEl = document.querySelector("input[name=cpipe]:checked");
  const pts = parseInt(document.getElementById("cpoints").value || "6", 10);
  document.getElementById("cpointsVal").textContent = pts + " точ.";

  const baseRate = modeEl ? parseInt(modeEl.value, 10) : 3200;
  const pipeMult = pipeEl ? parseFloat(pipeEl.value) : 1.0;

  let total = Math.round(pts * baseRate * pipeMult);
  let details = [
    "• Точек водоразбора / отопления: " + pts + " шт.",
    "• Тип труб и узла: " + (pipeMult > 1 ? "Коллекторная (лучевая) Rehau / Stout" : "Тройниковая (полипропилен / металлопласт)")
  ];

  document.querySelectorAll(".copt:checked").forEach(chk => {
    total += parseInt(chk.value, 10);
    details.push("• + " + chk.dataset.label);
  });

  document.getElementById("resTotal").textContent = total.toLocaleString("ru-RU") + " ₽";
  document.getElementById("resList").innerHTML = details.map(d => "<li>" + d + "</li>").join("");
  window.__lastPlumbCalc = { total, details };
}

function downloadEstimate() {
  if (!window.__lastPlumbCalc) updateCalc();
  const c = window.__lastPlumbCalc;
  const txt = [
    "ПРЕДВАРИТЕЛЬНАЯ СМЕТА — САНТЕХПРОФИ",
    "======================================",
    ...c.details,
    "--------------------------------------",
    "ИТОГО ОРИЕНТИР ПО РАБОТАМ: " + c.total.toLocaleString("ru-RU") + " ₽",
    "Выезд инженера и точная смета на объекте — БЕСПЛАТНО (0 ₽).",
    "Онлайн-расчёт с сайта АкваПрофи"
  ].join("\n");
  const blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "Smeta_Santehnika.txt";
  a.click();
}

function sendCalcWhatsApp() {
  if (!window.__lastPlumbCalc) updateCalc();
  const c = window.__lastPlumbCalc;
  const msg = "Здравствуйте! Рассчитал стоимость сантехники на сайте: " +
              c.details.join(", ") + ". Итого ориентир: " + c.total.toLocaleString("ru-RU") +
              " ₽. Подскажите, когда можно пригласить мастера на замер?";
  document.getElementById("order").scrollIntoView({behavior:"smooth"}); alert("Расчёт готов! Оставьте ваш контакт в форме ниже:\n\n" + msg);
}

document.addEventListener("DOMContentLoaded", () => {
  updateCalc();
  const f = document.getElementById("plumbForm");
  if (f) {
    f.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(f);
      const msg = `Здравствуйте! Заявка с сайта АкваПрофи. Имя: ${fd.get("name")}, Тел: ${fd.get("phone")}, Задача: ${fd.get("task")}. ${fd.get("comment") || ""}`;
      document.getElementById("order").scrollIntoView({behavior:"smooth"}); alert("Расчёт готов! Оставьте ваш контакт в форме ниже:\n\n" + msg);
    });
  }
});