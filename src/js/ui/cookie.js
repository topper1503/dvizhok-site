// Уведомление о cookies. Показывается один раз, выбор хранится в localStorage.

const KEY = "dvizhok-cookie-consent-v1";

function accepted() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch (_) {
    return false;
  }
}

function remember() {
  try {
    localStorage.setItem(KEY, "1");
  } catch (_) {
    /* приватный режим может запрещать localStorage */
  }
}

function mount() {
  if (accepted()) return;

  const box = document.createElement("div");
  box.className = "cookie";
  if (document.getElementById("mobile-cta")) box.classList.add("cookie--above-cta");
  box.setAttribute("role", "region");
  box.setAttribute("aria-label", "Уведомление о cookies");

  const text = document.createElement("p");
  text.innerHTML =
    'Сайт использует cookies и виджет Яндекс Карт. ' +
    '<a href="privacy.html">Политика конфиденциальности</a>.';

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "cookie__btn";
  btn.setAttribute("data-cookie-ok", "");
  btn.textContent = "Понятно";
  btn.addEventListener("click", () => {
    remember();
    box.remove();
  });

  box.append(text, btn);
  document.body.appendChild(box);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mount);
} else {
  mount();
}
