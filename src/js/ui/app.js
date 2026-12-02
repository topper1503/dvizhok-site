// UI-слой: контакты, фото, статус, график, FAQ, меню.
// Модуль ничего не делает при импорте — только возвращает initApp.

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );

const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const toMin = (t) => {
  const [h, m] = String(t || "0:0").split(":").map(Number);
  return h * 60 + m;
};

export function initApp(data) {
  if (!data || typeof data !== "object") return;

  const shop = data.shop || {};
  const hero = data.hero || {};
  const photos = data.photos || {};
  const ui = data.ui || {};

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const setAll = (sel, value) => $$(sel).forEach((el) => (el.textContent = value));

  const waNumber = String(shop.whatsapp || "").replace(/[^\d]/g, "");
  const waUrl = (text) => `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;

  const hide = (el) => el.classList.add("is-hidden");
  const hideAll = (sel) => $$(sel).forEach(hide);

  /* ---------- 1. Контакты и hero ---------- */

  const phone = String(shop.phone || "").trim();
  const hasPhone = Boolean(phone);
  const hasWa = Boolean(waNumber);
  const telHref = hasPhone ? `tel:${phone.replace(/[^\d+]/g, "")}` : "";

  $$("[data-phone-link]").forEach((el) => {
    if (hasPhone) {
      el.setAttribute("href", telHref);
    } else {
      el.removeAttribute("href");
      hide(el);
    }
  });
  setAll("[data-phone-display]", hasPhone ? shop.phoneDisplay || phone : "");
  if (!hasPhone) hideAll("[data-phone-display]");

  const waText = `Здравствуйте! Хочу записаться в «${shop.name}». Подскажите, когда есть окно?`;
  $$("[data-wa-link]").forEach((el) => {
    if (hasWa) {
      el.setAttribute("href", waUrl(waText));
    } else {
      el.removeAttribute("href");
      hide(el);
    }
  });

  setAll("[data-hero-headline]", hero.headline || "");
  setAll("[data-hero-sub]", hero.sub || "");
  setAll("[data-shop-name]", shop.name || "");

  const since = String(shop.since || "").trim();
  setAll("[data-since]", since ? `с ${since}` : "");
  if (!since) hideAll("[data-since], [data-since-sep], [data-since-wrap]");

  setAll("[data-legal]", shop.legalName || "");
  setAll("[data-inn]", shop.inn || "—");
  setAll("[data-ogrnip]", shop.ogrnip || "—");
  setAll("[data-address]", shop.address || "");
  setAll("[data-address-short]", shop.addressShort || shop.address || "");
  setAll("[data-landmark]", shop.landmark || "");
  setAll("[data-contacts-title]", (data.contacts || {}).title || "Контакты");
  setAll("[data-contacts-lead]", (data.contacts || {}).lead || "");
  setAll("[data-contacts-note]", (data.contacts || {}).note || "");

  const mapLinks = $$("[data-map-link]");
  if (shop.mapUrl) {
    mapLinks.forEach((el) => el.setAttribute("href", shop.mapUrl));
  } else {
    mapLinks.forEach(hide);
  }

  // Настоящая интерактивная карта Яндекса: можно двигать и масштабировать.
  // Координаты берём из shop.mapUrl (параметр ll). Статичный снимок остаётся
  // подложкой, пока iframe грузится, и спасает, если карта не открылась.
  const mapEmbed = $("#map-embed");
  if (mapEmbed && shop.mapUrl) {
    try {
      const url = new URL(shop.mapUrl);
      const ll = url.searchParams.get("ll");
      if (ll) {
        const point = url.searchParams.get("pt") || shop.mapPoint || ll;
        const zRaw = Number(url.searchParams.get("z"));
        const z = Number.isFinite(zRaw) ? Math.min(19, Math.max(14, Math.round(zRaw))) : 17;

        const poster = document.createElement("img");
        poster.className = "map__image";
        poster.src = `https://static-maps.yandex.ru/1.x/?ll=${encodeURIComponent(point)}&z=${z}&l=map&pt=${point},pm2rdm&size=650,450`;
        poster.alt = "";
        poster.loading = "lazy";
        poster.decoding = "async";
        poster.setAttribute("aria-hidden", "true");
        mapEmbed.appendChild(poster);

        const iframe = document.createElement("iframe");
        iframe.className = "map__iframe";
        iframe.src = `https://yandex.ru/map-widget/v1/?ll=${encodeURIComponent(point)}&z=${z}&pt=${point},pm2rdm`;
        iframe.loading = "lazy";
        iframe.allowFullscreen = true;
        iframe.title = `Карта: ${shop.address || "мастерская"}`;
        iframe.addEventListener(
          "load",
          () => window.setTimeout(() => iframe.classList.add("is-ready"), 700),
          { once: true }
        );
        mapEmbed.appendChild(iframe);
      }
    } catch (_) {
      /* некорректный mapUrl — просто не вставляем карту */
    }
  }
  const email = String(shop.email || "").trim();
  $$("[data-email-link]").forEach((el) => {
    if (email) {
      el.setAttribute("href", `mailto:${email}`);
    } else {
      el.removeAttribute("href");
      hide(el);
    }
  });
  setAll("[data-email-display]", email);
  if (!email) hideAll("[data-email-display]");

  // Если телефон и WhatsApp пустые, не оставляем пустые панели с кнопками.
  [".hero__actions", ".contacts__actions", ".mobile-cta"].forEach((sel) => {
    $$(sel).forEach((box) => {
      if (!box.querySelector("a:not(.is-hidden), button:not(.is-hidden)")) hide(box);
    });
  });

  const callBtn = $("[data-call]");
  if (callBtn) callBtn.textContent = hero.primaryLabel || ui.callLabel || "Позвонить";

  const heroWa = $(".hero__actions [data-wa-link]");
  if (heroWa) heroWa.textContent = hero.secondaryLabel || ui.waLabel || "WhatsApp";

  const facts = $("[data-facts]");
  if (facts && Array.isArray(hero.facts)) {
    facts.innerHTML = hero.facts
      .map(
        (f) =>
          `<div class="fact"><div class="fact__value">${esc(f.value)}</div>` +
          `<div class="fact__label">${esc(f.label)}</div></div>`
      )
      .join("");
  }

  /* ---------- 2. Доверие ---------- */

  const trust = data.trust || {};
  setAll("[data-trust-statement]", trust.statement || "");
  setAll("[data-trust-note]", trust.statementNote || "");

  const trustItems = $("#trust-items");
  if (trustItems && Array.isArray(trust.items)) {
    trustItems.innerHTML = trust.items
      .map(
        (item) =>
          `<div class="trust__item" data-reveal-child>` +
          `<span class="trust__tag">${esc(item.tag)}</span>` +
          `<h3>${esc(item.title)}</h3><p>${esc(item.text)}</p></div>`
      )
      .join("");
  }

  /* ---------- 3. Фото мастерской ---------- */

  setAll("[data-photos-title]", photos.title || "");
  setAll("[data-photos-lead]", photos.lead || "");

  const photoGrid = $("#photos-grid");
  if (photoGrid && Array.isArray(photos.items)) {
    photoGrid.innerHTML = photos.items
      .map((p) => {
        const layout = p.layout === "hero" || p.layout === "wide" ? p.layout : "small";
        const media = p.src
          ? `<img src="${esc(p.src)}" alt="${esc(p.alt || p.caption || "")}" loading="lazy" decoding="async">`
          : `<div class="photo__empty" aria-hidden="true">` +
            `<svg viewBox="0 0 24 24" fill="none"><path d="M4 8h3l1.5-2h7L17 8h3v10H4z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.2" stroke="currentColor" stroke-width="1.4"/></svg>` +
            `<span>Место под фото</span></div>`;
        return (
          `<figure class="photo photo--${layout}" data-reveal-child>` +
          media +
          `<figcaption class="photo__caption">${esc(p.caption || "")}</figcaption>` +
          `</figure>`
        );
      })
      .join("");
  }

  /* ---------- 4. Статус и график ---------- */

  const now = new Date();
  const shopNow = new Date(now.getTime() + now.getTimezoneOffset() * 60000 + Number(shop.timezoneOffset || 0) * 3600000);
  const todayKey = DAY_KEYS[shopNow.getUTCDay()];
  const nowMin = shopNow.getUTCHours() * 60 + shopNow.getUTCMinutes();
  const today = (shop.workHours || []).find((d) => d.day === todayKey);
  const isOpen = Boolean(today && !today.closed && nowMin >= toMin(today.from) && nowMin < toMin(today.to));

  function nextOpening() {
    for (let i = 0; i < 8; i++) {
      const d = (shopNow.getUTCDay() + i) % 7;
      const row = (shop.workHours || []).find((x) => x.day === DAY_KEYS[d]);
      if (!row || row.closed) continue;
      const from = toMin(row.from);
      if (i === 0 && from <= nowMin) continue;
      const when = i === 0 ? "сегодня" : i === 1 ? "завтра" : `в ${row.label}`;
      return { when, at: row.from, label: row.label };
    }
    return null;
  }

  $$("[data-status]").forEach((el) => {
    el.classList.toggle("is-open", isOpen);
    el.classList.toggle("is-closed", !isOpen);
    const text = el.querySelector(".status__text") || el;
    if (isOpen) {
      text.textContent = ui.openNow || "Открыто";
      el.setAttribute("title", `${ui.untilLabel || "до"} ${today.to}`);
    } else {
      const next = nextOpening();
      text.textContent = ui.closedNow || "Закрыто";
      el.setAttribute(
        "title",
        next ? `${ui.closedUntil || "откроемся"} ${next.when} в ${next.at}` : ui.closedNow || "Закрыто"
      );
    }
  });

  const hoursEl = $("[data-hours]");
  if (hoursEl && Array.isArray(shop.workHours)) {
    hoursEl.innerHTML = shop.workHours
      .map(
        (d) =>
          `<div class="hours__row${d.day === todayKey ? " is-today" : ""}">` +
          `<span class="hours__day">${esc(d.label)}</span>` +
          `<span class="hours__time mono">${d.closed ? "закрыто" : `${d.from}–${d.to}`}</span></div>`
      )
      .join("");
  }

  const hoursShort = $("[data-hours-short]");
  if (hoursShort && Array.isArray(shop.workHours)) {
    const row = (k) => shop.workHours.find((d) => d.day === k);
    const weekdays = ["mon", "tue", "wed", "thu", "fri"].map(row);
    const same = weekdays.every(
      (d) => d && !d.closed && d.from === weekdays[0].from && d.to === weekdays[0].to
    );
    const parts = [];
    if (same && weekdays[0]) parts.push(`Пн–Пт ${weekdays[0].from}–${weekdays[0].to}`);
    const sat = row("sat");
    if (sat && !sat.closed) parts.push(`Сб ${sat.from}–${sat.to}`);
    const sun = row("sun");
    if (sun && !sun.closed) parts.push(`Вс ${sun.from}–${sun.to}`);
    hoursShort.textContent = parts.join(" · ");
  }

  /* ---------- 5. FAQ ---------- */

  const faq = data.faq || {};
  setAll("[data-faq-title]", faq.title || "");
  const faqList = $("#faq-list");
  if (faqList && Array.isArray(faq.items)) {
    faqList.innerHTML = faq.items
      .map(
        (item, i) =>
          `<div class="faq-item${i === 0 ? " is-open" : ""}">` +
          `<button type="button" class="faq-q" aria-expanded="${i === 0}" aria-controls="faq-a-${i}" id="faq-q-${i}">` +
          `<span>${esc(item.q)}</span><span class="faq-icon" aria-hidden="true"></span></button>` +
          `<div class="faq-a" id="faq-a-${i}" role="region" aria-labelledby="faq-q-${i}">` +
          `<div class="faq-a__inner"><p>${esc(item.a)}</p></div></div></div>`
      )
      .join("");

    faqList.addEventListener("click", (e) => {
      const btn = e.target instanceof Element ? e.target.closest(".faq-q") : null;
      if (!btn || !faqList.contains(btn)) return;
      const item = btn.closest(".faq-item");
      const willOpen = !item.classList.contains("is-open");
      $$(".faq-item", faqList).forEach((el) => {
        el.classList.remove("is-open");
        const q = el.querySelector(".faq-q");
        if (q) q.setAttribute("aria-expanded", "false");
      });
      if (willOpen) {
        item.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
  }

  /* ---------- 6. Меню и плавная прокрутка ---------- */

  const menu = $("#mobile-menu");
  const menuOpen = $("[data-menu-open]");
  const menuClose = $("[data-menu-close]");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function toggleMenu(open) {
    if (!menu) return;
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", String(!open));
    document.body.classList.toggle("is-locked", open);
    if (menuOpen) menuOpen.setAttribute("aria-expanded", String(open));
    if (open) {
      const first = menu.querySelector("a, button");
      if (first) first.focus({ preventScroll: true });
    } else if (menuOpen) {
      menuOpen.focus({ preventScroll: true });
    }
  }

  if (menuOpen) menuOpen.addEventListener("click", () => toggleMenu(true));
  if (menuClose) menuClose.addEventListener("click", () => toggleMenu(false));
  if (menu) {
    menu.addEventListener("click", (e) => {
      if (e.target === menu) toggleMenu(false);
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu && menu.classList.contains("is-open")) toggleMenu(false);
    if (e.key !== "Tab" || !menu || !menu.classList.contains("is-open")) return;
    const items = $$('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])', menu).filter(
      (el) => el.offsetParent !== null
    );
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  document.addEventListener("click", (e) => {
    const link = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
    if (!link) return;
    const id = link.getAttribute("href");
    if (!id || id === "#") return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    if (menu && menu.classList.contains("is-open")) toggleMenu(false);
    history.replaceState(null, "", id);
  });

  /* ---------- 7. Появление и шапка ---------- */

  const revealEls = $$("[data-reveal]");
  const markVisible = (el) => {
    el.classList.add("is-visible");
    $$("[data-reveal-child]", el).forEach((child, i) =>
      child.style.setProperty("--d", `${Math.min(i, 5) * 50}ms`)
    );
  };

  if (reduce || !("IntersectionObserver" in window)) {
    revealEls.forEach(markVisible);
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          markVisible(entry.target);
          io.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.1 }
    );
    revealEls.forEach((el) => io.observe(el));
  }

  const header = $("#site-header");
  const cta = $("#mobile-cta");
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      if (header) header.classList.toggle("is-scrolled", y > 24);
      if (cta) cta.classList.toggle("is-visible", y > window.innerHeight * 0.7);
      ticking = false;
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // когда видны кнопки в контактах, фиксированная панель не нужна
  const contactsActions = $(".contacts__actions");
  if (contactsActions && "IntersectionObserver" in window) {
    new IntersectionObserver(
      ([entry]) => document.body.classList.toggle("at-contacts", entry.isIntersecting),
      { threshold: 0.5 }
    ).observe(contactsActions);
  }

  // в подвале фиксированная панель тоже не нужна
  const foot = $(".foot");
  if (foot && "IntersectionObserver" in window) {
    new IntersectionObserver(
      ([entry]) => document.body.classList.toggle("at-footer", entry.isIntersecting),
      { threshold: 0 }
    ).observe(foot);
  }
}
