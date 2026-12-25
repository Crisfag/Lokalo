// Yuniid — application d'une seule page (routes en #/…), sans dépendance.
(() => {
"use strict";

// ---------- Données fixes ----------
const CATS = ["diy", "garden", "cleaning", "moving", "party", "sport", "photo", "camping", "kids", "other"];
const PROVINCES = ["BRU", "WBR", "VBR", "ANT", "LIM", "LIE", "NAM", "HAI", "LUX", "WVL", "OVL"];
const CITIES = [
  ["Bruxelles", "1000"], ["Schaerbeek", "1030"], ["Etterbeek", "1040"], ["Ixelles", "1050"], ["Saint-Gilles", "1060"], ["Anderlecht", "1070"],
  ["Molenbeek-Saint-Jean", "1080"], ["Jette", "1090"], ["Evere", "1140"], ["Woluwe-Saint-Pierre", "1150"], ["Auderghem", "1160"],
  ["Watermael-Boitsfort", "1170"], ["Uccle", "1180"], ["Forest", "1190"], ["Woluwe-Saint-Lambert", "1200"], ["Wavre", "1300"],
  ["Rixensart", "1330"], ["Ottignies-Louvain-la-Neuve", "1340"], ["Nivelles", "1400"], ["Waterloo", "1410"], ["Braine-l'Alleud", "1420"],
  ["Tubize", "1480"], ["Halle", "1500"], ["Dilbeek", "1700"], ["Asse", "1730"], ["Vilvoorde", "1800"], ["Zaventem", "1930"],
  ["Antwerpen", "2000"], ["Turnhout", "2300"], ["Mol", "2400"], ["Geel", "2440"], ["Lier", "2500"], ["Mechelen", "2800"],
  ["Leuven", "3000"], ["Aarschot", "3200"], ["Tienen", "3300"], ["Hasselt", "3500"], ["Beringen", "3580"], ["Genk", "3600"],
  ["Tongeren", "3700"], ["Sint-Truiden", "3800"], ["Liège", "4000"], ["Herstal", "4040"], ["Seraing", "4100"], ["Waremme", "4300"],
  ["Huy", "4500"], ["Eupen", "4700"], ["Verviers", "4800"], ["Spa", "4900"], ["Namur", "5000"], ["Gembloux", "5030"], ["Jambes", "5100"], ["Andenne", "5300"],
  ["Dinant", "5500"], ["Charleroi", "6000"], ["Châtelet", "6200"], ["Thuin", "6530"], ["Bastogne", "6600"], ["Arlon", "6700"],
  ["Virton", "6760"], ["Libramont-Chevigny", "6800"], ["Marche-en-Famenne", "6900"], ["Mons", "7000"], ["La Louvière", "7100"],
  ["Binche", "7130"], ["Tournai", "7500"], ["Mouscron", "7700"], ["Ath", "7800"], ["Brugge", "8000"], ["Knokke-Heist", "8300"],
  ["Oostende", "8400"], ["Kortrijk", "8500"], ["Waregem", "8790"], ["Roeselare", "8800"], ["Ieper", "8900"], ["Gent", "9000"],
  ["Sint-Niklaas", "9100"], ["Lokeren", "9160"], ["Dendermonde", "9200"], ["Aalst", "9300"], ["Ninove", "9400"], ["Oudenaarde", "9700"], ["Eeklo", "9900"],
];

// ---------- Outils ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $("#app");
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
};
const S = {
  me: null, pending: 0, unread: 0, notifs: 0, favs: new Set(),
  // Robots (Google…) : la langue de la page envoyée par le serveur ; visiteurs : celle de leur navigateur.
  lang: store.get("lk_lang", null) || (/bot|crawl|spider|slurp|facebookexternalhit|whatsapp/i.test(navigator.userAgent) && ["fr", "nl", "en"].includes(document.documentElement.lang.slice(0, 2)) ? document.documentElement.lang.slice(0, 2) : ({ nl: "nl", en: "en" }[navigator.language.slice(0, 2)] || "fr")),
  view: store.get("lk_view", "large"),
  cart: store.get("lk_cart", []),
};

function t(key, vars = {}) {
  const s = (I18N[S.lang] && I18N[S.lang][key]) ?? I18N.fr[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
}
const locale = () => ({ fr: "fr-BE", nl: "nl-BE", en: "en-GB" }[S.lang]);
const money = (c) => new Intl.NumberFormat(locale(), { style: "currency", currency: "EUR", minimumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100);
const dayFmt = (d, o = { weekday: "short", day: "numeric", month: "short" }) => new Intl.DateTimeFormat(locale(), { ...o, timeZone: "UTC" }).format(new Date(d.slice(0, 10) + "T00:00:00Z"));
const monthFmt = (d) => new Intl.DateTimeFormat(locale(), { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
const ago = (iso) => {
  const s = (Date.now() - new Date(iso)) / 1000, rtf = new Intl.RelativeTimeFormat(locale(), { numeric: "auto" });
  if (s < 3600) return rtf.format(-Math.max(1, Math.round(s / 60)), "minute");
  if (s < 86400) return rtf.format(-Math.round(s / 3600), "hour");
  return rtf.format(-Math.round(s / 86400), "day");
};
const addDays = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const dayRange = (a, b) => { const out = []; for (let x = a; x <= b && out.length < 800; x = addDays(x, 1)) out.push(x); return out; };
const todayBE = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format(new Date());
const photoUrl = (k) => `/photos/${k}`;
const colon = () => (S.lang === "fr" ? " : " : ": ");
const rating = (r, n) => r ? `<span class="rating">${icon("star", "ic-star")}<b>${String(r).replace(".", S.lang === "en" ? "." : ",")}</b>${n ? `<span>(${n})</span>` : ""}</span>` : `<span class="rating rating-new">${t("card.new")}</span>`;
const avatar = (name, key, size = "") => key
  ? `<span class="av ${size}"><img src="${photoUrl(key)}" alt=""></span>`
  : `<span class="av ${size}" aria-hidden="true">${esc((name || "?").trim()[0] || "?")}</span>`;
const promoRange = (p) => p.start_day === p.end_day ? `−${p.percent} % · ${dayFmt(p.start_day)}` : t("item.promo_range", { p: p.percent, a: dayFmt(p.start_day), b: dayFmt(p.end_day) });

async function api(path, opts = {}) {
  const init = { method: opts.method || "GET", headers: {}, credentials: "same-origin" };
  if (opts.json !== undefined) { init.headers["content-type"] = "application/json"; init.body = JSON.stringify(opts.json); }
  if (opts.blob) { init.headers["content-type"] = opts.blob.type; init.body = opts.blob; }
  const res = await fetch(path, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(data.error || "generic"); e.status = res.status;
    if (res.status === 401 && opts.auth !== false) goTo("#/connexion?next=" + encodeURIComponent(here()));
    // Compte pas encore certifié (majorité, identité) : on y envoie, puis retour à la page en cours.
    if (res.status === 403 && CERT_ERRORS.includes(e.message) && init.method !== "GET" && !here().startsWith("/verification")) {
      refreshMe().then(() => goTo("#/verification?next=" + encodeURIComponent(here())));
    }
    throw e;
  }
  return data;
}
const CERT_ERRORS = ["birth_needed", "id_required"];
// Ce qu'il manque encore pour publier ou louer.
const needsCert = () => !!S.me && !!S.identity && (S.identity.birth_needed || (S.identity.required && !S.identity.verified));
// Date de naissance : champ jour/mois/année du téléphone, au plus tard il y a 18 ans.
function birthField() {
  const d = new Date(); d.setFullYear(d.getFullYear() - 18);
  return field(t("auth.birth"), `<input name="birth_date" type="date" required min="1900-01-01" max="${d.toISOString().slice(0, 10)}" autocomplete="bday">`, t("auth.birth.help"))
    + `<label class="check-line"><input type="checkbox" name="adult"><span>${t("auth.adult")}</span></label>`;
}
const errText = (e) => { const k = "err." + (e && e.message); return I18N.fr[k] ? t(k) : t("err.generic"); };

function toast(msg, kind = "ok") {
  $$(".toast").forEach((x) => x.remove());
  const el = document.createElement("div");
  el.className = `toast toast-${kind}`; el.setAttribute("role", "status");
  el.innerHTML = `${icon(kind === "ok" ? "check" : "close")}<span>${esc(msg)}</span>`;
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add("in"));
  setTimeout(() => { el.classList.remove("in"); setTimeout(() => el.remove(), 300); }, 3400);
}

function formData(form) {
  const o = {};
  for (const el of form.elements) {
    if (!el.name || (el.type === "radio" && !el.checked)) continue;
    o[el.name] = el.type === "checkbox" ? el.checked : el.value;
  }
  return o;
}
const field = (label, input, help = "") => `<label class="field"><span class="field-l">${label}</span>${input}${help ? `<small>${help}</small>` : ""}</label>`;
function cityField(city = "", postal = "", required = true) {
  return `<div class="row2">
    ${field(t("auth.city"), `<input name="city" list="lk-cities" value="${esc(city)}" ${required ? "required" : ""} autocomplete="address-level2">`)}
    ${field(t("auth.postal"), `<input name="postal_code" value="${esc(postal)}" inputmode="numeric" pattern="[1-9][0-9]{3}" maxlength="4" ${required ? "required" : ""} autocomplete="postal-code">`)}
  </div>`;
}
function wireCity(form) {
  const c = form.elements.city, p = form.elements.postal_code;
  if (c) c.addEventListener("change", () => { const m = CITIES.find(([n]) => n.toLowerCase() === c.value.trim().toLowerCase()); if (m && !p.value) p.value = m[1]; });
}
const toggle = (name, checked, title, help) => `<label class="toggle"><input type="checkbox" name="${name}" ${checked ? "checked" : ""}><span class="toggle-ui" aria-hidden="true"></span><span><b>${title}</b>${help ? `<small>${help}</small>` : ""}</span></label>`;

// ---------- Panier ----------
const saveCart = () => { store.set("lk_cart", S.cart); paintCounts(); };
function addToCart(line) {
  S.cart = S.cart.filter((l) => !(l.item_id === line.item_id && l.start === line.start));
  S.cart.push(line); saveCart();
}

// ---------- Favoris ----------
async function toggleFav(id, btn) {
  if (!S.me) { goTo("#/connexion?next=" + encodeURIComponent(here())); return; }
  const on = !S.favs.has(id);
  on ? S.favs.add(id) : S.favs.delete(id);
  $$(`[data-fav="${id}"]`).forEach((b) => { b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
  try { await api(`/api/favorites/${id}`, { method: on ? "PUT" : "DELETE", json: {} }); toast(t(on ? "fav.added" : "fav.removed")); }
  catch (e) { on ? S.favs.delete(id) : S.favs.add(id); toast(errText(e), "err"); }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-fav]");
  if (b) { e.preventDefault(); e.stopPropagation(); toggleFav(b.dataset.fav, b); }
});

// ---------- En-tête, navigation mobile, pied ----------
function logo() {
  return `<a class="logo" href="#/" aria-label="Yuniid, accueil"><span class="logo-bubble">yuniid</span></a>`;
}
function header() {
  const r = "#" + here();
  const onHome = r === "#/";
  const me = S.me;
  $("#hdr").innerHTML = `
    <div class="hdr-in wrap">
      ${logo()}
      ${onHome ? "" : `<form class="hdr-search" id="hsq" role="search"><span>${icon("search")}</span><input name="q" placeholder="${t("hdr.search")}" aria-label="${t("hdr.search")}"></form>`}
      <nav class="hdr-nav" aria-label="${t("nav.main")}">
        <a class="hdr-link ${r.startsWith("#/bons-plans") ? "on" : ""}" href="#/bons-plans">${icon("tag")}<span>${t("nav.deals")}</span></a>
        <a class="hdr-link hide-m ${r.startsWith("#/explorer") ? "on" : ""}" href="#/explorer">${icon("search")}<span>${t("nav.explore")}</span></a>
        <a class="btn btn-line btn-sm hide-m" href="${me ? "#/espace/objet/nouveau" : "#/inscription?next=/espace/objet/nouveau"}">${icon("plus")}${t("nav.lend")}</a>
        ${me ? `
        <a class="icon-btn hide-m" href="#/espace?tab=favorites" aria-label="${t("nav.favorites")}">${icon("heart")}</a>
        <div class="pop-wrap"><button class="icon-btn" id="bell" aria-label="${t("nav.notifications")}" aria-haspopup="true" aria-expanded="false">${icon("bell")}<b class="cnt" data-cnt="notifs" hidden></b></button><div class="pop pop-notifs" id="bellpop" hidden></div></div>` : ""}
        <a class="icon-btn" href="#/panier" aria-label="${t("nav.cart")}">${icon("bag")}<b class="cnt" data-cnt="cart" hidden></b></a>
        ${me ? `
        <div class="pop-wrap"><button class="me-btn" id="mebtn" aria-haspopup="true" aria-expanded="false" aria-label="${t("nav.account")}">${icon("menu")}${avatar(me.name, me.avatar, "av-s")}<b class="cnt" data-cnt="space" hidden></b></button>
          <div class="pop pop-menu" id="mepop" hidden>
            <div class="pop-head">${avatar(me.name, me.avatar)}<div><b>${esc(me.name)}</b><small>${esc(me.email)}</small></div></div>
            ${canInstall() ? `<button type="button" id="instbtn" class="pop-install">${icon("down")}${t("inst.menu")}</button>` : ""}
            <a href="#/espace">${icon("home")}${t("dash.tab.overview")}</a>
            <a href="#/espace?tab=items">${icon("box")}${t("dash.tab.items")}</a>
            <a href="#/espace?tab=requests">${icon("inbox")}${t("dash.tab.requests")}<b class="cnt cnt-in" data-cnt="pending" hidden></b></a>
            <a href="#/espace?tab=rentals">${icon("calendar")}${t("dash.tab.rentals")}</a>
            <a href="#/espace?tab=messages">${icon("chat")}${t("dash.tab.messages")}<b class="cnt cnt-in" data-cnt="unread" hidden></b></a>
            <a href="#/espace?tab=favorites">${icon("heart")}${t("dash.tab.favorites")}</a>
            <a href="#/espace?tab=earnings">${icon("euro")}${t("dash.tab.earnings")}</a>
            <a href="#/espace?tab=settings">${icon("settings")}${t("dash.tab.settings")}</a>
            ${S.identity && (S.identity.required || S.identity.verified) ? `<a href="#/verification">${icon("shield")}${t(S.identity.verified ? "id.menu.done" : "id.menu")}</a>` : ""}
            ${S.me && S.me.is_admin ? `<a href="#/admin">${icon("settings")}${t("adm.menu")}</a>` : ""}
            ${S.me && S.me.is_admin ? `<a href="/jarvis" target="_self">${icon("bell")}Jarvis</a>` : ""}
            <hr><a href="#/aide">${icon("help")}${t("nav.help")}</a>
            <button type="button" id="logout">${icon("logout")}${t("nav.logout")}</button>
          </div></div>`
        : `<a class="hdr-link" href="#/connexion">${icon("user")}<span>${t("nav.login")}</span></a>`}
      </nav>
    </div>`;
  const hs = $("#hsq");
  if (hs) hs.onsubmit = (e) => { e.preventDefault(); goTo("#/explorer?q=" + encodeURIComponent(hs.q.value.trim())); };
  wirePop("mebtn", "mepop");
  wirePop("bell", "bellpop", openNotifs);
  const ib = $("#instbtn");
  if (ib) ib.onclick = () => openInstall(true);
  const lo = $("#logout");
  if (lo) lo.onclick = async () => { await api("/api/auth/logout", { method: "POST", json: {} }); S.me = null; S.favs.clear(); goTo("#/"); route(); };

  // Barre d'onglets du téléphone
  $("#tabbar").innerHTML = `
    <a href="#/" class="${onHome ? "on" : ""}">${icon("home")}<span>${t("tab.home")}</span></a>
    <a href="#/explorer" class="${r.startsWith("#/explorer") ? "on" : ""}">${icon("search")}<span>${t("nav.explore")}</span></a>
    <a href="${me ? "#/espace/objet/nouveau" : "#/inscription?next=/espace/objet/nouveau"}" class="tab-add" aria-label="${t("nav.lend")}">${icon("plus")}</a>
    <a href="${me ? "#/espace?tab=messages" : "#/connexion"}" class="${r.includes("tab=messages") ? "on" : ""}">${icon("chat")}<span>${t("tab.messages")}</span><b class="cnt" data-cnt="unread" hidden></b></a>
    <a href="${me ? "#/espace" : "#/connexion"}" class="${r.startsWith("#/espace") && !r.includes("tab=messages") ? "on" : ""}">${icon("user")}<span>${me ? t("tab.account") : t("nav.login")}</span><b class="cnt" data-cnt="pending" hidden></b></a>`;

  $("#ftr").innerHTML = `<div class="wrap foot">
    <div class="foot-brand">${logo()}<p>${t("footer.tag")}</p></div>
    <nav class="foot-col" aria-label="Yuniid"><b>Yuniid</b><a href="#/explorer">${t("nav.explore")}</a><a href="#/bons-plans">${t("nav.deals")}</a><a href="#/espace/objet/nouveau">${t("nav.lend")}</a></nav>
    <nav class="foot-col" aria-label="${t("nav.help")}"><b>${t("nav.help")}</b><a href="#/aide">${t("help.title")}</a><a href="#/aide#confiance">${t("help.trust")}</a><a href="#/aide#frais">${t("help.fees")}</a><a href="#/legal/contact">${legalT().nav.contact}</a></nav>
    <nav class="foot-col" aria-label="${legalT().title}"><b>${legalT().title}</b>${["conditions", "confidentialite", "annulation", "mentions", "donnees"].map((k) => `<a href="#/legal/${k}">${legalT().nav[k]}</a>`).join("")}</nav>
    <div class="foot-col"><b>${t("footer.lang")}</b><div class="langs">${["fr", "nl", "en"].map((l) => `<button type="button" data-lang="${l}" class="${l === S.lang ? "on" : ""}">${{ fr: "Français", nl: "Nederlands", en: "English" }[l]}</button>`).join("")}</div></div>
  </div><div class="wrap foot-bottom"><span>© ${new Date().getFullYear()} Yuniid</span><span>${t("footer.made")}</span></div>`;
  $$("[data-lang]").forEach((b) => b.onclick = () => setLang(b.dataset.lang));
  paintCounts();
}
function setLang(l) { S.lang = l; store.set("lk_lang", l); document.documentElement.lang = l; route(); }

function paintCounts() {
  const n = { cart: S.cart.length, notifs: S.notifs, pending: S.pending, unread: S.unread, space: S.pending + S.unread };
  $$("[data-cnt]").forEach((b) => { const v = n[b.dataset.cnt] || 0; b.hidden = !v; b.textContent = v > 9 ? "9+" : v; });
}

function wirePop(btnId, popId, onOpen) {
  const btn = $("#" + btnId), pop = $("#" + popId);
  if (!btn) return;
  const close = () => { pop.hidden = true; btn.setAttribute("aria-expanded", "false"); document.removeEventListener("click", outside); document.removeEventListener("keydown", key); };
  const outside = (e) => { if (!pop.contains(e.target) && !btn.contains(e.target)) close(); };
  const key = (e) => { if (e.key === "Escape") { close(); btn.focus(); } };
  btn.onclick = () => {
    if (!pop.hidden) return close();
    $$(".pop").forEach((p) => p.hidden = true);
    pop.hidden = false; btn.setAttribute("aria-expanded", "true");
    setTimeout(() => { document.addEventListener("click", outside); document.addEventListener("keydown", key); });
    pop.addEventListener("click", (e) => { if (e.target.closest("a")) close(); });
    onOpen && onOpen(pop);
  };
}

async function openNotifs(pop) {
  pop.innerHTML = `<div class="pop-title">${t("nav.notifications")}</div>${loading()}`;
  try {
    const d = await api("/api/notifications");
    pop.innerHTML = `<div class="pop-title">${t("nav.notifications")}</div>` + (d.notifications.length
      ? `<ul class="notif-list">${d.notifications.map((n) => `<li class="${n.read_at ? "" : "new"}"><a href="#/reservation/${n.booking_id}${n.kind.startsWith("review_") ? "?avis=1" : ""}">
          <span class="notif-ic n-${n.kind}">${icon({ request: "inbox", accepted: "check", declined: "close", cancelled: "close", message: "chat", review: "star", review_request: "star", review_reminder: "star", review_waiting: "star", check_pickup: "camera", check_pickup_issues: "camera", check_return: "camera", check_return_issues: "camera" }[n.kind] || "bell")}</span>
          <span><span class="notif-t">${t("notif." + n.kind, { actor: esc(n.actor), item: esc(n.item_title) })}</span><small>${ago(n.created_at)}</small></span></a></li>`).join("")}</ul>`
      : `<p class="pop-empty">${t("notif.none")}</p>`);
    if (S.notifs) { await api("/api/notifications/read", { method: "POST", json: {} }); S.notifs = 0; paintCounts(); }
  } catch (e) { pop.innerHTML = `<p class="pop-empty">${errText(e)}</p>`; }
}

async function refreshMe() {
  try {
    const d = await api("/api/me", { auth: false });
    S.me = d.user; S.identity = d.identity || null; S.toReview = d.to_review || 0; S.pending = d.pending || 0; S.unread = d.unread || 0; S.notifs = d.notifications || 0; S.favs = new Set(d.favorites || []);
  } catch { S.me = null; }
}

// ---------- Cartes d'objets ----------
function sticker(it) {
  const promo = it.promo_today || it.promo_tomorrow;
  if (promo) return `<span class="sticker sticker-red">−${promo} %<small>${it.promo_today ? t("card.today") : t("card.tomorrow")}</small></span>`;
  if (it.price_day === 0) return `<span class="sticker sticker-sun">${t("card.free")}</span>`;
  return "";
}
function priceHtml(it) {
  const promo = it.promo_today || it.promo_tomorrow;
  if (it.price_day === 0) return `<b>${t("card.free")}</b>`;
  if (promo) return `<s>${money(it.price_day)}</s><b class="red">${money(Math.round(it.price_day * (100 - promo) / 100))}</b><span>${t("card.day")}</span>`;
  return `<b>${money(it.price_day)}</b><span>${t("card.day")}</span>`;
}
function itemCard(it) {
  const fav = S.favs.has(it.id);
  return `<article class="card">
    <a class="card-link" href="#/objet/${it.id}" aria-label="${esc(it.title)}"></a>
    <div class="card-img" style="--bg:${ILLO_BG[it.category]}">
      ${it.photo ? `<img src="${photoUrl(it.photo)}" alt="" loading="lazy">` : illo(it.category, "card-illo")}
      ${sticker(it)}
      <button class="fav ${fav ? "on" : ""}" data-fav="${it.id}" aria-pressed="${fav}" aria-label="${t("fav.toggle")}">${icon("heart")}</button>
    </div>
    <div class="card-body">
      <h3 class="card-title">${esc(it.title)}</h3>${it.rating ? "" : `<span class="card-new">${t("card.new")}</span>`}
      <p class="card-meta">${icon("pin")}<span class="cm-city">${esc(it.city)}</span><span class="dot-sep"></span><span>${t("cat." + it.category)}</span></p>
      <p class="card-flags">${it.rating ? rating(it.rating) : ""}${it.free_tomorrow ? `<span class="flag flag-green">${t("card.free_tomorrow")}</span>` : ""}${it.instant_book ? `<span class="flag">${icon("bolt")}${t("card.instant")}</span>` : ""}</p>
      <p class="card-price">${priceHtml(it)}</p>
      ${it.quote ? `<p class="card-quote">${t("search.for_dates", { total: money(it.quote.to_pay ?? it.quote.total) })}</p>` : ""}
    </div></article>`;
}
const grid = (items, view = "large") => `<div class="grid grid-${view}">${items.map(itemCard).join("")}</div>`;
const rail = (items) => `<div class="rail" tabindex="0">${items.map(itemCard).join("")}</div>`;
const railArrows = () => `<span class="rail-nav"><button type="button" class="icon-btn icon-line" data-rail="-1" aria-label="${t("cal.prev")}">${icon("left")}</button><button type="button" class="icon-btn icon-line" data-rail="1" aria-label="${t("cal.next")}">${icon("right")}</button></span>`;
function wireRails(root) {
  $$("[data-rail]", root).forEach((b) => b.onclick = () => { const r = b.closest(".sec").querySelector(".rail"); r.scrollBy({ left: Number(b.dataset.rail) * r.clientWidth * .9, behavior: "smooth" }); });
}
const hint = (text, art = "other", cta = "") => `<div class="hint">${illo(art, "hint-illo")}<div class="hint-body"><p class="hint-bubble">${text}</p>${cta}</div></div>`;
const empty = (title, msg = "", cta = "", art = "other") => `<div class="empty">${illo(art, "empty-illo")}<h3>${title}</h3>${msg ? `<p>${msg}</p>` : ""}${cta}</div>`;
const loading = () => `<div class="loading" role="progressbar" aria-busy="true" aria-label="${t("common.loading")}"></div>`;
const skeleton = (n = 8) => `<div class="grid grid-large">${Array.from({ length: n }, () => `<div class="card sk"><div class="card-img"></div><div class="card-body"><i></i><i></i><i></i></div></div>`).join("")}</div>`;

// ---------- Calendrier ----------
function calendar(el, days, opts) {
  const keys = [...days.keys()];
  const first = keys[0].slice(0, 7), last = keys[keys.length - 1].slice(0, 7);
  let month = opts.start ? opts.start.slice(0, 7) : first;
  const months = () => (el.clientWidth > 560 ? 2 : 1);
  function render() {
    const n = months();
    let html = `<div class="cal-head"><button type="button" class="icon-btn" data-m="-1" aria-label="${t("cal.prev")}" ${month <= first ? "disabled" : ""}>${icon("left")}</button><button type="button" class="icon-btn" data-m="1" aria-label="${t("cal.next")}">${icon("right")}</button></div><div class="cal-months">`;
    for (let k = 0; k < n; k++) {
      const [y, m] = month.split("-").map(Number);
      const d0 = new Date(Date.UTC(y, m - 1 + k, 1));
      const ym = d0.toISOString().slice(0, 7);
      const offset = (d0.getUTCDay() + 6) % 7;
      const count = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + 1, 0)).getUTCDate();
      const wd = [...Array(7)].map((_, i) => new Intl.DateTimeFormat(locale(), { weekday: "narrow", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 1 + i))));
      html += `<div class="cal"><div class="cal-title">${monthFmt(ym + "-01")}</div><div class="cal-grid">${wd.map((w) => `<span class="cal-wd">${w}</span>`).join("")}${"<span></span>".repeat(offset)}`;
      for (let i = 1; i <= count; i++) {
        const day = `${ym}-${String(i).padStart(2, "0")}`;
        const info = days.get(day);
        const cls = ["cal-d"];
        if (!info) cls.push("past");
        else { cls.push(info.state === "closed" ? "blocked closed" : info.state); if (info.percent && info.state === "free") cls.push("promo"); if (opts.sel) { const s = opts.sel(day); if (s) cls.push(s); } }
        const clickable = info && (opts.mode === "block" ? !["booked", "closed"].includes(info.state) : info.state === "free");
        html += `<button type="button" class="${cls.join(" ")}" data-day="${day}" ${clickable ? "" : "disabled"} aria-label="${dayFmt(day, { weekday: "long", day: "numeric", month: "long" })}${info ? ", " + t("cal." + info.state) : ""}${info && info.percent ? ", −" + info.percent + " %" : ""}"><span>${i}</span>${info && info.percent && info.state === "free" ? `<small>−${info.percent}%</small>` : ""}</button>`;
      }
      html += "</div></div>";
    }
    html += `</div><div class="cal-legend"><span><i class="lg free"></i>${t("cal.free")}</span><span><i class="lg promo"></i>${t("cal.promo")}</span><span><i class="lg booked"></i>${t("cal.booked")}</span><span><i class="lg blocked"></i>${t("cal.blocked")}</span></div>`;
    el.innerHTML = html;
    $$("[data-m]", el).forEach((b) => b.onclick = () => {
      const [y, m] = month.split("-").map(Number);
      const nx = new Date(Date.UTC(y, m - 1 + Number(b.dataset.m), 1)).toISOString().slice(0, 7);
      if (nx >= first && nx <= last) { month = nx; render(); }
    });
    $$(".cal-d[data-day]:not([disabled])", el).forEach((b) => b.onclick = () => opts.onPick(b.dataset.day, render));
  }
  render();
  return render;
}

// ---------- Accueil ----------
async function pageHome() {
  const today = todayBE();
  app.innerHTML = `
  <section class="hero">
    <div class="wrap hero-in">
      <div class="hero-copy">
        <p class="slogan">${t("home.slogan")}</p>
        <h1>${t("home.title")}</h1>
        <p class="lead">${t("home.lead")}</p>
      </div>
      <div class="hero-art" aria-hidden="true">
        <div class="bubble">${t("home.bubble")}</div>
        ${heroScene("hero-scene")}
      </div>
      <form class="searchbar" id="hs" role="search">
        <label class="sb-f"><span>${t("home.what")}</span><input name="q" placeholder="${t("home.what.ph")}"></label>
        <label class="sb-f"><span>${t("home.where")}</span><input name="city" list="lk-cities" placeholder="${t("home.where.ph")}" value="${esc(S.me?.city || "")}"></label>
        <label class="sb-f"><span>${t("home.when")}</span><input name="start" type="date" min="${today}"></label>
        <button class="btn btn-ink sb-go">${icon("search")}<span>${t("home.search")}</span></button>
      </form>
    </div>
  </section>
  <section class="wrap sec sec-tight">
    <div class="cats" role="list">${CATS.map((c) => `<a role="listitem" class="cat" href="#/location/${CAT_SLUG[c]}"><span class="cat-art" style="--bg:${ILLO_BG[c]}">${illo(c)}</span><span>${t("cat." + c)}</span></a>`).join("")}</div>
  </section>
  <section class="wrap sec" id="hdeals" hidden></section>
  <section class="wrap sec" id="hlatest"><div class="sec-head"><h2>${t("home.latest")}</h2></div>${skeleton(4)}</section>
  <section class="sec how-band"><div class="wrap">
    <h2>${t("home.how")}</h2>
    <ol class="how">${["search", "calendar", "check"].map((ic, i) => `<li><span class="how-n">${i + 1}</span><div><h3>${icon(ic)}${t(`home.how${i + 1}.t`)}</h3><p>${t(`home.how${i + 1}.d`)}</p></div></li>`).join("")}</ol>
  </div></section>
  <section class="wrap sec"><div class="owner-band">
    <div class="owner-copy"><h2>${t("home.owner.t")}</h2><p>${t("home.owner.d")}</p>
      <ul class="ticks">${["home.owner.p1", "home.owner.p2", "home.owner.p3"].map((k) => `<li>${icon("check")}${t(k)}</li>`).join("")}</ul>
      <a class="btn btn-sun" href="${S.me ? "#/espace/objet/nouveau" : "#/inscription?next=/espace/objet/nouveau"}">${icon("plus")}${t("home.owner.cta")}</a></div>
    <div class="owner-demo" aria-hidden="true">
      <div class="demo-card"><span class="demo-ill" style="--bg:${ILLO_BG.garden}">${illo("garden")}</span><div><b>${t("home.demo.item")}</b><small>${t("home.demo.free")}</small></div></div>
      <div class="demo-actions"><span>−10 %</span><span class="on">−20 %</span><span>−30 %</span></div>
      <p class="demo-note">${icon("tag")}${t("home.demo.note")}</p>
    </div>
  </div></section>
  <section class="wrap sec faq-sec"><h2>${t("help.faq")}</h2>${faq(4)}<a class="more-link" href="#/aide">${t("help.all")} ${icon("arrow")}</a></section>`;
  $("#hs").onsubmit = (e) => {
    e.preventDefault();
    const p = new URLSearchParams(Object.entries(formData(e.target)).filter(([, v]) => v));
    goTo("#/explorer?" + p);
  };
  const [home, deals] = await Promise.all([api("/api/home"), api("/api/deals")]);
  if (deals.items.length) {
    const el = $("#hdeals"); el.hidden = false;
    el.innerHTML = `<div class="sec-head"><div><h2>${t("home.deals")}</h2><p>${t("home.deals.lead")}</p></div><span class="sec-tools"><a class="more-link" href="#/bons-plans">${t("home.deals.all")} ${icon("arrow")}</a>${railArrows()}</span></div>${rail(deals.items.slice(0, 12))}`;
    wireRails(el);
  }
  const st = home.stats || {};
  $("#hlatest").innerHTML = home.items.length
    ? `<div class="sec-head"><div><h2>${t("home.latest")}</h2>${st.items ? `<p>${t("home.stats", { items: st.items, cities: st.cities, members: st.members })}</p>` : ""}</div><a class="more-link" href="#/explorer">${t("home.latest.all")} ${icon("arrow")}</a></div>${grid(home.items.slice(0, 8))}`
    : `<div class="sec-head"><h2>${t("home.latest")}</h2></div>${empty(t("home.empty.t"), t("home.empty"), `<a class="btn btn-ink" href="#/inscription?next=/espace/objet/nouveau">${t("home.owner.cta")}</a>`, "diy")}`;
}

function faq(n = 99) {
  const qs = ["pay", "fees", "age", ...(S.identity && S.identity.required ? ["id"] : []), "reviews", "wallet", "check", "deposit", "damage", "lastminute", "promo", "cancel", "contact"].slice(0, n);
  return `<div class="faq">${qs.map((k) => `<details><summary>${t("faq." + k + ".q")}${icon("down")}</summary><p>${t("faq." + k + ".a")}</p></details>`).join("")}</div>`;
}

// ---------- Recherche ----------
const VIEWS = ["large", "compact", "list"];
function viewSwitch() {
  return `<div class="seg" role="group" aria-label="${t("view.label")}">${VIEWS.map((v) => `<button type="button" data-view="${v}" class="${S.view === v ? "on" : ""}" aria-pressed="${S.view === v}" title="${t("view." + v)}">${icon(v)}<span class="sr">${t("view." + v)}</span></button>`).join("")}</div>`;
}
async function pageSearch(q) {
  const today = todayBE();
  const cat = q.get("category");
  if (cat && t("cat." + cat)) setMeta(t("meta.cat", { c: S.lang === "fr" ? t("cat." + cat).toLowerCase() : t("cat." + cat) }), t("meta.cat.d", { c: t("cat." + cat).toLowerCase() }));
  else if (q.get("q")) setMeta(t("search.for", { q: q.get("q") }));
  else setMeta(t("search.title"), t("meta.search.d"));
  const v = (k) => esc(q.get(k) || "");
  const active = ["q", "city", "province", "start", "max", "free", "deals", "instant"].filter((k) => q.get(k)).length;
  app.innerHTML = `<div class="wrap page">
    <div class="search-top">
      <h1>${q.get("category") ? t("cat." + q.get("category")) : q.get("q") ? t("search.for", { q: v("q") }) : t("search.title")}</h1>
      <div class="chips" role="list">
        <a role="listitem" class="chip ${q.get("category") ? "" : "on"}" href="#/explorer?${new URLSearchParams([...q].filter(([k]) => k !== "category" && k !== "page"))}">${t("search.all")}</a>
        ${CATS.map((c) => { const p = new URLSearchParams([...q].filter(([k]) => k !== "page")); p.set("category", c); return `<a role="listitem" class="chip ${q.get("category") === c ? "on" : ""}" href="#/explorer?${p}"><span class="chip-ill">${illo(c)}</span>${t("cat." + c)}</a>`; }).join("")}
      </div>
      <div class="toolbar">
        <button class="btn btn-line btn-sm" id="openf">${icon("filter")}${t("search.filters")}${active ? `<b class="cnt cnt-in">${active}</b>` : ""}</button>
        <span class="muted" id="count"></span>
        <span class="grow"></span>
        <label class="sort"><span class="sr">${t("search.sort")}</span><select id="sort">${["new", "price", "price_desc", "rating", "popular"].map((s) => `<option value="${s}" ${(q.get("sort") || "new") === s ? "selected" : ""}>${t("search.sort." + s)}</option>`).join("")}</select></label>
        ${viewSwitch()}
      </div>
    </div>
    <div id="sr">${skeleton()}</div>
    <div class="more" id="more"></div>
  </div>
  <div class="drawer" id="drawer" hidden><div class="drawer-scrim" data-close></div>
    <form class="drawer-panel" id="sf" role="dialog" aria-modal="true" aria-labelledby="fttl">
      <div class="drawer-head"><h2 id="fttl">${t("search.filters")}</h2><button type="button" class="icon-btn" data-close aria-label="${t("common.close")}">${icon("close")}</button></div>
      <div class="drawer-body">
        ${field(t("home.what"), `<input name="q" value="${v("q")}" placeholder="${t("home.what.ph")}">`)}
        ${field(t("search.category"), `<select name="category"><option value="">${t("search.all")}</option>${CATS.map((c) => `<option value="${c}" ${q.get("category") === c ? "selected" : ""}>${t("cat." + c)}</option>`).join("")}</select>`)}
        <div class="row2">
          ${field(t("search.province"), `<select name="province"><option value="">${t("search.all_f")}</option>${PROVINCES.map((p) => `<option value="${p}" ${q.get("province") === p ? "selected" : ""}>${t("prov." + p)}</option>`).join("")}</select>`)}
          ${field(t("search.city"), `<input name="city" list="lk-cities" value="${v("city")}">`)}
        </div>
        <div class="row2">
          ${field(t("search.from"), `<input type="date" name="start" min="${today}" value="${v("start")}">`)}
          ${field(t("search.to"), `<input type="date" name="end" min="${today}" value="${v("end")}">`)}
        </div>
        ${field(t("search.max"), `<div class="input-suffix"><input type="number" name="max" min="0" step="1" value="${v("max")}" inputmode="numeric"><span>€</span></div>`)}
        <div class="checks">
          ${toggle("deals", q.get("deals"), t("search.deals"))}
          ${toggle("instant", q.get("instant"), t("search.instant"))}
          ${toggle("free", q.get("free"), t("search.free"))}
        </div>
      </div>
      <div class="drawer-foot"><a class="btn btn-ghost" href="#/explorer">${t("search.reset")}</a><button class="btn btn-ink">${t("search.apply")}</button></div>
    </form></div>`;
  const drawer = $("#drawer");
  const openD = () => { drawer.hidden = false; requestAnimationFrame(() => drawer.classList.add("in")); $("#sf input").focus(); };
  const closeD = () => { drawer.classList.remove("in"); setTimeout(() => (drawer.hidden = true), 250); $("#openf").focus(); };
  $("#openf").onclick = openD;
  $$("[data-close]", drawer).forEach((b) => b.onclick = closeD);
  drawer.addEventListener("keydown", (e) => { if (e.key === "Escape") closeD(); });
  $("#sf").onsubmit = (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    for (const [k, val] of Object.entries(formData(e.target))) if (val === true) p.set(k, "1"); else if (val) p.set(k, val);
    if (q.get("sort")) p.set("sort", q.get("sort"));
    goTo("#/explorer?" + p);
  };
  $("#sort").onchange = (e) => { const p = new URLSearchParams(q); p.set("sort", e.target.value); p.delete("page"); goTo("#/explorer?" + p); };

  let page = 1, items = [];
  const per = S.view === "compact" ? 30 : 24;
  async function load() {
    const p = new URLSearchParams(q); p.set("page", page); p.set("per", per);
    const r = await api("/api/items?" + p);
    items = items.concat(r.items);
    $("#count").textContent = t("search.count", { n: r.total });
    $("#sr").innerHTML = items.length ? grid(items, S.view) : empty(t("search.none.t"), t("search.none"), `<a class="btn btn-line" href="#/explorer">${t("search.reset")}</a>`, "camping");
    $("#more").innerHTML = page < r.pages ? `<button class="btn btn-line" id="morebtn">${t("search.more")}</button>` : "";
    const mb = $("#morebtn"); if (mb) mb.onclick = () => { page++; mb.disabled = true; load(); };
  }
  $$("[data-view]").forEach((b) => b.onclick = () => {
    S.view = b.dataset.view; store.set("lk_view", S.view);
    $$("[data-view]").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
    const g = $("#sr .grid"); if (g) g.className = "grid grid-" + S.view;
  });
  await load();
}

async function pageDeals() {
  setMeta(t("deals.title"), t("meta.deals.d"));
  app.innerHTML = `<div class="wrap page">
    <div class="deals-head"><div><h1>${t("deals.title")}</h1><p class="lead">${t("deals.lead")}</p></div><div class="deals-art" aria-hidden="true">${illo("party")}</div></div>
    <div class="toolbar"><span class="muted" id="count"></span><span class="grow"></span>${viewSwitch()}</div>
    <div id="dl">${skeleton()}</div></div>`;
  const r = await api("/api/deals");
  $("#count").textContent = t("search.count", { n: r.items.length });
  const draw = () => $("#dl").innerHTML = r.items.length ? grid(r.items, S.view) : empty(t("deals.none.t"), t("deals.none"), `<a class="btn btn-line" href="#/explorer">${t("nav.explore")}</a>`, "party");
  draw();
  $$("[data-view]").forEach((b) => b.onclick = () => { S.view = b.dataset.view; store.set("lk_view", S.view); $$("[data-view]").forEach((x) => x.classList.toggle("on", x === b)); draw(); });
}

// ---------- Fiche objet ----------
async function pageItem(id, q) {
  app.innerHTML = `<div class="wrap page">${loading()}</div>`;
  const d = await api(`/api/items/${id}`);
  const it = d.item, o = d.owner;
  if (d.favorite) S.favs.add(id);
  const days = new Map(d.calendar.map((c) => [c.day, c]));
  const sel = { a: null, b: null };
  const tm = addDays(d.today, 1);
  setMeta(t("meta.item", { t: it.title, c: it.city }), t("meta.item.d", { t: it.title, c: it.city, p: it.price_day ? money(it.price_day) : t("card.free"), cat: t("cat." + it.category) }) + (it.description ? " " + it.description.slice(0, 120) : ""));
  const photos = it.photos;
  const fav = S.favs.has(id);
  app.innerHTML = `<div class="wrap page item-page">
    <nav class="crumbs" aria-label="${t("common.crumbs")}"><a href="#/explorer">${t("nav.explore")}</a>${icon("right")}<a href="#/location/${CAT_SLUG[it.category]}">${t("cat." + it.category)}</a>${icon("right")}<span>${esc(it.city)}</span></nav>
    ${it.status !== "active" ? `<p class="notice">${icon("eye")}${t("item.paused")}</p>` : ""}
    <div class="item-titlebar">
      <h1>${esc(it.title)}</h1>
      <div class="item-tools">
        <button class="btn btn-ghost btn-sm" id="share">${icon("share")}<span>${t("item.share")}</span></button>
        <button class="btn btn-ghost btn-sm fav-text ${fav ? "on" : ""}" data-fav="${id}" aria-pressed="${fav}">${icon("heart")}<span>${t("item.save")}</span></button>
        <a class="btn btn-ghost btn-sm report" href="${reportHref(it.title, location.href)}">${icon("help")}<span>${t("item.report")}</span></a>
      </div>
    </div>
    <p class="item-sub">${rating(o.rating, o.reviews)}<span class="dot-sep"></span>${icon("pin")}${esc(it.city)} (${esc(it.postal_code)}), ${t("prov." + it.province)}</p>
    <div class="gallery gallery-${Math.min(photos.length, 3)}">
      ${photos.length ? photos.slice(0, 3).map((p, i) => `<button type="button" class="gal-${i}" data-ph="${i}" aria-label="${t("item.photo_n", { n: i + 1 })}"><img src="${photoUrl(p)}" alt="${i ? "" : esc(it.title)}"></button>`).join("") + (photos.length > 3 ? `<span class="gal-more">+${photos.length - 3}</span>` : "")
        : `<div class="gal-ill" style="--bg:${ILLO_BG[it.category]}">${illo(it.category)}<span>${t("item.no_photo")}</span></div>`}
    </div>
    <div class="item-layout">
      <div class="item-main">
        <section class="owner-row">
          <a href="#/membre/${o.id}" class="owner-link">${avatar(o.name, o.avatar, "av-l")}<span><b>${t("item.owner_line", { n: esc(o.name) })}</b><small>${t("item.since", { d: dayFmt(o.since, { month: "long", year: "numeric" }) })} · ${t("item.owner_items", { n: o.items })}</small></span></a>
        </section>
        <ul class="perks">
          <li>${icon(it.instant_book ? "bolt" : "check")}<div><b>${t(it.instant_book ? "item.instant" : "item.request")}</b><small>${t(it.instant_book ? "item.instant.d" : "item.request.d")}</small></div></li>
          <li>${icon(d.pay_online ? "lock" : "euro")}<div><b>${t(d.pay_online ? "item.pay_online" : "item.pay_hand")}</b><small>${t(d.pay_online ? "item.pay_online.d" : "item.pay_hand.d")}</small></div></li>
          ${it.last_minute ? `<li>${icon("clock")}<div><b>${t("item.lastminute")}</b><small>${t("item.lastminute.d")}</small></div></li>` : ""}
          ${it.auto_promo ? `<li>${icon("tag")}<div><b>${t("item.autopromo", { p: it.auto_promo })}</b><small>${t("item.autopromo.d")}</small></div></li>` : ""}
          ${it.discount_3d || it.discount_7d ? `<li>${icon("calendar")}<div><b>${t("item.long")}</b><small>${[it.discount_3d ? t("item.long3", { p: it.discount_3d }) : "", it.discount_7d ? t("item.long7", { p: it.discount_7d }) : ""].filter(Boolean).join(" · ")}</small></div></li>` : ""}
        </ul>
        ${it.description ? `<section class="block"><h2>${t("item.description")}</h2><div class="desc">${esc(it.description).replace(/\n/g, "<br>")}</div></section>` : ""}
        <section class="block"><h2>${t("item.good_to_know")}</h2>
          <dl class="facts">
            <div><dt>${t("item.price")}</dt><dd>${it.price_day ? money(it.price_day) + " " + t("card.day") : t("card.free")}</dd></div>
            <div><dt>${t("item.deposit")}</dt><dd>${it.deposit ? money(it.deposit) : t("item.none_deposit")}${it.deposit && d.deposit_card ? `<small class="muted">${t("item.deposit_card")}</small>` : ""}</dd></div>
            <div><dt>${t("item.min_days")}</dt><dd>${t("item.days", { n: it.min_days })}</dd></div>
            <div><dt>${t("item.pickup")}</dt><dd>${esc(it.city)} (${esc(it.postal_code)})</dd></div>
          </dl>
          ${d.promos.length ? `<div class="promo-chips">${d.promos.map((p) => `<span class="pchip">${icon("tag")}${promoRange(p)}</span>`).join("")}</div>` : ""}
        </section>
        <section class="block" id="avail"><h2>${t("item.availability")}</h2><p class="muted">${t("item.pick_help")}</p><div id="cal" class="calbox"></div></section>
        <section class="block"><h2>${t("item.reviews")} ${o.reviews ? `<span class="h-count">${rating(o.rating, o.reviews)}</span>` : ""}</h2>
          ${d.reviews.length ? `<ul class="reviews">${d.reviews.map((r) => `<li>${avatar(r.author, "", "av-s")}<div><div class="rv-head"><b>${esc(r.author.split(" ")[0])}</b>${rating(r.rating)}<small>${dayFmt(r.created_at, { month: "long", year: "numeric" })}</small></div>${r.comment ? `<p>${esc(r.comment)}</p>` : ""}</div></li>`).join("")}</ul>` : hint(t("item.no_reviews"), it.category)}
        </section>
      </div>
      <aside class="item-side"><div class="book" id="bb"></div><p class="side-note">${icon("shield")}${t("item.trust")}</p></aside>
    </div>
    ${d.similar.length ? `<section class="sec"><div class="sec-head"><h2>${t("item.similar")}</h2>${railArrows()}</div>${rail(d.similar)}</section>` : ""}
  </div>
  ${d.mine ? "" : `<div class="m-bookbar"><div>${it.price_day ? `<b>${money(it.price_day)}</b> ${t("card.day")}` : `<b>${t("card.free")}</b>`}<small id="mbsel">${t("item.pick_short")}</small></div><a class="btn btn-ink" href="#bb" id="mbgo">${t("item.choose")}</a></div>`}`;

  wireRails(app);
  $("#share").onclick = async () => {
    const url = location.href;
    try { if (navigator.share) await navigator.share({ title: it.title, url }); else { await navigator.clipboard.writeText(url); toast(t("item.copied")); } } catch {}
  };
  $$(".gallery [data-ph]").forEach((b) => b.onclick = () => lightbox(photos, +b.dataset.ph));

  const selCls = (day) => {
    if (!sel.a) return "";
    const e = sel.b || sel.a;
    if (day === sel.a && day === e) return "sel sel-one";
    if (day === sel.a) return "sel sel-a";
    if (day === e) return "sel sel-b";
    return day > sel.a && day < e ? "sel-mid" : "";
  };
  const redraw = calendar($("#cal"), days, {
    mode: "pick", sel: selCls,
    onPick(day, render) {
      if (d.mine) return;
      if (!sel.a || sel.b || day < sel.a) { sel.a = day; sel.b = null; }
      else {
        let ok = true;
        for (let x = sel.a; x <= day; x = addDays(x, 1)) if (days.get(x)?.state !== "free") ok = false;
        if (ok) sel.b = day; else { sel.a = day; sel.b = null; }
      }
      render(); box();
    },
  });

  async function box() {
    const bb = $("#bb");
    if (d.mine) { bb.innerHTML = `<p>${t("item.mine")}</p><a class="btn btn-ink wide" href="#/espace/objet/${it.id}">${icon("edit")}${t("item.edit")}</a>`; return; }
    const head = `<div class="book-price">${it.price_day ? `<b>${money(it.price_day)}</b><span>${t("card.day")}</span>` : `<b>${t("card.free")}</b>`}</div>`;
    const end = sel.b || sel.a;
    const dates = `<div class="book-dates" role="group" aria-label="${t("item.dates")}">
      <button type="button" class="bd" data-goto="cal"><span>${t("search.from")}</span><b>${sel.a ? dayFmt(sel.a) : t("item.add_date")}</b></button>
      <button type="button" class="bd" data-goto="cal"><span>${t("search.to")}</span><b>${end ? dayFmt(end) : t("item.add_date")}</b></button></div>`;
    const lmFree = (day) => days.get(day)?.state === "free";
    const lm = (it.last_minute && lmFree(d.today)) || lmFree(tm)
      ? `<div class="lm"><p class="lm-t">${icon("clock")}${t("item.lm.title")}</p><p class="lm-d">${t("item.lm.help")}</p><div class="lm-btns">
          ${it.last_minute && lmFree(d.today) ? `<button type="button" class="pill-btn" data-lm="${d.today}">${t("item.lm.today")}${days.get(d.today).percent ? ` <em>−${days.get(d.today).percent} %</em>` : ""}</button>` : ""}
          ${lmFree(tm) ? `<button type="button" class="pill-btn" data-lm="${tm}">${t("item.lm.tomorrow")}${days.get(tm).percent ? ` <em>−${days.get(tm).percent} %</em>` : ""}</button>` : ""}
        </div></div>` : "";
    $("#mbsel") && ($("#mbsel").textContent = sel.a ? (sel.b && sel.b !== sel.a ? `${dayFmt(sel.a)} → ${dayFmt(sel.b)}` : dayFmt(sel.a)) : t("item.pick_short"));
    if (!sel.a) { bb.innerHTML = `${head}${dates}<p class="muted small">${t("item.pick")}</p>${lm}`; wire(); return; }
    bb.innerHTML = `${head}${dates}<div id="qt">${loading()}</div>`;
    wire();
    try {
      const r = await api(`/api/items/${id}/quote?start=${sel.a}&end=${end}`);
      const qd = r.quote, n = qd.days.length;
      $("#qt").innerHTML = `<dl class="qt">
          ${it.price_day ? `<div><dt>${t("item.price_days", { p: money(it.price_day), n })}</dt><dd>${money(qd.full)}</dd></div>` : ""}
          ${qd.promo_discount ? `<div class="disc"><dt>${t("item.promo_disc")}</dt><dd>−${money(qd.promo_discount)}</dd></div>` : ""}
          ${qd.long_discount ? `<div class="disc"><dt>${t("item.long_disc", { p: qd.long_percent })}</dt><dd>−${money(qd.long_discount)}</dd></div>` : ""}
          ${qd.fee ? `<div><dt>${qd.fee_min ? t("item.fee_min") : t("item.fee", { p: qd.fee_percent })} <button type="button" class="info" aria-label="${t("item.fee.why")}" title="${t("item.fee.why")}">${icon("help")}</button></dt><dd>${money(qd.fee)}</dd></div>` : ""}
          <div class="tot"><dt>${t("item.total")}</dt><dd>${qd.to_pay ? money(qd.to_pay) : t("card.free")}</dd></div>
        </dl>
        ${qd.deposit ? `<p class="small muted dep">${icon("lock")}${t(d.deposit_card ? "item.deposit_card_note" : "item.deposit_note", { d: money(qd.deposit) })}</p>` : ""}
        ${r.available ? `<div class="book-actions">
            <button class="btn btn-ink wide" id="booknow">${it.instant_book ? t("item.book") : t("item.ask")}</button>
            <button class="btn btn-line wide" id="tocart">${icon("bag")}${t("cart.add")}</button></div>
          <p class="small muted center">${t((it.instant_book ? "item.after_instant" : "item.after_request") + (d.pay_online && qd.to_pay ? "_pay" : ""))}</p>${idNote()}`
        : `<p class="err">${t("item.unavailable")}</p>`}`;
      const line = { item_id: id, title: it.title, photo: photos[0] || null, category: it.category, city: it.city, start: sel.a, end, price_day: it.price_day, instant: it.instant_book };
      const tc = $("#tocart");
      if (tc) tc.onclick = () => { addToCart(line); toast(t("cart.added")); tc.innerHTML = `${icon("check")}${t("cart.in")}`; tc.onclick = () => (goTo("#/panier")); };
      const bn = $("#booknow");
      if (bn) bn.onclick = () => {
        if (!S.me) { addToCart(line); goTo("#/connexion?next=/panier"); return; }
        addToCart(line); goTo("#/panier?focus=" + id);
      };
    } catch (err) { $("#qt").innerHTML = `<p class="err">${errText(err)}</p>`; }
  }
  function wire() {
    $$("[data-lm]").forEach((b) => b.onclick = () => { sel.a = sel.b = b.dataset.lm; redraw(); box(); });
    $$("[data-goto]").forEach((b) => b.onclick = () => $("#avail").scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  const mb = $("#mbgo");
  if (mb) mb.onclick = (e) => { e.preventDefault(); (sel.a ? $("#bb") : $("#avail")).scrollIntoView({ behavior: "smooth", block: "start" }); };
  const pre = q.get("start");
  if (pre && days.get(pre)?.state === "free") { sel.a = pre; const e = q.get("end"); if (e && e >= pre) sel.b = e; redraw(); }
  box();
}

function lightbox(photos, i) {
  const el = document.createElement("div");
  el.className = "lightbox"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
  const draw = () => el.innerHTML = `<button class="lb-x icon-btn" aria-label="${t("common.close")}">${icon("close")}</button>
    <button class="lb-p icon-btn" aria-label="${t("cal.prev")}">${icon("left")}</button><img src="${photoUrl(photos[i])}" alt=""><button class="lb-n icon-btn" aria-label="${t("cal.next")}">${icon("right")}</button><span class="lb-c">${i + 1} / ${photos.length}</span>`;
  const go = (d) => { i = (i + d + photos.length) % photos.length; draw(); bind(); };
  const close = () => { el.remove(); document.removeEventListener("keydown", key); };
  const key = (e) => { if (e.key === "Escape") close(); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
  const bind = () => { $(".lb-x", el).onclick = close; $(".lb-p", el).onclick = () => go(-1); $(".lb-n", el).onclick = () => go(1); $(".lb-x", el).focus(); };
  draw(); document.body.append(el); bind(); document.addEventListener("keydown", key);
  el.addEventListener("click", (e) => { if (e.target === el) close(); });
}

// ---------- Panier ----------
async function pageCart(q) {
  app.innerHTML = `<div class="wrap page narrow-page"><h1>${t("cart.title")}</h1><div id="cl">${loading()}</div></div>`;
  if (!S.cart.length) {
    $("#cl").innerHTML = empty(t("cart.empty.t"), t("cart.empty"), `<a class="btn btn-ink" href="#/explorer">${t("nav.explore")}</a>`, "moving");
    return;
  }
  const quotes = await Promise.all(S.cart.map((l) => api(`/api/items/${l.item_id}/quote?start=${l.start}&end=${l.end}`).catch(() => null)));
  const total = quotes.reduce((s, r) => s + (r && r.available ? r.quote.to_pay : 0), 0);
  const fees = quotes.reduce((s, r) => s + (r && r.available ? r.quote.fee : 0), 0);
  const deposits = quotes.reduce((s, r) => s + (r && r.available ? r.quote.deposit : 0), 0);
  $("#cl").innerHTML = `<div class="cart-layout"><form id="cf" class="cart-lines">
    ${S.cart.map((l, i) => { const r = quotes[i]; const ok = r && r.available; return `<div class="cart-line ${ok ? "" : "ko"} ${q.get("focus") === l.item_id ? "focus" : ""}">
      <a class="cl-img" href="#/objet/${l.item_id}" style="--bg:${ILLO_BG[l.category]}">${l.photo ? `<img src="${photoUrl(l.photo)}" alt="">` : illo(l.category)}</a>
      <div class="cl-body">
        <div class="cl-top"><a href="#/objet/${l.item_id}"><b>${esc(l.title)}</b></a><button type="button" class="icon-btn icon-btn-s" data-rm="${i}" aria-label="${t("cart.remove")}">${icon("trash")}</button></div>
        <p class="muted small">${icon("calendar")}${l.start === l.end ? dayFmt(l.start) : `${dayFmt(l.start)} → ${dayFmt(l.end)}`} · ${esc(l.city)} · ${l.instant ? t("card.instant") : t("cart.needs_ok")}</p>
        ${ok ? `<p class="cl-price">${money(r.quote.to_pay)}${r.quote.discount ? ` <span class="red small">−${money(r.quote.discount)}</span>` : ""}</p>
          <label class="field cl-msg"><span class="field-l">${t("item.message")}</span><textarea name="m${i}" rows="2" maxlength="1500" placeholder="${t("item.message.ph")}"></textarea></label>`
        : `<p class="err">${t("item.unavailable")}</p>`}
      </div></div>`; }).join("")}
  </form>
  <aside class="cart-sum">
    <h2>${t("bk.summary")}</h2>
    <dl class="qt">
      <div><dt>${t("cart.lines", { n: quotes.filter((r) => r && r.available).length })}</dt><dd>${money(total - fees)}</dd></div>
      ${fees ? `<div><dt>${t("cart.fees")}</dt><dd>${money(fees)}</dd></div>` : ""}
      <div class="tot"><dt>${t("item.total")}</dt><dd>${money(total)}</dd></div>
    </dl>
    ${deposits ? `<p class="small muted dep">${icon("lock")}${t("cart.deposits", { d: money(deposits) })}</p>` : ""}
    ${S.me && idNeeded() ? `<div class="id-box">${icon("shield")}<div><b>${t("id.cart.t")}</b><p class="small">${S.identity.fee ? t("id.cart.d", { f: money(S.identity.fee) }) : t("id.cart.free")}</p></div></div>
    <a class="btn btn-ink wide" href="#/verification?next=${encodeURIComponent("/panier")}">${t("id.cart.go")}</a>`
    : `<button class="btn btn-ink wide" id="send" ${quotes.some((r) => r && r.available) ? "" : "disabled"}>${S.me ? t("cart.send") : t("item.login_to_book")}</button>`}
    <p class="small muted">${t("cart.how")}</p>
  </aside></div>`;
  $$("[data-rm]").forEach((b) => b.onclick = () => { S.cart.splice(+b.dataset.rm, 1); saveCart(); pageCart(q); });
  if ($("#send")) $("#send").onclick = async (e) => {
    if (!S.me) { goTo("#/connexion?next=/panier"); return; }
    const btn = e.currentTarget; btn.disabled = true;
    const f = formData($("#cf"));
    const lines = S.cart.map((l, i) => ({ item_id: l.item_id, start_day: l.start, end_day: l.end, message: f["m" + i] || "" })).filter((_, i) => quotes[i] && quotes[i].available);
    try {
      const r = await api("/api/bookings/batch", { method: "POST", json: { lines } });
      const ok = r.results.filter((x) => x.id);
      if (!ok.length && r.results.some((x) => CERT_ERRORS.includes(x.error))) { await refreshMe(); goTo("#/verification?next=" + encodeURIComponent("/panier")); return; }
      const titles = Object.fromEntries(S.cart.map((l) => [l.item_id, l.title]));
      const due = ok.filter((x) => x.payment_status === "due");
      const sent = new Set(ok.map((x) => x.item_id));
      S.cart = S.cart.filter((l) => !sent.has(l.item_id)); saveCart();
      await refreshMe(); header();
      const bad = r.results.filter((x) => x.error);
      app.innerHTML = `<div class="wrap page narrow-page"><div class="done">
        ${illo("party", "done-illo")}<h1>${t(ok.length ? "cart.done.t" : "cart.fail.t")}</h1>
        <p class="lead">${t("cart.done", { n: ok.length })}</p>
        ${bad.length ? `<p class="err">${bad.map((x) => errText({ message: x.error })).join(" · ")}</p>` : ""}
        ${due.length ? `<section class="pay-box"><h2>${icon("lock")}${t("pay.cart.t")}</h2><p class="small">${t("pay.cart.d")}</p><ul class="pay-list">${due.map((x) => `<li><span>${esc(titles[x.item_id] || "")}</span><b>${money(x.to_pay)}</b><button class="btn btn-ink btn-sm" data-pay="${x.id}">${t("pay.btn.short")}</button></li>`).join("")}</ul></section>` : ""}
        <div class="row-btns center-btns">${ok.length === 1 ? `<a class="btn btn-ink" href="#/reservation/${ok[0].id}">${t("cart.see_one")}</a>` : ""}<a class="btn ${ok.length === 1 ? "btn-line" : "btn-ink"}" href="#/espace?tab=rentals">${t("cart.see_all")}</a></div>
      </div></div>`;
      $$("[data-pay]").forEach((pb) => pb.onclick = () => goPay(pb.dataset.pay, pb));
    } catch (err) { toast(errText(err), "err"); btn.disabled = false; }
  };
}

// ---------- Vérification d'identité (badge Membre vérifié) ----------
const idNeeded = () => !!(S.identity && S.identity.required && !S.identity.verified);
const vbadge = (on) => (on ? `<span class="vbadge" title="${t("id.badge.title")}">${icon("shield")}${t("id.badge")}</span>` : "");
function idNote() {
  if (!S.identity || !S.identity.required || S.identity.verified) return "";
  return `<p class="id-note">${icon("shield")}<span>${S.identity.fee ? t("id.item_note", { f: money(S.identity.fee) }) : t("id.item_note.free")} <a href="#/verification">${t("id.more")}</a></span></p>`;
}
const ID_ERRORS = ["no_birth", "selfie_face_mismatch", "document_expired", "document_type_not_supported", "consent_declined", "abandoned", "canceled", "underage"];

async function pageVerify(q) {
  const back = q.get("next") && q.get("next").startsWith("/") ? q.get("next") : "";
  if (!S.me) { goTo("#/connexion?next=" + encodeURIComponent("/verification" + (back ? "?next=" + encodeURIComponent(back) : ""))); return; }
  document.title = `${t("id.title")} · Yuniid`;
  app.innerHTML = `<div class="wrap page narrow-page">${loading()}</div>`;
  if (back) sessionStorage.setItem("yu-id-next", back);
  const next = back || sessionStorage.getItem("yu-id-next") || "";
  let d = await api("/api/me/identity" + (q.get("retour") ? "?sync=1" : ""));
  // Au retour de Stripe, la vérification peut prendre quelques secondes.
  for (let i = 0; q.get("retour") && i < 6 && (d.identity.status === "processing" || (q.get("paye") && !d.identity.fee_paid)); i++) {
    await new Promise((r) => setTimeout(r, 2500));
    d = await api("/api/me/identity?sync=1");
  }
  const id = d.identity;
  S.identity = { ...(S.identity || {}), ...id };
  if (id.birth_needed) {
    setMeta(t("age.title"));
    app.innerHTML = `<div class="wrap page narrow-page id-page">
      <h1>${t("age.title")}</h1><p class="lead">${t("age.lead")}</p>
      <form id="agef" class="age-form" novalidate>${birthField()}<p class="err" id="ageerr" role="alert"></p>
        <button class="btn btn-ink wide">${t("age.save")}</button></form>
      <p class="small muted id-privacy">${icon("lock")}<span>${t("age.privacy")}</span></p></div>`;
    $("#agef").onsubmit = async (e) => {
      e.preventDefault();
      const b = e.target.querySelector("button"); b.disabled = true;
      try {
        await api("/api/me/birth", { method: "PUT", json: formData(e.target) });
        await refreshMe();
        if (!needsCert() && next) { sessionStorage.removeItem("yu-id-next"); toast(t("age.done")); goTo("#" + next, true); return; }
        await pageVerify(q);
      } catch (err) { $("#ageerr").textContent = errText(err); b.disabled = false; }
    };
    return;
  }
  const free = !id.fee_paid && !id.fee, fee = money(id.fee);
  const step = (n, done, title, desc) => `<li class="${done ? "done" : ""}"><span class="id-n">${done ? icon("check") : n}</span><div><b>${title}</b><p class="small muted">${desc}</p></div></li>`;
  let state = "";
  if (id.status === "verified") {
    sessionStorage.removeItem("yu-id-next");
    app.innerHTML = `<div class="wrap page narrow-page"><div class="done">
      <div class="id-ok">${icon("shield")}</div><h1>${t("id.ok.t")}</h1>
      <p class="lead">${t("id.ok.d", { n: esc(id.name || S.me.name) })}</p>${vbadge(true)}
      <div class="row-btns center-btns">${next ? `<a class="btn btn-ink" href="#${esc(next)}">${t("id.ok.continue")}</a>` : `<a class="btn btn-ink" href="#/explorer">${t("nav.explore")}</a>`}</div>
    </div></div>`;
    return;
  }
  if (id.status === "refused") state = `<div class="id-state err">${icon("help")}<p>${t(id.error === "underage" ? "id.refused.age" : "id.refused")}</p></div>`;
  else if (id.status === "processing") state = `<div class="id-state">${icon("clock")}<p>${t("id.processing")}</p></div>`;
  else if (id.status === "requires_input") state = `<div class="id-state warn">${icon("help")}<p>${t("id.err." + (ID_ERRORS.includes(id.error) ? id.error : "other"))} ${t("id.attempts", { n: id.attempts_left })}</p></div>`;
  else if (q.get("retour") && q.get("paye") && id.fee_paid) state = `<div class="id-state ok">${icon("check")}<p>${t("id.paid")}</p></div>`;
  const canGo = id.required && !["refused", "processing"].includes(id.status);
  app.innerHTML = `<div class="wrap page narrow-page id-page">
    <h1>${t("id.title")}</h1>
    <p class="lead">${t("id.lead")}</p>
    ${state}
    <section class="id-fee">
      <div class="id-fee-amt"><b>${id.fee_paid ? (id.paid_amount ? money(id.paid_amount) : t("id.free.word")) : free ? t("id.free.word") : fee}</b><span>${t(id.fee_paid ? "id.fee.paid" : free ? "id.free.badge" : "id.fee.once")}</span></div>
      <p>${free ? t("id.free.d", { n: id.free_left, f: money(id.base_fee) }) : t("id.fee.d")}</p>
    </section>
    <ol class="id-steps">
      ${free ? step(1, false, t("id.free.s1.t"), t("id.free.s1.d")) : step(1, id.fee_paid, t("id.s1.t", { f: fee }), t("id.s1.d"))}
      ${step(2, false, t("id.s2.t"), t("id.s2.d"))}
      ${step(3, false, t("id.s3.t"), t("id.s3.d"))}
      ${step(4, false, t("id.s4.t"), t("id.s4.d"))}
    </ol>
    <p class="small muted id-privacy">${icon("lock")}<span>${t("id.privacy")}</span></p>
    ${!id.required ? `<div class="id-state">${icon("shield")}<p>${t("id.off")}</p></div>${next ? `<a class="btn btn-ink wide" href="#${esc(next)}">${t("id.ok.continue")}</a>` : ""}` : canGo ? `<button class="btn btn-ink wide" id="idgo">${id.fee_paid ? t(id.status === "requires_input" ? "id.retry" : "id.start") : free ? t("id.start") : t("id.pay", { f: fee })}</button>` : ""}
    ${!id.fee_paid && !free && canGo ? `<p class="small muted center">${t("id.pay.note")}</p>` : ""}
  </div>`;
  const go = $("#idgo");
  if (go) go.onclick = async () => {
    go.disabled = true;
    try {
      if (!id.fee_paid) {
        const r = await api("/api/me/identity/pay", { method: "POST" });
        if (r.url) { location.href = r.url; return; }
      }
      const s = await api("/api/me/identity/start", { method: "POST" });
      location.href = s.url;
    } catch (err) { toast(errText(err), "err"); go.disabled = false; }
  };
}

// ---------- Membre ----------
async function pageMember(id) {
  app.innerHTML = `<div class="wrap page">${loading()}</div>`;
  const [d, list] = await Promise.all([api(`/api/users/${id}`), api(`/api/items?owner=${id}&per=60`)]);
  const u = d.user;
  setMeta(u.name, t("meta.member.d", { n: u.name, c: u.city }));
  app.innerHTML = `<div class="wrap page">
    <div class="member-head">${avatar(u.name, u.avatar, "av-xl")}
      <div><h1>${esc(u.name)}</h1>${vbadge(u.verified)}<p class="muted">${icon("pin")}${esc(u.city)} · ${t("item.since", { d: dayFmt(u.since, { month: "long", year: "numeric" }) })}</p><div class="rv-split"><span>${t("rv.as_owner_l")} ${rating(u.as_owner.rating, u.as_owner.reviews)}</span><span>${t("rv.as_renter_l")} ${rating(u.as_renter.rating, u.as_renter.reviews)}</span></div>${u.bio ? `<p class="bio">${esc(u.bio)}</p>` : ""}</div></div>
    <section class="sec"><div class="sec-head"><h2>${t("user.items", { n: esc(u.name) })}</h2></div>${list.items.length ? grid(list.items) : hint(t("user.none"), "diy")}</section>
    <section class="sec"><h2>${t("user.reviews")}</h2>${d.reviews.length ? `<ul class="reviews">${d.reviews.map((r) => `<li>${avatar(r.author, "", "av-s")}<div><div class="rv-head"><b>${esc(r.author)}</b>${rating(r.rating)}<small>${t(r.as_role === "owner" ? "rv.from_renter" : "rv.from_owner")}${r.item ? " · " + esc(r.item) : ""}</small></div>${r.comment ? `<p>${esc(r.comment)}</p>` : ""}</div></li>`).join("")}</ul>` : hint(t("item.no_reviews"), "party")}</section>
  </div>`;
}

// ---------- Connexion ----------
function authShell(inner, art = "diy") {
  return `<div class="auth"><div class="auth-art" aria-hidden="true"><div class="bubble">${t("auth.bubble")}</div>${illo(art)}</div><div class="auth-card">${inner}</div></div>`;
}
function pageAuth(mode, q) {
  const next = q.get("next") || "/espace";
  if (S.me) { goTo("#" + next); return; }
  const signup = mode === "signup";
  app.innerHTML = authShell(`<form id="af" novalidate>
    <h1>${t(signup ? "auth.signup.title" : "auth.login.title")}</h1>
    <p class="muted">${t(signup ? "auth.signup.lead" : "auth.login.lead")}</p>
    ${signup ? field(t("auth.name"), `<input name="name" required autocomplete="name">`) : ""}
    ${field(t("auth.email"), `<input name="email" type="email" required autocomplete="email">`)}
    ${field(t("auth.password"), `<div class="pw"><input name="password" type="password" required minlength="${signup ? 8 : 1}" autocomplete="${signup ? "new-password" : "current-password"}"><button type="button" class="pw-eye" aria-label="${t("auth.show")}">${icon("eye")}</button></div>`, signup ? t("auth.password.help") : "")}
    ${signup ? cityField("", "", false) + birthField() : `<a class="small forgot" href="#/mot-de-passe-oublie">${t("auth.forgot")}</a>`}
    <p class="err" id="aerr" role="alert"></p>
    <button class="btn btn-ink wide">${t(signup ? "auth.signup" : "auth.login")}</button>
    <p class="small center switch">${t(signup ? "auth.to_login" : "auth.to_signup")}</p>
    ${signup ? `<p class="small muted center">${t("auth.terms", { c: `<a href="#/legal/conditions">${t("auth.terms.c")}</a>`, p: `<a href="#/legal/confidentialite">${t("auth.terms.p")}</a>` })}</p>` : ""}
  </form>`, signup ? "garden" : "diy");
  const f = $("#af");
  $$(".switch a", f).forEach((a) => a.setAttribute("href", a.getAttribute("href") + "?next=" + encodeURIComponent(next)));
  $(".pw-eye", f).onclick = (e) => { const i = f.password; i.type = i.type === "password" ? "text" : "password"; e.currentTarget.classList.toggle("on"); };
  if (signup) wireCity(f);
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = f.querySelector("button.btn"); btn.disabled = true;
    try {
      await api(`/api/auth/${signup ? "signup" : "login"}`, { method: "POST", json: { ...formData(f), lang: S.lang, origin: visitOrigin() }, auth: false });
      await refreshMe();
      goTo("#" + next);
    } catch (err) { $("#aerr").textContent = errText(err); btn.disabled = false; }
  };
}
function pageForgot() {
  app.innerHTML = authShell(`<form id="ff"><h1>${t("auth.forgot.title")}</h1><p class="muted">${t("auth.forgot.lead")}</p>
    ${field(t("auth.email"), `<input name="email" type="email" required autocomplete="email">`)}
    <p class="err" id="ferr" role="alert"></p><button class="btn btn-ink wide">${t("auth.forgot.send")}</button>
    <p class="small center"><a href="#/connexion">${t("common.back")}</a></p></form>`, "other");
  $("#ff").onsubmit = async (e) => {
    e.preventDefault();
    try {
      const r = await api("/api/auth/forgot", { method: "POST", json: formData(e.target), auth: false });
      $(".auth-card").innerHTML = `<h1>${t("auth.forgot.sent.t")}</h1><p>${t(r.email_enabled ? "auth.forgot.sent" : "auth.forgot.off")}</p><a class="btn btn-line" href="#/connexion">${t("auth.login")}</a>`;
    } catch (err) { $("#ferr").textContent = errText(err); }
  };
}
function pageReset(q) {
  app.innerHTML = authShell(`<form id="rf"><h1>${t("auth.reset.title")}</h1>
    ${field(t("auth.new_password"), `<input name="password" type="password" required minlength="8" autocomplete="new-password">`, t("auth.password.help"))}
    <p class="err" id="rerr" role="alert"></p><button class="btn btn-ink wide">${t("auth.reset.save")}</button></form>`, "other");
  $("#rf").onsubmit = async (e) => {
    e.preventDefault();
    try { await api("/api/auth/reset", { method: "POST", json: { token: q.get("token"), password: e.target.password.value }, auth: false }); await refreshMe(); toast(t("auth.reset.done")); goTo("#/espace"); }
    catch (err) { $("#rerr").textContent = errText(err); }
  };
}

// ---------- Espace personnel ----------
const TABS = [["overview", "home"], ["items", "box"], ["requests", "inbox"], ["rentals", "calendar"], ["messages", "chat"], ["favorites", "heart"], ["earnings", "euro"], ["settings", "settings"]];
const statusPill = (s) => `<span class="st st-${s}">${t("bk.status." + s)}</span>`;
const payPill = (b) => ["due", "paid", "transferred", "refunded"].includes(b.payment_status) && (b.payment_status !== "due" || b.status === "accepted")
  ? `<span class="st st-pay-${b.payment_status}">${icon(b.payment_status === "due" ? "clock" : b.payment_status === "refunded" ? "left" : "check")}${t("pay.st." + b.payment_status)}</span>` : "";
const payDue = (b) => b.status === "accepted" && b.payment_status === "due";
const todayStr = () => new Date().toLocaleDateString("en-CA");
const checkDue = (b) => b.status === "accepted" && !b.pickup_done && b.start_day <= todayStr() && b.payment_status !== "due" && b.deposit_status !== "card_needed";
const cardDue = (b) => b.status === "accepted" && b.payment_status !== "due" && ["card_needed", "failed"].includes(b.deposit_status);
const DEP_PILL = { card_needed: ["clock", "dep.st.card_needed"], card_saved: ["lock", "dep.st.card_saved"], held: ["lock", "dep.st.held"], failed: ["close", "dep.st.failed"], released: ["check", "dep.st.released"], claimed: ["euro", "dep.st.claimed"] };
const depPill = (b) => b.deposit_hold && DEP_PILL[b.deposit_status] && (b.status === "accepted" || b.status === "completed")
  ? `<span class="st st-dep-${b.deposit_status}">${icon(DEP_PILL[b.deposit_status][0])}${t(DEP_PILL[b.deposit_status][1])}</span>` : "";
async function goCard(id, btn) {
  if (btn) btn.disabled = true;
  try { const r = await api(`/api/bookings/${id}/deposit-card`, { method: "POST" }); location.href = r.url; }
  catch (e) { toast(errText(e), "err"); if (btn) btn.disabled = false; }
}
async function goPay(id, btn) {
  if (btn) btn.disabled = true;
  try { const r = await api(`/api/bookings/${id}/pay`, { method: "POST" }); location.href = r.url; }
  catch (e) { toast(errText(e), "err"); if (btn) btn.disabled = false; }
}
function bookingRow(b, role) {
  const other = role === "owner" ? t("bk.with_renter", { n: esc(b.renter_name) }) : t("bk.with_owner", { n: esc(b.owner_name) });
  const acts = role === "owner" && b.status === "pending"
    ? `<button class="btn btn-ink btn-sm" data-act="accept" data-id="${b.id}">${t("bk.accept")}</button><button class="btn btn-ghost btn-sm" data-act="decline" data-id="${b.id}">${t("bk.decline")}</button>`
    : role === "renter" && payDue(b) ? `<a class="btn btn-ink btn-sm" href="#/reservation/${b.id}">${icon("lock")}${t("pay.btn.short")}</a>`
    : role === "renter" && cardDue(b) ? `<a class="btn btn-ink btn-sm" href="#/reservation/${b.id}">${icon("lock")}${t("dep.btn.short")}</a>`
    : role === "renter" && checkDue(b) ? `<a class="btn btn-ink btn-sm" href="#/reservation/${b.id}">${icon("camera")}${t("chk.todo")}</a>`
    : b.can_review ? `<a class="btn btn-ink btn-sm" href="#/reservation/${b.id}?avis=1">${icon("star")}${t("rv.leave")}</a>` : "";
  return `<li class="row-item">
    <a class="ri-img" href="#/reservation/${b.id}">${b.item_photo ? `<img src="${photoUrl(b.item_photo)}" alt="" loading="lazy">` : icon("box")}</a>
    <div class="ri-body"><a href="#/reservation/${b.id}"><b>${esc(b.item_title)}</b></a>
      <span class="muted small">${other} · ${b.start_day === b.end_day ? dayFmt(b.start_day) : `${dayFmt(b.start_day)} → ${dayFmt(b.end_day)}`} · ${b.total ? money(b.total + (role === "renter" ? b.fee : 0)) : t("card.free")}</span>
      <span class="ri-tags">${statusPill(b.status)}${b.can_review ? `<span class="st st-rv">${icon("star")}${t("rv.until", { d: dayFmt(b.review_until, { weekday: "short", day: "numeric", month: "short" }) })}</span>` : ""}${payPill(b)}${depPill(b)}${role === "renter" && checkDue(b) ? `<span class="st st-lm">${icon("camera")}${t("chk.todo")}</span>` : ""}${b.last_minute && b.status === "pending" ? `<span class="st st-lm">${icon("clock")}${t("bk.lastminute")}</span>` : ""}${b.unread ? `<span class="st st-msg">${icon("chat")}${b.unread}</span>` : ""}</span>
    </div>
    <div class="ri-acts">${acts}<a class="btn btn-ghost btn-sm" href="#/reservation/${b.id}">${t("bk.open")}</a></div></li>`;
}
function wireBookingActions(root, after) {
  $$("[data-act]", root).forEach((b) => b.onclick = async () => {
    b.disabled = true;
    try { await api(`/api/bookings/${b.dataset.id}/action`, { method: "POST", json: { action: b.dataset.act } }); toast(t("bk.done." + b.dataset.act)); await refreshMe(); paintCounts(); after(); }
    catch (e) { toast(errText(e), "err"); b.disabled = false; }
  });
}

// ---------- Paiements en ligne : inscription dans Yuniid (comme Vinted) ----------
// IBAN : clé de contrôle modulo 97, vérifiée avant l'envoi.
const cleanIban = (v) => String(v || "").replace(/\s+/g, "").toUpperCase();
function ibanOk(v) {
  const iban = cleanIban(v);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) return false;
  const r = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let m = 0; for (const d of r) m = (m * 10 + Number(d)) % 97;
  return m === 1;
}
const groupIban = (v) => cleanIban(v).replace(/(.{4})/g, "$1 ").trim();
function payoutForm(po) {
  const [first, ...rest] = (S.me.name || "").split(" ");
  const maxDob = new Date(Date.now() - 18 * 365.25 * 864e5).toISOString().slice(0, 10);
  return `<section class="panel payouts payouts-form" id="po-panel"><div class="panel-head">${icon("piggy")}<div>
      <h2>${t("po.none.t")}</h2><p>${t("po.none.d", { p: po.fee_percent || 0 })}</p></div></div>
    <form class="form po-form" id="po-form" novalidate>
      <div class="row2">${field(t("po.first"), `<input name="first_name" required autocomplete="given-name" value="${esc(first || "")}">`)}${field(t("po.last"), `<input name="last_name" required autocomplete="family-name" value="${esc(rest.join(" "))}">`)}</div>
      ${field(t("po.dob"), `<input name="dob" type="date" required autocomplete="bday" max="${maxDob}">`)}
      ${field(t("po.line1"), `<input name="line1" required autocomplete="address-line1" placeholder="${t("po.line1.ph")}">`)}
      ${cityField(S.me.city || "", S.me.postal_code || "")}
      ${field(t("po.phone"), `<input name="phone" type="tel" required autocomplete="tel" value="${esc(S.me.phone || "")}" placeholder="0470 12 34 56">`)}
      ${field(t("po.iban"), `<input name="iban" required autocomplete="off" spellcheck="false" placeholder="BE68 5390 0754 7034">`, t("po.iban.help"))}
      <label class="check-line"><input type="checkbox" name="accept"><span>${t("po.accept", { l: `<a href="https://stripe.com/fr-be/legal/connect-account" target="_blank" rel="noopener">${t("po.accept.link")}</a>` })}</span></label>
      <button class="btn btn-ink btn-lg wide">${icon("piggy")}${t("po.start")}</button>
      <p class="small muted po-why">${icon("shield")}<span>${t("po.why")}</span></p>
    </form></section>`;
}
function docPanel() {
  return `<section class="panel payouts payouts-document" id="po-panel"><div class="panel-head">${icon("shield")}<div>
      <h2>${t("po.document.t")}</h2><p>${t("po.document.d")}</p></div></div>
    <div class="doc-sides">${["front", "back"].map((side) => `<label class="chk-add doc-side" data-side="${side}">${icon("camera")}<span>${t("po.doc." + side)}</span><input type="file" accept="image/jpeg,image/png" hidden></label>`).join("")}</div>
    <p class="small muted po-why">${icon("lock")}<span>${t("po.doc.why")}</span></p></section>`;
}
function wirePayouts(el, reload) {
  const f = $("#po-form", el);
  if (f) {
    wireCity(f);
    f.iban.addEventListener("blur", () => { if (f.iban.value) f.iban.value = groupIban(f.iban.value); });
    f.onsubmit = async (e) => {
      e.preventDefault();
      const v = formData(f);
      if (!v.first_name.trim() || !v.last_name.trim()) { toast(t("err.name_required"), "err"); return; }
      if (!v.dob) { toast(t("err.bad_dob"), "err"); f.dob.focus(); return; }
      if (!ibanOk(v.iban)) { toast(t("err.bad_iban"), "err"); f.iban.focus(); return; }
      if (!v.accept) { toast(t("err.accept_required"), "err"); return; }
      const btn = $("button.btn-ink", f); btn.disabled = true;
      try {
        const r = await api("/api/me/payouts", { method: "POST", json: { ...v, iban: cleanIban(v.iban), accept: true } });
        toast(t(r.ready ? "po.done" : (r.needs || []).includes("document") ? "po.document.t" : "po.verifying.t"));
        await refreshMe(); reload();
      } catch (err) { toast(errText(err), "err"); btn.disabled = false; }
    };
  }
  $$(".doc-side input", el).forEach((inp) => inp.onchange = async () => {
    const file = inp.files[0]; if (!file) return;
    const lab = inp.closest(".doc-side"); lab.classList.add("busy");
    try {
      const blob = await shrink(file, 2200);
      await api(`/api/me/payouts/document?side=${lab.dataset.side}`, { method: "POST", blob });
      lab.classList.remove("busy"); lab.classList.add("done"); $("span", lab).textContent = t("po.doc.sent");
      if ($$(".doc-side.done", el).length === 2) { toast(t("po.doc.thanks")); setTimeout(reload, 900); }
    } catch (err) { lab.classList.remove("busy"); toast(errText(err), "err"); }
  });
  const ib = $("#po-iban", el), ibf = $("#po-iban-f", el);
  if (ib && ibf) {
    ib.onclick = () => { ibf.hidden = false; ib.hidden = true; ibf.iban.focus(); };
    $("#po-iban-x", el).onclick = () => { ibf.hidden = true; ib.hidden = false; };
    ibf.iban.addEventListener("blur", () => { if (ibf.iban.value) ibf.iban.value = groupIban(ibf.iban.value); });
    ibf.onsubmit = async (e) => {
      e.preventDefault();
      if (!ibanOk(ibf.iban.value)) { toast(t("err.bad_iban"), "err"); return; }
      try { await api("/api/me/payouts/iban", { method: "PUT", json: { iban: cleanIban(ibf.iban.value) } }); toast(t("po.iban.done")); reload(); }
      catch (err) { toast(errText(err), "err"); }
    };
  }
}

async function pageSpace(q) {
  if (!S.me) { goTo("#/connexion?next=/espace"); return; }
  const tab = TABS.some(([k]) => k === q.get("tab")) ? q.get("tab") : "overview";
  app.innerHTML = `<div class="wrap page space">
    <aside class="space-nav"><div class="space-me">${avatar(S.me.name, S.me.avatar, "av-l")}<div><b>${esc(S.me.name)}</b><small>${esc(S.me.city || S.me.email)}</small></div></div>
      <nav aria-label="${t("nav.space")}">${TABS.map(([k, ic]) => `<a href="#/espace?tab=${k}" class="${k === tab ? "on" : ""}" ${k === tab ? 'aria-current="page"' : ""}>${icon(ic)}<span>${t("dash.tab." + k)}</span>${k === "requests" ? `<b class="cnt cnt-in" data-cnt="pending" hidden></b>` : k === "messages" ? `<b class="cnt cnt-in" data-cnt="unread" hidden></b>` : ""}</a>`).join("")}</nav>
      <a class="btn btn-sun wide" href="#/espace/objet/nouveau">${icon("plus")}${t("dash.add")}</a>
    </aside>
    <div class="space-main" id="tab">${loading()}</div></div>`;
  paintCounts();
  const el = $("#tab");
  const reload = () => pageSpace(q);
  const H = (title, extra = "") => `<div class="space-title"><h1>${title}</h1>${extra}</div>`;

  if (tab === "overview") {
    const [mine, req, rent] = await Promise.all([api("/api/my/items"), api("/api/bookings?role=owner"), api("/api/bookings?role=renter")]);
    const pending = req.bookings.filter((b) => b.status === "pending");
    const upcoming = [...req.bookings.map((b) => [b, "owner"]), ...rent.bookings.map((b) => [b, "renter"])].filter(([b]) => b.status === "accepted").sort((a, b) => a[0].start_day.localeCompare(b[0].start_day));
    const earned = mine.items.reduce((s, i) => s + i.earned, 0);
    const toRev = [...req.bookings.map((b) => [b, "owner"]), ...rent.bookings.map((b) => [b, "renter"])].filter(([b]) => b.can_review);
    const sugg = mine.items.filter((i) => i.suggest_promo);
    el.innerHTML = `${H(t("dash.hello", { name: esc(S.me.name.split(" ")[0]) }))}
      <p class="summary">${t("dash.summary", { items: mine.items.filter((i) => i.status === "active").length, pending: pending.length, upcoming: upcoming.length, earned: money(earned) })}</p>
      ${sugg.length ? `<section class="panel panel-sun"><div class="panel-head">${icon("tag")}<div><h2>${t("dash.tomorrow")}</h2><p>${t("dash.tomorrow.lead")} <b>${dayFmt(mine.tomorrow, { weekday: "long", day: "numeric", month: "long" })}</b></p></div></div>
        <ul class="sugg">${sugg.map((i) => `<li><span class="sugg-t"><b>${esc(i.title)}</b><small>${money(i.price_day)} ${t("card.day")}</small></span>
          <span class="sugg-b">${[10, 20, 30].map((p) => `<button class="pill-btn ${p === 20 ? "on" : ""}" data-promo="${i.id}" data-p="${p}">−${p} % · ${money(Math.round(i.price_day * (100 - p) / 100))}</button>`).join("")}</span></li>`).join("")}</ul></section>` : ""}
      ${toRev.length ? `<section class="panel panel-sun"><div class="panel-head">${icon("star")}<div><h2>${t("rv.dash.t", { n: toRev.length })}</h2><p>${t("rv.dash.d")}</p></div></div><ul class="rows">${toRev.map(([b, role]) => bookingRow(b, role)).join("")}</ul></section>` : ""}
      <section class="panel"><h2>${t("dash.todo")}</h2>${pending.length ? `<ul class="rows">${pending.map((b) => bookingRow(b, "owner")).join("")}</ul>` : hint(t("dash.todo.none"), "other", `<a class="more-link" href="#/espace?tab=items">${t("dash.tab.items")} ${icon("arrow")}</a>`)}</section>
      <section class="panel"><h2>${t("dash.upcoming")}</h2>${upcoming.length ? `<ul class="rows">${upcoming.slice(0, 6).map(([b, role]) => bookingRow(b, role)).join("")}</ul>` : hint(t("dash.upcoming.none"), "camping", `<a class="more-link" href="#/explorer">${t("nav.explore")} ${icon("arrow")}</a>`)}</section>
      ${!mine.items.length ? `<section class="panel panel-start">${illo("moving", "start-illo")}<div><h2>${t("dash.start.t")}</h2><p>${t("dash.start")}</p><a class="btn btn-ink" href="#/espace/objet/nouveau">${t("dash.items.first")}</a></div></section>` : ""}`;
    wireBookingActions(el, reload);
    $$("[data-promo]", el).forEach((b) => b.onclick = async () => {
      b.disabled = true;
      try { await api(`/api/items/${b.dataset.promo}/promos`, { method: "POST", json: { start_day: mine.tomorrow, end_day: mine.tomorrow, percent: Number(b.dataset.p) } }); toast(t("dash.promo_done", { p: b.dataset.p })); reload(); }
      catch (e) { toast(errText(e), "err"); b.disabled = false; }
    });
  } else if (tab === "items") {
    const mine = await api("/api/my/items");
    el.innerHTML = H(t("dash.tab.items"), `<a class="btn btn-ink btn-sm" href="#/espace/objet/nouveau">${icon("plus")}${t("dash.add")}</a>`) + (mine.items.length ? `<ul class="rows">${mine.items.map((i) => `<li class="row-item">
        <a class="ri-img" href="#/espace/objet/${i.id}" style="--bg:${ILLO_BG[i.category]}">${i.photo ? `<img src="${photoUrl(i.photo)}" alt="" loading="lazy">` : illo(i.category)}</a>
        <div class="ri-body"><a href="#/espace/objet/${i.id}"><b>${esc(i.title)}</b></a>
          <span class="muted small">${i.price_day ? money(i.price_day) + " " + t("card.day") : t("card.free")} · ${esc(i.city)} · ${t("dash.views", { n: i.views || 0 })}</span>
          <span class="ri-tags"><span class="st ${i.status === "active" ? "st-accepted" : "st-cancelled"}">${t(i.status === "active" ? "dash.item.active" : "dash.item.paused")}</span>
          ${i.pending ? `<span class="st st-pending">${t("dash.item.pending", { n: i.pending })}</span>` : ""}${i.upcoming ? `<span class="st">${t("dash.item.upcoming", { n: i.upcoming })}</span>` : ""}
          ${i.promo_tomorrow ? `<span class="st st-lm">−${i.promo_tomorrow} % ${t("card.tomorrow")}</span>` : ""}</span></div>
        <div class="ri-acts"><a class="btn btn-ghost btn-sm" href="#/objet/${i.id}">${t("edit.view")}</a><a class="btn btn-line btn-sm" href="#/espace/objet/${i.id}">${icon("edit")}${t("item.edit")}</a></div></li>`).join("")}</ul>`
      : empty(t("dash.items.none.t"), t("dash.items.none"), `<a class="btn btn-ink" href="#/espace/objet/nouveau">${t("dash.items.first")}</a>`, "moving"));
  } else if (tab === "requests" || tab === "rentals") {
    const role = tab === "requests" ? "owner" : "renter";
    const r = await api("/api/bookings?role=" + role);
    const groups = { now: r.bookings.filter((b) => ["pending", "accepted"].includes(b.status)), past: r.bookings.filter((b) => !["pending", "accepted"].includes(b.status)) };
    el.innerHTML = H(t("dash.tab." + tab)) + (r.bookings.length
      ? `${groups.now.length ? `<h2 class="h-sub">${t("dash.current")}</h2><ul class="rows">${groups.now.map((b) => bookingRow(b, role)).join("")}</ul>` : ""}
         ${groups.past.length ? `<h2 class="h-sub">${t("dash.history")}</h2><ul class="rows rows-quiet">${groups.past.map((b) => bookingRow(b, role)).join("")}</ul>` : ""}`
      : empty(t(tab === "requests" ? "dash.requests.none.t" : "dash.rentals.none.t"), t(tab === "requests" ? "dash.requests.none" : "dash.rentals.none"), tab === "rentals" ? `<a class="btn btn-ink" href="#/explorer">${t("nav.explore")}</a>` : `<a class="btn btn-ink" href="#/espace/objet/nouveau">${t("dash.add")}</a>`, tab === "requests" ? "other" : "camping"));
    wireBookingActions(el, reload);
  } else if (tab === "messages") {
    const r = await api("/api/inbox");
    el.innerHTML = H(t("dash.tab.messages")) + (r.threads.length ? `<ul class="threads">${r.threads.map((th) => `<li><a href="#/reservation/${th.id}" class="${th.unread ? "unread" : ""}">
        ${avatar(th.other_name, th.other_avatar, "av-l")}
        <span class="th-body"><span class="th-top"><b>${esc(th.other_name)}</b><small>${ago(th.last_at)}</small></span>
          <span class="th-item">${esc(th.item_title)} · ${statusPill(th.status)}</span>
          <span class="th-last">${th.last_sender === S.me.id ? t("bk.you") + colon() : ""}${esc(th.last_body)}</span></span>
        ${th.unread ? `<b class="cnt cnt-in">${th.unread}</b>` : ""}</a></li>`).join("")}</ul>`
      : empty(t("msg.none.t"), t("msg.none"), "", "photo"));
  } else if (tab === "favorites") {
    const r = await api("/api/favorites");
    el.innerHTML = H(t("dash.tab.favorites"), viewSwitch()) + `<div id="fv">${r.items.length ? grid(r.items, S.view) : empty(t("fav.none.t"), t("fav.none"), `<a class="btn btn-ink" href="#/explorer">${t("nav.explore")}</a>`, "heart")}</div>`;
    $$("[data-view]").forEach((b) => b.onclick = () => { S.view = b.dataset.view; store.set("lk_view", S.view); $$("[data-view]").forEach((x) => x.classList.toggle("on", x === b)); const g = $("#fv .grid"); if (g) g.className = "grid grid-" + S.view; });
  } else if (tab === "earnings") {
    const [r, po] = await Promise.all([api("/api/bookings?role=owner"), api("/api/me/payouts").catch(() => ({ enabled: false }))]);
    const w = po.ready ? await api("/api/me/wallet").catch(() => null) : null;
    const rows = r.bookings.filter((b) => ["completed", "accepted"].includes(b.status));
    const done = rows.filter((b) => b.status === "completed").reduce((s, b) => s + b.total, 0);
    const soon = rows.filter((b) => b.status === "accepted").reduce((s, b) => s + b.total, 0);
    const byMonth = {};
    rows.filter((b) => b.status === "completed").forEach((b) => { const m = b.end_day.slice(0, 7); byMonth[m] = (byMonth[m] || 0) + b.total; });
    const needs = po.needs || [];
    const poState = !po.enabled ? "off" : po.ready ? "ready" : (!po.account || needs.includes("identity") || needs.includes("iban")) ? "form" : needs.includes("document") ? "document" : "verifying";
    const poPanel = poState === "ready" ? "" : poState === "form" ? payoutForm(po) : poState === "document" ? docPanel()
      : `<section class="panel payouts payouts-${poState}"><div class="panel-head">${icon(poState === "off" ? "euro" : "clock")}<div>
        <h2>${t("po." + poState + ".t")}</h2><p>${t("po." + poState + ".d", { p: po.fee_percent || 0 })}</p></div></div></section>`;
    const canOut = w && w.available >= (w.min_payout || 100);
    const MOVE_IC = { earned: "plus", refund: "left", spent: "bag", payout: "bank" };
    const walPanel = w && w.ready ? `<section class="panel wallet">
        <div class="wal-top"><div class="wal-art" aria-hidden="true">${illo("piggy")}</div>
          <div class="wal-sum"><small>${t("wal.available")}</small><b class="wal-amt">${money(w.available)}</b>
            ${w.pending ? `<p class="wal-pend">${icon("clock")}${t("wal.pending", { a: money(w.pending) })}</p>` : ""}</div></div>
        <p class="wal-lead">${t("wal.lead")}</p>
        ${canOut ? `<button class="btn btn-sun btn-lg wide" id="wal-out">${icon("bank")}${t("wal.payout", { a: money(w.available) })}</button>` : `<p class="wal-empty">${t("wal.empty")}</p>`}
        <p class="small muted wal-tip">${icon("bag")}${t("wal.spend")}</p>
        <div class="wal-foot"><span class="small muted">${icon("bank")}${po.bank ? t("po.bank", { l: esc(po.bank.last4) }) : t("po.ready.d")}</span><button class="btn btn-ghost btn-sm" id="po-iban">${icon("edit")}${t("po.iban.change")}</button></div>
        <form class="form po-iban" id="po-iban-f" hidden>${field(t("po.iban.new"), `<input name="iban" required autocomplete="off" spellcheck="false" placeholder="BE68 5390 0754 7034">`, t("po.iban.help"))}
          <div class="row-btns"><button class="btn btn-ink btn-sm">${t("po.iban.save")}</button><button type="button" class="btn btn-ghost btn-sm" id="po-iban-x">${t("po.cancel")}</button></div></form>
      </section>
      <section class="panel"><h2>${t("wal.history")}</h2>${w.moves.length ? `<ul class="moves">${w.moves.map((m) => `<li class="mv mv-${m.kind}">
          <span class="mv-ic">${icon(MOVE_IC[m.kind])}</span>
          <span class="mv-t">${m.booking ? `<a href="#/reservation/${m.booking}">${t("wal.m." + m.kind, { t: esc(m.title) })}</a>` : t("wal.m." + m.kind)}<small>${dayFmt((m.at || "").slice(0, 10), { day: "numeric", month: "long", year: "numeric" })}</small></span>
          <b class="mv-a">${m.amount > 0 ? "+" : "−"}${money(Math.abs(m.amount))}</b></li>`).join("")}</ul>` : hint(t("wal.none"), "piggy")}</section>` : "";
    el.innerHTML = H(t(w && w.ready ? "wal.t" : "dash.tab.earnings")) + poPanel + walPanel + `<div class="money-row"><div><small>${t("earn.done")}</small><b>${money(done)}</b></div><div><small>${t("earn.soon")}</small><b>${money(soon)}</b></div></div>
      ${Object.keys(byMonth).length ? `<section class="panel"><h2>${t("earn.by_month")}</h2><ul class="months">${Object.entries(byMonth).sort().reverse().map(([m, v]) => `<li><span>${monthFmt(m + "-01")}</span><span class="bar" style="--w:${Math.round(v / Math.max(...Object.values(byMonth)) * 100)}%"></span><b>${money(v)}</b></li>`).join("")}</ul></section>` : ""}
      <section class="panel"><h2>${t("earn.detail")}</h2>${rows.length ? `<table class="tbl"><thead><tr><th>${t("earn.item")}</th><th>${t("earn.dates")}</th><th>${t("earn.renter")}</th><th>${t("earn.status")}</th><th class="num">${t("earn.amount")}</th></tr></thead><tbody>${rows.map((b) => `<tr><td><a href="#/reservation/${b.id}">${esc(b.item_title)}</a></td><td>${dayFmt(b.start_day)} → ${dayFmt(b.end_day)}</td><td>${esc(b.renter_name)}</td><td><span class="tags">${statusPill(b.status)}${payPill(b)}</span></td><td class="num">${money(b.total)}</td></tr>`).join("")}</tbody></table>` : hint(t("earn.none"), "moving", `<a class="more-link" href="#/espace/objet/nouveau">${t("dash.add")} ${icon("arrow")}</a>`)}</section>
      <p class="small muted">${t("earn.note")}${w && w.ready ? " " + t("wal.note") : ""}</p>`;
    const out = $("#wal-out", el);
    wirePayouts(el, reload);
    if (out) out.onclick = async () => {
      if (!confirm(t("wal.payout.confirm", { a: money(w.available) }))) return;
      out.disabled = true;
      try { const x = await api("/api/me/wallet/payout", { method: "POST" }); toast(t("wal.payout.done", { a: money(x.amount) })); reload(); }
      catch (e) { toast(errText(e), "err"); out.disabled = false; }
    };
  } else {
    const u = S.me;
    el.innerHTML = H(t("dash.tab.settings")) + `
      <section class="panel"><h2>${t("set.profile")}</h2>
        <div class="avatar-edit">${avatar(u.name, u.avatar, "av-xl")}<label class="btn btn-line btn-sm">${icon("camera")}${t("set.photo")}<input type="file" accept="image/*" id="avf" hidden></label></div>
        <form class="form" id="pf">
          ${field(t("auth.name"), `<input name="name" value="${esc(u.name)}" required>`)}
          ${cityField(u.city, u.postal_code, false)}
          ${field(t("set.phone"), `<input name="phone" type="tel" value="${esc(u.phone)}" autocomplete="tel">`, t("set.phone.help"))}
          ${field(t("set.bio"), `<textarea name="bio" rows="3" maxlength="600" placeholder="${t("set.bio.ph")}">${esc(u.bio)}</textarea>`)}
          ${field(t("set.lang"), `<select name="lang">${["fr", "nl", "en"].map((l) => `<option value="${l}" ${u.lang === l ? "selected" : ""}>${{ fr: "Français", nl: "Nederlands", en: "English" }[l]}</option>`).join("")}</select>`)}
          ${toggle("email_notifications", u.email_notifications, t("set.emails"), t("set.emails.help"))}
          <button class="btn btn-ink">${t("common.save")}</button></form></section>
      <section class="panel"><h2>${t("set.password")}</h2><form class="form" id="pwf">
          ${field(t("set.current"), `<input name="current" type="password" required autocomplete="current-password">`)}
          ${field(t("auth.new_password"), `<input name="password" type="password" required minlength="8" autocomplete="new-password">`, t("auth.password.help"))}
          <button class="btn btn-line">${t("set.password.save")}</button></form></section>
      <section class="panel panel-danger"><h2>${t("set.delete")}</h2><p class="muted">${t("set.delete.d")}</p>
        <form class="form inline-form" id="delf">${field(t("auth.password"), `<input name="password" type="password" required autocomplete="current-password">`)}<button class="btn btn-danger">${t("set.delete.go")}</button></form></section>`;
    const f = $("#pf"); wireCity(f);
    f.onsubmit = async (e) => { e.preventDefault(); try { const v = formData(f); await api("/api/me", { method: "PUT", json: v }); await refreshMe(); if (v.lang !== S.lang) setLang(v.lang); else { header(); toast(t("set.saved")); } } catch (err) { toast(errText(err), "err"); } };
    $("#pwf").onsubmit = async (e) => { e.preventDefault(); try { await api("/api/me/password", { method: "PUT", json: formData(e.target), auth: false }); e.target.reset(); toast(t("set.password.done")); } catch (err) { toast(errText(err), "err"); } };
    $("#delf").onsubmit = async (e) => { e.preventDefault(); if (!confirm(t("set.delete.confirm"))) return; try { await api("/api/me", { method: "DELETE", json: formData(e.target), auth: false }); S.me = null; goTo("#/"); toast(t("set.deleted")); } catch (err) { toast(errText(err), "err"); } };
    $("#avf").onchange = async (e) => { const file = e.target.files[0]; if (!file) return; try { await api("/api/me/avatar", { method: "POST", blob: await shrink(file, 600) }); await refreshMe(); reload(); header(); } catch (err) { toast(errText(err), "err"); } };
  }
}

function shrink(file, max = 1600) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((b) => b ? resolve(b) : reject(new Error("bad_image")), "image/jpeg", 0.85);
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => reject(new Error("bad_image"));
    img.src = URL.createObjectURL(file);
  });
}

// ---------- Éditeur d'annonce ----------
const EDIT_TABS = [["infos", "edit"], ["photos", "camera"], ["dispos", "calendar"], ["promos", "tag"]];
const HORIZONS = [2, 3, 6, 12];
const addMonths = (d, n) => { const x = new Date(d + "T12:00:00Z"); const day = x.getUTCDate(); x.setUTCDate(1); x.setUTCMonth(x.getUTCMonth() + n); x.setUTCDate(Math.min(day, new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate())); return x.toISOString().slice(0, 10); };

async function pageEdit(id, q = new URLSearchParams()) {
  if (!S.me) { goTo("#/connexion?next=/espace/objet/" + id); return; }
  const isNew = id === "nouveau";
  if (isNew && needsCert()) { goTo("#/verification?next=" + encodeURIComponent("/espace/objet/nouveau"), true); return; }
  let d = null;
  if (!isNew) { app.innerHTML = `<div class="wrap page">${loading()}</div>`; d = await api(`/api/items/${id}`); if (!d.mine) { goTo("#/objet/" + id); return; } }
  const it = d ? d.item : { title: "", description: "", category: "", city: S.me.city, postal_code: S.me.postal_code, price_day: 500, deposit: 0, min_days: 1, instant_book: false, last_minute: true, auto_promo: 0, discount_3d: 0, discount_7d: 0, status: "active", photos: [], deposit_hold: false };
  const wizard = isNew || q.get("new") === "1";
  let tab = isNew ? "infos" : EDIT_TABS.some(([k]) => k === q.get("tab")) ? q.get("tab") : "infos";
  if (wizard && !isNew && !["photos", "dispos"].includes(tab)) tab = "photos";
  const maxPhotos = (d && d.max_photos) || 6;
  const po = await api("/api/me/payouts").catch(() => ({ enabled: false }));
  const flash = sessionStorage.getItem("lk_flash"); sessionStorage.removeItem("lk_flash");
  const step = { infos: 0, photos: 1, dispos: 2 };
  app.innerHTML = `<div class="wrap page edit-page">
    <a class="back" href="#/espace?tab=items">${icon("left")}${t("dash.tab.items")}</a>
    <div class="space-title"><h1>${isNew ? t("edit.new") : esc(it.title)}</h1>${isNew ? "" : `<a class="btn btn-ghost btn-sm" href="#/objet/${id}">${icon("eye")}${t("edit.view")}</a>`}</div>
    ${flash ? `<p class="notice notice-ok">${icon("check")}${esc(flash)}</p>` : ""}
    ${wizard ? `<ol class="steps-bar" id="steps">${["edit.step1", "edit.step2", "edit.step3"].map((k, i) => `<li class="${i <= step[tab] ? "on" : ""}" ${i === step[tab] ? 'aria-current="step"' : ""}>${t(k)}</li>`).join("")}</ol>`
      : `<nav class="edit-tabs" aria-label="${t("edit.tabs")}">${EDIT_TABS.map(([k, ic]) => `<button type="button" data-tab="${k}" class="${k === tab ? "on" : ""}" aria-pressed="${k === tab}">${icon(ic)}<span>${t("edit.tab." + k)}</span>${k === "photos" ? `<b class="tab-n" id="phn">${it.photos.length}/${maxPhotos}</b>` : ""}</button>`).join("")}</nav>`}
    <div id="etab"></div></div>`;
  const host = $("#etab");
  const go = (k) => {
    tab = k;
    setUrl(`#/espace/objet/${id}?tab=${k}${wizard && !isNew ? "&new=1" : ""}`);
    $$(".edit-tabs [data-tab]").forEach((b) => { b.classList.toggle("on", b.dataset.tab === k); b.setAttribute("aria-pressed", b.dataset.tab === k); });
    $$("#steps li").forEach((li, i) => { li.classList.toggle("on", i <= step[k]); if (i === step[k]) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); });
    ({ infos: drawInfos, photos: drawPhotoTab, dispos: drawDispos, promos: drawPromoTab })[k]();
    window.scrollTo(0, 0);
  };
  $$(".edit-tabs [data-tab]").forEach((b) => b.onclick = () => go(b.dataset.tab));
  const wizFoot = (next) => wizard ? `<div class="wiz-foot">${next === "done"
    ? `<a class="btn btn-ink" href="#/objet/${id}">${icon("check")}${t("edit.finish")}</a>`
    : `<button type="button" class="btn btn-ghost" data-go="${next}">${t("edit.skip")}</button><button type="button" class="btn btn-ink" data-go="${next}">${t("edit.next")} ${icon("arrow")}</button>`}</div>` : "";
  const wireFoot = () => $$("[data-go]", host).forEach((b) => b.onclick = () => go(b.dataset.go));

  // ----- Infos -----
  function drawInfos() {
    host.innerHTML = `<div class="edit-layout">
      <form class="panel form" id="ef" novalidate>
        <h2>${t("edit.what")}</h2>
        ${field(t("edit.f.category"), `<div class="cat-pick">${CATS.map((c) => `<label><input type="radio" name="category" value="${c}" ${it.category === c ? "checked" : ""} required><span style="--bg:${ILLO_BG[c]}">${illo(c)}<em>${t("cat." + c)}</em></span></label>`).join("")}</div>`)}
        ${field(t("edit.f.title"), `<input name="title" value="${esc(it.title)}" required maxlength="90" placeholder="${t("edit.f.title.ph")}">`)}
        ${field(t("edit.f.description"), `<textarea name="description" rows="5" maxlength="3000" placeholder="${t("edit.f.description.ph")}">${esc(it.description)}</textarea>`)}
        <h2>${t("edit.price")}</h2>
        <div class="row3">
          ${field(t("edit.f.price"), `<div class="input-suffix"><input name="price_day" type="number" min="0" max="1000" step="any" value="${it.price_day / 100}" inputmode="decimal"><span>€</span></div>`, t("edit.f.price.help"))}
          ${field(t("edit.f.deposit"), `<div class="input-suffix"><input name="deposit" type="number" min="0" max="5000" step="any" value="${it.deposit / 100}" inputmode="decimal"><span>€</span></div>`)}
          ${field(t("edit.f.min"), `<input name="min_days" type="number" min="1" max="30" value="${it.min_days}" inputmode="numeric">`)}
        </div>
        ${po.enabled && !po.ready ? `<p class="notice notice-info po-nudge">${icon("euro")}<span>${t("edit.po_nudge")} <a href="#/espace?tab=earnings">${t("hand.owner.link")}</a></span></p>` : ""}
        ${po.enabled ? `<label class="toggle ${po.ready ? "" : "toggle-off"}"><input type="checkbox" name="deposit_hold" ${it.deposit_hold ? "checked" : ""} ${po.ready ? "" : "disabled"}><span class="toggle-ui" aria-hidden="true"></span><span><b>${t("edit.f.dephold")}</b><small>${t("edit.f.dephold.help")}${po.ready ? "" : ` <a href="#/espace?tab=earnings">${t("edit.f.dephold.need")}</a>`}</small></span></label>` : ""}
        <div class="row2">
          ${field(t("edit.f.d3"), `<select name="discount_3d">${[0, 5, 10, 15, 20, 25].map((p) => `<option value="${p}" ${it.discount_3d === p ? "selected" : ""}>${p ? "−" + p + " %" : t("edit.none")}</option>`).join("")}</select>`)}
          ${field(t("edit.f.d7"), `<select name="discount_7d">${[0, 10, 15, 20, 25, 30, 40].map((p) => `<option value="${p}" ${it.discount_7d === p ? "selected" : ""}>${p ? "−" + p + " %" : t("edit.none")}</option>`).join("")}</select>`)}
        </div>
        <h2>${t("edit.where_when")}</h2>
        ${cityField(it.city, it.postal_code)}
        ${toggle("instant_book", it.instant_book, t("edit.f.instant"), t("edit.f.instant.help"))}
        ${toggle("last_minute", it.last_minute, t("edit.f.lastminute"), t("edit.f.lastminute.help"))}
        ${field(t("edit.f.autopromo"), `<select name="auto_promo">${[0, 10, 15, 20, 25, 30, 40, 50].map((p) => `<option value="${p}" ${Number(it.auto_promo) === p ? "selected" : ""}>${p ? "−" + p + " %" : t("edit.f.autopromo.none")}</option>`).join("")}</select>`, t("edit.f.autopromo.help"))}
        ${toggle("status", it.status === "active", t("edit.f.status"), t("edit.f.status.help"))}
        <div class="form-foot"><button class="btn btn-ink">${isNew ? `${t("edit.create")} ${icon("arrow")}` : t("common.save")}</button>
          ${isNew ? "" : `<button type="button" class="btn btn-danger" id="del">${icon("trash")}${t("edit.delete")}</button>`}</div>
      </form>
      <aside class="panel tips">${illo("diy", "tips-illo")}<h2>${t("edit.tips.t")}</h2><ul class="ticks">${["edit.tip1", "edit.tip2", "edit.tip3", "edit.tip4"].map((k) => `<li>${icon("check")}${t(k)}</li>`).join("")}</ul>${isNew ? `<p class="small muted">${t("edit.tips.next")}</p>` : ""}</aside>
    </div>`;
    const f = $("#ef"); wireCity(f);
    f.onsubmit = async (e) => {
      e.preventDefault();
      // Vérification à la main : Safari sur iPhone bloque l'envoi sans rien dire quand un champ est invalide.
      $$(".field.bad", f).forEach((x) => x.classList.remove("bad"));
      const num = (n) => { const x = f.elements[n]; x.value = String(x.value).replace(",", "."); return x; };
      const checks = [
        [!f.category.value, $(".cat-pick", f), "edit.need_cat"],
        [f.title.value.trim().length < 3, f.title, "err.title_required"],
        [!(Number(num("price_day").value) >= 0 && Number(f.price_day.value) <= 1000) || f.price_day.value === "", f.price_day, "edit.need_price"],
        [!(Number(num("deposit").value || 0) >= 0 && Number(f.deposit.value || 0) <= 5000), f.deposit, "edit.need_deposit"],
        [!(Number(f.min_days.value) >= 1 && Number(f.min_days.value) <= 30), f.min_days, "edit.need_min"],
        [!f.city.value.trim(), f.city, "err.city_required"],
        [!/^[1-9][0-9]{3}$/.test(f.postal_code.value.trim()), f.postal_code, "err.bad_postal_code"],
      ];
      const bad = checks.find(([ko]) => ko);
      if (bad) {
        const [, el, key] = bad;
        const box = el.closest(".field") || el;
        box.classList.add("bad");
        box.scrollIntoView({ behavior: "smooth", block: "center" });
        if (el.focus && el.tagName === "INPUT") setTimeout(() => el.focus({ preventScroll: true }), 350);
        toast(t(key), "err");
        return;
      }
      const v = formData(f); v.status = v.status ? "active" : "paused";
      const btn = f.querySelector(".form-foot .btn-ink"); btn.disabled = true;
      try {
        if (isNew) { const r = await api("/api/items", { method: "POST", json: v }); sessionStorage.setItem("lk_flash", t("edit.after_create")); goTo(`#/espace/objet/${r.id}?tab=photos&new=1`); }
        else {
          await api(`/api/items/${id}`, { method: "PUT", json: v });
          Object.assign(it, v, { price_day: Math.round(Number(v.price_day) * 100), deposit: Math.round(Number(v.deposit) * 100), min_days: Number(v.min_days), discount_3d: Number(v.discount_3d), discount_7d: Number(v.discount_7d), instant_book: !!v.instant_book, last_minute: !!v.last_minute, deposit_hold: !!v.deposit_hold });
          toast(t("edit.saved")); btn.disabled = false;
        }
      } catch (err) { toast(errText(err), "err"); btn.disabled = false; }
    };
    if (!isNew) $("#del").onclick = async () => {
      if (!confirm(t("edit.delete.confirm"))) return;
      try { await api(`/api/items/${id}`, { method: "DELETE" }); toast(t("edit.deleted")); goTo("#/espace?tab=items"); } catch (err) { toast(errText(err), "err"); }
    };
  }

  // ----- Photos -----
  let photos = it.photos;
  function drawPhotoTab() {
    host.innerHTML = `<section class="panel edit-one"><div class="ph-head"><h2>${t("edit.photos")}</h2><span class="ph-count" id="phc"></span></div>
      <p class="muted small">${t("edit.photos.help", { n: maxPhotos })}</p><div id="ph"></div>
      <ul class="ph-tips">${["edit.photos.tip1", "edit.photos.tip2", "edit.photos.tip3"].map((k) => `<li>${icon("check")}${t(k)}</li>`).join("")}</ul>
      ${wizFoot("dispos")}</section>`;
    wireFoot(); drawPhotos();
  }
  const drawPhotos = () => {
    const ph = $("#ph"); if (!ph) return;
    const left = maxPhotos - photos.length;
    $("#phc").textContent = `${photos.length}/${maxPhotos}`;
    if ($("#phn")) $("#phn").textContent = `${photos.length}/${maxPhotos}`;
    ph.innerHTML = `<div class="ph-grid">${photos.map((p, i) => `<figure class="${i ? "" : "cover"}"><img src="${photoUrl(p)}" alt="">
        ${i ? "" : `<span class="cover-tag">${t("edit.photos.cover_tag")}</span>`}
        <figcaption>${i ? `<button type="button" class="mini-btn" data-cover="${i}">${t("edit.photos.cover")}</button>` : ""}<button type="button" class="mini-btn danger" data-rmp="${i}" aria-label="${t("edit.photos.remove")}">${icon("trash")}</button></figcaption></figure>`).join("")}
      ${left > 0 ? `<label class="ph-add ${photos.length ? "" : "first"}"><input type="file" accept="image/*" multiple hidden>${icon("camera")}<span>${photos.length ? t("edit.photos.add") : t("edit.photos.add_first")}</span><small>${t("edit.photos.left", { n: left })}</small></label>` : ""}</div>`;
    const save = async (next) => { try { photos = (await api(`/api/items/${id}/photos`, { method: "PUT", json: { photos: next } })).photos; it.photos = photos; drawPhotos(); } catch (e) { toast(errText(e), "err"); } };
    $$("[data-cover]", ph).forEach((b) => b.onclick = () => { const n = [...photos]; const [x] = n.splice(+b.dataset.cover, 1); n.unshift(x); save(n); });
    $$("[data-rmp]", ph).forEach((b) => b.onclick = () => save(photos.filter((_, i) => i !== +b.dataset.rmp)));
    const input = $("input[type=file]", ph);
    if (input) input.onchange = async () => {
      const files = [...input.files];
      if (files.length > left) toast(t("edit.photos.too_many", { n: maxPhotos }), "err");
      input.closest(".ph-add").querySelector("span").textContent = t("edit.photos.uploading");
      for (const file of files.slice(0, left)) {
        try { photos = (await api(`/api/items/${id}/photos`, { method: "POST", blob: await shrink(file) })).photos; it.photos = photos; } catch (e) { toast(errText(e), "err"); }
      }
      drawPhotos();
    };
  };

  // ----- Disponibilités -----
  const days = d ? new Map(d.calendar.map((c) => [c.day, c])) : new Map();
  let until = it.available_until || null;
  const reloadCal = async () => { const r = await api(`/api/items/${id}`); days.clear(); r.calendar.forEach((c) => days.set(c.day, c)); return r; };
  let anchor = null, endSel = null;
  function drawDispos() {
    const today = todayBE();
    const preset = until ? HORIZONS.find((m) => addMonths(today, m) === until) : "none";
    host.innerHTML = `<section class="panel edit-one">
      <h2>${t("edit.until.t")}</h2><p class="muted small">${t("edit.until.help")}</p>
      <div class="chips-pick" role="radiogroup" aria-label="${t("edit.until.t")}">
        ${HORIZONS.map((m) => `<label><input type="radio" name="hz" value="${m}" ${preset === m ? "checked" : ""}><span>${t(m === 12 ? "edit.until.year" : "edit.until.months", { n: m })}</span></label>`).join("")}
        <label><input type="radio" name="hz" value="none" ${!until ? "checked" : ""}><span>${t("edit.until.none")}</span></label>
        <label><input type="radio" name="hz" value="date" ${until && !preset ? "checked" : ""}><span>${t("edit.until.date")}</span></label>
      </div>
      <div class="until-date" ${until && !preset ? "" : "hidden"}>${field(t("edit.until.pick"), `<input type="date" id="untild" min="${today}" max="${addDays(today, 730)}" value="${until || addMonths(today, 4)}">`)}</div>
      <p class="until-sum" id="usum"></p>
      <h2 class="cal-h">${t("edit.cal")}</h2><p class="muted small">${t("edit.cal.help2")}</p>
      <div id="ecal" class="calbox"></div>
      <div class="range-bar" id="rbar" hidden></div>
      ${wizFoot("done")}</section>`;
    wireFoot();
    const sum = () => { $("#usum").innerHTML = `${icon("calendar")}${until ? t("edit.until.sum", { d: dayFmt(until, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) }) : t("edit.until.sum_none")}`; };
    sum();
    const setUntil = async (v) => {
      try {
        until = (await api(`/api/items/${id}/availability`, { method: "PUT", json: { available_until: v } })).available_until;
        it.available_until = until; sum(); await reloadCal(); anchor = endSel = null; drawCal(); toast(t("edit.saved"));
      } catch (e) { toast(errText(e), "err"); }
    };
    $$("[name=hz]", host).forEach((r) => r.onchange = () => {
      const v = r.value;
      $(".until-date", host).hidden = v !== "date";
      if (v === "none") setUntil(null);
      else if (v === "date") setUntil($("#untild").value);
      else setUntil(addMonths(today, Number(v)));
    });
    $("#untild").onchange = (e) => { if (e.target.value) setUntil(e.target.value); };
    drawCal();
  }
  const inSel = (day) => { if (!anchor) return ""; const a = endSel && endSel < anchor ? endSel : anchor, b = endSel && endSel > anchor ? endSel : anchor; if (day === a && day === b) return "sel"; if (day === a) return "sel sel-a"; if (day === b) return "sel sel-b"; return day > a && day < b ? "sel-mid" : ""; };
  let renderCal = null;
  function drawCal() {
    renderCal = calendar($("#ecal"), days, {
      mode: "block", sel: inSel, start: anchor || undefined,
      onPick(day, render) {
        if (!anchor || endSel) { anchor = day; endSel = null; }
        else if (day === anchor) { anchor = null; }
        else endSel = day;
        render(); drawBar();
      },
    });
    drawBar();
  }
  function drawBar() {
    const bar = $("#rbar"); if (!bar) return;
    if (!anchor) { bar.hidden = true; bar.innerHTML = ""; return; }
    const a = endSel && endSel < anchor ? endSel : anchor, b = endSel && endSel > anchor ? endSel : anchor;
    const range = endSel ? dayRange(a, b) : [a];
    const editable = range.filter((x) => days.get(x) && !["booked", "closed"].includes(days.get(x).state));
    const fmt = (x) => dayFmt(x, { day: "numeric", month: "long" });
    const hasFree = editable.some((x) => days.get(x).state === "free"), hasBlocked = editable.some((x) => days.get(x).state === "blocked");
    bar.hidden = false;
    bar.innerHTML = `<p><b>${endSel ? t("edit.range.sel", { a: fmt(a), b: fmt(b), n: range.length }) : fmt(a)}</b>${endSel ? "" : `<small>${t("edit.range.hint")}</small>`}</p>
      <div class="range-btns">${hasFree ? `<button type="button" class="btn btn-ink btn-sm" data-act="block">${icon("close")}${t(endSel ? "edit.range.block" : "edit.range.block1")}</button>` : ""}
      ${hasBlocked ? `<button type="button" class="btn btn-ghost btn-sm" data-act="free">${icon("check")}${t(endSel ? "edit.range.free" : "edit.range.free1")}</button>` : ""}
      <button type="button" class="btn btn-ghost btn-sm" data-act="cancel">${t("common.cancel")}</button></div>`;
    $$("[data-act]", bar).forEach((btn) => btn.onclick = async () => {
      const act = btn.dataset.act;
      if (act === "cancel") { anchor = endSel = null; renderCal(); drawBar(); return; }
      const target = editable.filter((x) => days.get(x).state === (act === "block" ? "free" : "blocked"));
      const prev = target.map((x) => days.get(x).state);
      target.forEach((x) => { days.get(x).state = act === "block" ? "blocked" : "free"; });
      anchor = endSel = null; renderCal(); drawBar();
      try {
        for (let i = 0; i < target.length; i += 400) {
          const part = target.slice(i, i + 400);
          await api(`/api/items/${id}/blocks`, { method: "PUT", json: act === "block" ? { add: part } : { remove: part } });
        }
        toast(t(act === "block" ? "edit.range.blocked" : "edit.range.freed", { n: target.length }));
      } catch (e) { target.forEach((x, i) => { days.get(x).state = prev[i]; }); renderCal(); toast(errText(e), "err"); }
    });
  }

  // ----- Promos -----
  let promos = d ? d.promos : [];
  function drawPromoTab() {
    host.innerHTML = `<section class="panel edit-one"><h2>${t("edit.promos")}</h2><p class="muted small">${t("edit.promos.help")}</p><div id="pr"></div></section>`;
    drawPromos(promos);
  }
  const drawPromos = (list) => {
    promos = list;
    const today = todayBE();
    $("#pr").innerHTML = `${list.length ? `<ul class="promo-rows">${list.map((p) => `<li><span class="pchip">${icon("tag")}${promoRange(p)}</span><button type="button" class="mini-btn danger" data-delp="${p.id}" aria-label="${t("edit.photos.remove")}">${icon("trash")}</button></li>`).join("")}</ul>` : `<p class="muted small">${t("edit.promos.none")}</p>`}
      <form id="pf2" class="promo-form">
        ${field(t("search.from"), `<input type="date" name="start_day" min="${today}" value="${addDays(today, 1)}" required>`)}
        ${field(t("search.to"), `<input type="date" name="end_day" min="${today}" value="${addDays(today, 1)}" required>`)}
        ${field(t("edit.promos.percent"), `<div class="input-suffix"><input type="number" name="percent" min="5" max="70" value="20" required><span>%</span></div>`)}
        <button class="btn btn-sun btn-sm">${icon("tag")}${t("edit.promos.add")}</button></form>`;
    const reloadPromos = async () => { const r = await reloadCal(); drawPromos(r.promos); };
    $$("[data-delp]").forEach((b) => b.onclick = async () => { await api(`/api/items/${id}/promos/${b.dataset.delp}`, { method: "DELETE" }); reloadPromos(); });
    $("#pf2").onsubmit = async (e) => {
      e.preventDefault();
      const v = formData(e.target);
      try { await api(`/api/items/${id}/promos`, { method: "POST", json: { ...v, percent: Number(v.percent) } }); toast(t("edit.promo_added")); reloadPromos(); } catch (err) { toast(errText(err), "err"); }
    };
  };

  go(tab);
}

// ---------- Paiement en main propre ----------
function handPay(b, role) {
  if (b.pay_online || !b.total || !["pending", "accepted", "completed"].includes(b.status)) return "";
  const amt = money(b.total);
  if (role === "renter") return `<div class="hand-pay">${icon("euro")}<p><b>${t(b.status === "completed" ? "hand.renter.done" : "hand.renter.t", { a: amt })}</b><small>${t("hand.renter.d")}</small></p></div>`;
  return `<div class="hand-pay">${icon("euro")}<p><b>${t(b.status === "completed" ? "hand.owner.done" : "hand.owner.t", { a: amt })}</b>${S.me && !S.me.payouts_ready ? `<small>${t("hand.owner.d")} <a href="#/espace?tab=earnings">${t("hand.owner.link")}</a></small>` : ""}</p></div>`;
}

// ---------- Caution bloquée par carte ----------
function depBlock(b, role, o, ret) {
  if (!b.deposit_hold || !["accepted", "completed"].includes(b.status)) return "";
  const s = b.deposit_status, amt = money(b.deposit);
  const when = (iso) => new Intl.DateTimeFormat(locale(), { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  const note = (ic, txt) => `<p class="small pay-note">${icon(ic)}${txt}</p>`;
  if (role === "renter") {
    if (cardDue(b)) return `<div class="pay-box"><p class="pay-head"><b>${t(s === "failed" ? "dep.failed.t" : "dep.need.t")}</b><strong>${amt}</strong></p>
      <p class="small">${t(s === "failed" ? "dep.failed.d" : "dep.need.d")}</p>
      <button class="btn btn-ink wide" id="cardnow">${icon("lock")}${t(s === "failed" ? "dep.btn.other" : "dep.btn")}</button><p class="small muted center">${t("pay.secure")}</p></div>`;
    if (s === "card_saved") return note("lock", t("dep.saved.renter", { a: amt }));
    if (s === "held") return note("lock", t("dep.held.renter", { a: amt }));
    if (s === "released") return note("check", t("dep.released.renter"));
    if (s === "claimed") return `<div class="dep-claim">${note("euro", t("dep.claimed.renter", { a: money(b.deposit_claim), d: amt }))}<blockquote>${esc(b.deposit_claim_reason || "")}</blockquote><p class="small muted">${t("dep.claimed.help")}</p></div>`;
    return "";
  }
  if (s === "card_needed") return note("clock", t("dep.need.owner"));
  if (s === "card_saved") return note("lock", t("dep.saved.owner", { a: amt }));
  if (s === "failed") return note("close", t("dep.failed.owner", { a: amt }));
  if (s === "released") return note("check", t("dep.released.owner"));
  if (s === "claimed") return note("euro", t("dep.claimed.owner", { a: money(b.deposit_claim) }));
  if (s === "held" && b.status === "accepted") return note("lock", t("dep.held.owner", { a: amt, n: esc(o.name.split(" ")[0]) }));
  if (s === "held" && b.status === "completed") return `<div class="pay-box dep-decide"><p class="pay-head"><b>${t("dep.decide.t")}</b><strong>${amt}</strong></p>
    <p class="small">${b.deposit_release_at ? t("dep.decide.d", { d: when(b.deposit_release_at) }) : t("dep.decide.d0")}</p>
    <button class="btn btn-ink wide" id="dep-release">${icon("check")}${t("dep.release")}</button>
    ${!ret ? `<p class="small muted dep-proof">${icon("camera")}${t("dep.claim.proof")}</p>` : `<details class="dep-more"><summary>${t("dep.claim.open")}</summary>
      <form id="dep-claim" class="form">
        ${field(t("dep.claim.amount", { a: amt }), `<div class="input-suffix"><input name="amount" type="number" min="1" max="${b.deposit / 100}" step="0.01" required inputmode="decimal"><span>€</span></div>`)}
        ${field(t("dep.claim.reason"), `<textarea name="reason" rows="3" minlength="10" maxlength="1000" required placeholder="${t("dep.claim.reason.ph")}"></textarea>`)}
        <p class="small muted">${t("dep.claim.help")}</p>
        <button class="btn btn-danger wide">${t("dep.claim.send")}</button>
      </form></details>`}</div>`;
  return "";
}

// ---------- Réservation ----------
// ---------- État des lieux en photos ----------
const checkPhotoUrl = (id, kind, f) => `/api/bookings/${id}/checks/${kind}/${f}`;
// Jour (Bruxelles) d'un horodatage, pour repérer un état des lieux fait en retard.
const dayOf = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format(new Date(iso));
const daysBetween = (a, b) => Math.round((new Date(b + "T12:00:00Z") - new Date(a + "T12:00:00Z")) / 864e5);
function checkCard(id, c, o, b) {
  const when = new Intl.DateTimeFormat(locale(), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(c.created_at));
  const hm = (iso) => new Intl.DateTimeFormat(locale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  // Fait plus d'un jour après le retrait (ou après la fin, pour le retour) : on le montre.
  const late = daysBetween(c.kind === "pickup" ? b.start_day : b.end_day, dayOf(c.created_at));
  const times = c.photo_times || [];
  return `<article class="chk chk-${c.ok ? "ok" : "issues"}">
    <div class="chk-head"><h3>${icon("camera")}${t("chk." + c.kind + ".t")}</h3><span class="st ${c.ok ? "st-accepted" : "st-lm"}">${icon(c.ok ? "check" : "edit")}${t(c.ok ? "chk.st.ok" : "chk.st.issues")}</span></div>
    <p class="small muted">${c.author_id === S.me.id ? t("chk.by_me", { d: when }) : t("chk.by", { n: esc(o.name.split(" ")[0]), d: when })}</p>
    ${c.remarks ? `<blockquote class="chk-rem">${esc(c.remarks).replace(/\n/g, "<br>")}</blockquote>` : ""}
    ${late > 1 ? `<p class="chk-late">${icon("clock")}${t(c.kind === "pickup" ? "chk.late.pickup" : "chk.late.return", { n: late })}</p>` : ""}
    <div class="chk-photos">${c.photos.map((f, i) => `<a class="chk-ph" target="_blank" rel="noopener" data-src="${checkPhotoUrl(id, c.kind, f)}"><img alt="" data-src="${checkPhotoUrl(id, c.kind, f)}">${times[i] ? `<time>${hm(times[i])}</time>` : ""}</a>`).join("")}</div>
    ${c.witnessed ? `<p class="chk-wit">${icon("check")}<span>${t(c.author_id === S.me.id ? "chk.witnessed.me" : "chk.witnessed.you", { n: esc(o.name.split(" ")[0]) })}</span></p>` : ""}
    ${c.certified ? `<p class="chk-cert-line ${c.ok ? "" : "ko"}">${icon(c.ok ? "shield" : "edit")}<span>${t(c.ok ? (c.author_id === S.me.id ? "chk.cert.ok.me" : "chk.cert.ok.by") : (c.author_id === S.me.id ? "chk.cert.ko.me" : "chk.cert.ko.by"), { n: esc(o.name.split(" ")[0]) })}</span></p>` : ""}
    ${c.seal ? `<p class="chk-seal ${c.intact === false ? "bad" : ""}">${icon("lock")}<span>${c.intact === false ? t("chk.seal.bad") : t("chk.seal", { s: c.seal.replace(/(.{4})(?=.)/g, "$1 ") })}</span></p>` : ""}
  </article>`;
}
function checkForm(kind, open, o) {
  const n = esc(o.name.split(" ")[0]);
  const inner = `<p class="chk-lead">${t("chk." + kind + ".lead")}</p>
    <p class="chk-only">${icon("lock")}<span>${t("chk.only." + kind)}</span></p>
    <form class="form chk-form" data-kind="${kind}" novalidate>
      <fieldset><legend>${t("chk.photos")}</legend><p class="small muted">${t("chk.photos.help")}</p>
        <div class="chk-grid"><label class="chk-add">${icon("camera")}<span>${t("chk.add")}</span><input type="file" accept="image/*" capture="environment" hidden></label></div></fieldset>
      <fieldset class="chk-state"><legend>${t("chk.state")}</legend>
        <label class="chk-opt"><input type="radio" name="ok" value="1" checked><span>${icon("check")}${t(kind === "return" ? "chk.ret.ok" : "chk.ok")}</span></label>
        <label class="chk-opt"><input type="radio" name="ok" value="0"><span>${icon("edit")}${t(kind === "return" ? "chk.ret.issues" : "chk.issues")}</span></label></fieldset>
      ${field(t("chk.remarks"), `<textarea name="remarks" rows="3" maxlength="1000" placeholder="${t("chk.remarks.ph")}"></textarea>`)}
      ${kind === "return" ? `<label class="check-line chk-cert"><input type="checkbox" name="certify"><span data-ok="${esc(t("chk.cert.ok", { n }))}" data-ko="${esc(t("chk.cert.ko", { n }))}">${t("chk.cert.ok", { n })}</span></label>` : ""}
      ${field(t("chk.code", { n }), `<input name="code" class="chk-code-in" inputmode="numeric" autocomplete="one-time-code" maxlength="7" pattern="[0-9 ]*" placeholder="123 456">`, t("chk.code.help." + kind, { n }))}
      <p class="small muted">${t("chk.final")}</p>
      <button class="btn btn-ink wide chk-send">${icon("check")}${t("chk.send")}</button>
    </form>`;
  return open
    ? `<section class="panel panel-sun chk-panel" id="chk-${kind}"><div class="panel-head">${icon("camera")}<div><h2>${t("chk." + kind + ".t")}</h2></div></div>${inner}</section>`
    : `<details class="panel chk-panel" id="chk-${kind}"><summary><span>${icon("camera")}<b>${t("chk." + kind + ".t")}</b></span>${icon("down")}</summary>${inner}</details>`;
}
// Code de remise : à montrer sur place à l'autre membre, qui le saisit dans son état des lieux.
function codePanel(kind, d, o) {
  const n = esc(o.name.split(" ")[0]), c = d.my_code && d.my_code.kind === kind ? d.my_code : null;
  const until = c ? new Intl.DateTimeFormat(locale(), { hour: "2-digit", minute: "2-digit" }).format(new Date(c.expires_at)) : "";
  return `<section class="panel panel-sun code-panel" id="code-${kind}"><div class="panel-head">${icon("lock")}<div><h2>${t("code." + kind + ".t")}</h2></div></div>
    <p>${t("code." + kind + ".d", { n })}</p>
    ${c ? `<p class="code-big" aria-label="${c.code.split("").join(" ")}">${c.code.slice(0, 3)}<span></span>${c.code.slice(3)}</p>
      <p class="small muted center">${t("code.until", { h: until, n })}</p>`
    : `<button type="button" class="btn btn-ink wide code-show" data-kind="${kind}">${icon("lock")}${t("code.show")}</button>
      <p class="small muted center">${t("code.onsite")}</p>`}
  </section>`;
}
function checksBlock(b, d, role, o, pickup, ret) {
  const parts = [];
  if (d.can_check.pickup) parts.push(checkForm("pickup", true, o));
  else if (role === "renter" && b.status === "accepted" && !pickup && b.start_day > d.today) parts.push(`<p class="chk-note">${icon("camera")}${t("chk.soon")}</p>`);
  else if (role === "owner" && b.status === "accepted" && !pickup && b.start_day > d.today) parts.push(`<p class="chk-note">${icon("camera")}${t("chk.soon.owner", { n: esc(o.name.split(" ")[0]) })}</p>`);
  for (const k of ["pickup", "return"]) if (d.can_code && d.can_code[k]) parts.push(codePanel(k, d, o));
  if (d.checks.length) parts.push(`<section class="panel chk-list">${d.checks.map((c) => checkCard(b.id, c, o, b)).join("")}</section>`);
  if (d.can_check.return) parts.push(checkForm("return", true, o));
  return parts.join("");
}
// Date de prise de vue d'une photo JPEG (EXIF DateTimeOriginal), ou null si absente.
async function shotTime(file) {
  try {
    const v = new DataView(await file.slice(0, 128 * 1024).arrayBuffer());
    if (v.getUint16(0) !== 0xFFD8) return null;
    let p = 2;
    while (p + 4 < v.byteLength) {
      const m = v.getUint16(p), len = v.getUint16(p + 2);
      if (m === 0xFFE1 && v.getUint32(p + 4) === 0x45786966) {
        const tf = p + 10, le = v.getUint16(tf) === 0x4949;
        const u16 = (o) => v.getUint16(tf + o, le), u32 = (o) => v.getUint32(tf + o, le);
        const find = (ifd, tag) => { const n = u16(ifd); for (let i = 0; i < n; i++) { const e = ifd + 2 + i * 12; if (u16(e) === tag) return e; } return null; };
        const ex = find(u32(4), 0x8769); if (ex === null) return null;
        const sub = u32(ex + 8), e = find(sub, 0x9003) ?? find(sub, 0x9004); if (e === null) return null;
        const off = u32(e + 8); let str = "";
        for (let i = 0; i < 19; i++) str += String.fromCharCode(v.getUint8(tf + off + i));
        const mm = str.match(/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)$/);
        return mm ? new Date(+mm[1], mm[2] - 1, +mm[3], +mm[4], +mm[5], +mm[6]).getTime() : null;
      }
      if ((m & 0xFF00) !== 0xFF00) return null;
      p += 2 + len;
    }
  } catch { /* pas d'EXIF lisible */ }
  return null;
}
function wireChecks(id, d) {
  $$(".code-show").forEach((btn) => btn.onclick = async () => {
    btn.disabled = true;
    try { await api(`/api/bookings/${id}/handover/${btn.dataset.kind}`, { method: "POST", json: {} }); pageBooking(id); }
    catch (e) { toast(errText(e), "err"); btn.disabled = false; }
  });
  // Code affiché : la page se met à jour dès que l'autre a validé son état des lieux.
  if (d && d.my_code) {
    const n0 = d.checks.length, at = here();
    const tick = async () => {
      if (here() !== at) return;
      try {
        const x = await api(`/api/bookings/${id}`);
        if (x.checks.length !== n0 || !x.my_code) { if (x.checks.length !== n0) toast(t("code.done")); return pageBooking(id); }
      } catch { /* réessaie */ }
      setTimeout(tick, 4000);
    };
    setTimeout(tick, 4000);
  }
  // Photos privées : chargées avec la session, puis affichées.
  $$("img[data-src]").forEach(async (img) => {
    try {
      const r = await fetch(img.dataset.src, { credentials: "same-origin" });
      if (!r.ok) return;
      const u = URL.createObjectURL(await r.blob());
      img.src = u; img.closest("a").href = u;
    } catch { /* photo indisponible */ }
  });
  $$(".chk-form").forEach((form) => {
    const kind = form.dataset.kind, grid = $(".chk-grid", form), input = $("input[type=file]", form), add = $(".chk-add", form);
    const photos = [];
    const paint = () => {
      $$(".chk-thumb", grid).forEach((x) => x.remove());
      photos.forEach((p, i) => add.insertAdjacentHTML("beforebegin", p.busy
        ? `<div class="chk-thumb busy" aria-label="${t("chk.uploading")}"><span class="spin"></span></div>`
        : `<div class="chk-thumb"><img src="${p.url}" alt=""><button type="button" class="chk-x" data-i="${i}" aria-label="${t("chk.remove")}">${icon("close")}</button></div>`));
      add.hidden = photos.length >= 6;
      $$(".chk-x", grid).forEach((x) => x.onclick = () => { photos.splice(Number(x.dataset.i), 1); paint(); });
    };
    input.onchange = async () => {
      const files = [...input.files].slice(0, 6 - photos.length);
      input.value = "";
      for (const file of files) {
        // Photo prise maintenant, pas une ancienne photo de la galerie.
        const shot = await shotTime(file);
        if (shot && Date.now() - shot > 15 * 60e3) { toast(t("chk.old_photo"), "err"); continue; }
        const p = { busy: true }; photos.push(p); paint();
        try {
          const blob = await shrink(file, 1600);
          const r = await api(`/api/bookings/${id}/checks/${kind}/photo`, { method: "POST", blob });
          Object.assign(p, { busy: false, file: r.photo, url: URL.createObjectURL(blob) });
        } catch (e) { photos.splice(photos.indexOf(p), 1); toast(errText(e), "err"); }
        paint();
      }
    };
    form.onsubmit = async (e) => {
      e.preventDefault();
      const ok = form.ok.value === "1", remarks = form.remarks.value.trim();
      const code = (form.code.value || "").replace(/\D/g, ""), certify = form.certify ? form.certify.checked : undefined;
      if (!photos.some((p) => p.file)) { toast(t("err.check_photo_needed"), "err"); return; }
      if (photos.some((p) => p.busy)) { toast(t("chk.uploading")); return; }
      if (!ok && remarks.length < 5) { toast(t("chk.remarks.need"), "err"); form.remarks.focus(); return; }
      if (form.certify && !certify) { toast(t("err.certify_needed"), "err"); form.certify.focus(); return; }
      if (code.length !== 6) { toast(t("err.code_needed"), "err"); form.code.focus(); return; }
      const btn = $(".chk-send", form); btn.disabled = true;
      try {
        await api(`/api/bookings/${id}/checks/${kind}`, { method: "POST", json: { ok, remarks, photos: photos.map((p) => p.file), code, certify } });
        toast(t(kind === "pickup" ? "chk.done" : "chk.done_return")); pageBooking(id);
      } catch (err) { toast(errText(err), "err"); btn.disabled = false; }
    };
    $$("input[name=ok]", form).forEach((r) => r.onchange = () => {
      form.classList.toggle("chk-bad", form.ok.value === "0"); if (form.ok.value === "0") form.remarks.focus();
      const cs = $(".chk-cert span", form); if (cs) { cs.textContent = form.ok.value === "1" ? cs.dataset.ok : cs.dataset.ko; form.certify.checked = false; }
    });
  });
}

async function pageBooking(id, q) {
  if (!S.me) { goTo("#/connexion?next=/reservation/" + id); return; }
  app.innerHTML = `<div class="wrap page">${loading()}</div>`;
  const d = await api(`/api/bookings/${id}`);
  const b = d.booking, o = d.other, role = d.role;
  // Cagnotte : proposée seulement à qui a déjà des gains en ligne.
  const w = payDue(b) && role === "renter" && S.me.payouts_ready ? await api("/api/me/wallet").catch(() => null) : null;
  const walOk = w && w.ready && w.available >= b.total + b.fee;
  const can = {
    accept: role === "owner" && b.status === "pending",
    cancel: (b.status === "accepted" && !(d.checks || []).some((c) => c.kind === "pickup")) || (b.status === "pending" && role === "renter"),
    complete: false,
    review: !!b.can_review,
  };
  const pickup = d.checks.find((c) => c.kind === "pickup"), ret = d.checks.find((c) => c.kind === "return");
  if (role === "renter" && !pickup) can.complete = false;
  const steps = ["pending", "accepted", "picked", "completed"];
  const stepIdx = b.status === "completed" ? 3 : b.status === "accepted" ? (pickup ? 2 : 1) : b.status === "pending" ? 0 : -1;
  app.innerHTML = `<div class="wrap page bk-page">
    <a class="back" href="#/espace?tab=${role === "owner" ? "requests" : "rentals"}">${icon("left")}${t(role === "owner" ? "dash.tab.requests" : "dash.tab.rentals")}</a>
    <div class="bk-head">
      <a class="ri-img ri-big" href="#/objet/${b.item_id}">${b.item_photo ? `<img src="${photoUrl(b.item_photo)}" alt="">` : icon("box")}</a>
      <div><h1><a href="#/objet/${b.item_id}">${esc(b.item_title)}</a></h1>
        <p class="muted">${role === "owner" ? t("bk.with_renter", { n: esc(o.name) }) : t("bk.with_owner", { n: esc(o.name) })} · ${esc(b.item_city)}</p>
        <p class="ri-tags">${statusPill(b.status)}${payPill(b)}${depPill(b)}${b.last_minute ? `<span class="st st-lm">${icon("clock")}${t("bk.lastminute")}</span>` : ""}</p></div>
    </div>
    ${stepIdx >= 0 ? `<ol class="track">${steps.map((s, i) => `<li class="${i <= stepIdx ? "ok" : ""}">${i < stepIdx || s === "completed" && stepIdx === 3 ? icon("check") : `<span>${i + 1}</span>`}<em>${t("bk.step." + s)}</em></li>`).join("")}</ol>` : ""}
    <div class="bk-layout">
      <div>
        ${can.review ? `<section class="panel panel-sun rv-panel" id="rvp"><h2>${icon("star")}${t("bk.review")}</h2><form id="rf">
            <p><b>${t(role === "owner" ? "bk.review.on_renter" : "bk.review.on_owner", { n: esc(o.name.split(" ")[0]) })}</b></p>
            <p class="small">${t("rv.deadline", { d: dayFmt(b.review_until, { weekday: "long", day: "numeric", month: "long" }) })} ${t(d.their_review_waiting ? "rv.blind.waiting" : "rv.blind", { n: esc(o.name.split(" ")[0]) })}</p>
            <div class="rate" role="radiogroup" aria-label="${t("bk.review")}">${[5, 4, 3, 2, 1].map((n) => `<input type="radio" name="rating" id="r${n}" value="${n}"><label for="r${n}" title="${n}/5">${icon("star")}</label>`).join("")}</div>
            ${field(t("bk.review.comment"), `<textarea name="comment" rows="3" maxlength="1000" placeholder="${t(role === "owner" ? "rv.ph.renter" : "rv.ph.owner")}"></textarea>`)}
            <button class="btn btn-ink">${t("bk.review.send")}</button></form></section>`
          : b.status === "completed" && !d.my_review ? `<p class="small muted rv-closed">${icon("clock")}${t("rv.closed")}</p>` : ""}
        ${checksBlock(b, d, role, o, pickup, ret)}
        <section class="panel chat"><h2>${t("bk.messages")}</h2>
          <div class="thread" id="thread">${d.messages.length ? d.messages.map((m) => `<div class="msg ${m.sender_id === S.me.id ? "me" : ""}"><p>${esc(m.body).replace(/\n/g, "<br>")}</p><small>${m.sender_id === S.me.id ? t("bk.you") : esc(o.name.split(" ")[0])} · ${new Intl.DateTimeFormat(locale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(m.created_at))}</small></div>`).join("") : `<p class="muted center">${t("bk.msg.none")}</p>`}</div>
          <form id="mf" class="msg-form"><textarea name="body" rows="1" maxlength="1500" placeholder="${t("bk.msg.ph")}" required aria-label="${t("bk.msg.ph")}"></textarea><button class="btn btn-ink" aria-label="${t("bk.msg.send")}">${icon("arrow")}</button></form>
        </section>

        ${d.my_review || d.their_review || d.their_review_waiting ? `<section class="panel"><h2>${t("item.reviews")}</h2>${d.my_review && d.their_review_waiting === false && !d.their_review && b.review_until >= d.today ? `<p class="small muted">${t("rv.mine_waiting", { n: esc(o.name.split(" ")[0]) })}</p>` : ""}${d.their_review_waiting && !d.my_review ? `<p class="small muted">${icon("lock")}${t("rv.their_waiting", { n: esc(o.name.split(" ")[0]) })}</p>` : ""}<ul class="reviews">
            ${d.my_review ? `<li>${avatar(S.me.name, S.me.avatar, "av-s")}<div><div class="rv-head"><b>${t("bk.review.mine")}</b>${rating(d.my_review.rating)}</div>${d.my_review.comment ? `<p>${esc(d.my_review.comment)}</p>` : ""}</div></li>` : ""}
            ${d.their_review ? `<li>${avatar(o.name, o.avatar, "av-s")}<div><div class="rv-head"><b>${esc(o.name.split(" ")[0])}</b>${rating(d.their_review.rating)}</div>${d.their_review.comment ? `<p>${esc(d.their_review.comment)}</p>` : ""}</div></li>` : ""}</ul></section>` : ""}
      </div>
      <aside>
        <section class="panel"><h2>${t("bk.summary")}</h2>
          <dl class="qt">
            <div><dt>${t("search.from")}</dt><dd>${dayFmt(b.start_day, { weekday: "short", day: "numeric", month: "long" })}</dd></div>
            <div><dt>${t("search.to")}</dt><dd>${dayFmt(b.end_day, { weekday: "short", day: "numeric", month: "long" })}</dd></div>
            <div><dt>${t("bk.rent")}</dt><dd>${b.total ? money(b.total) : t("card.free")}</dd></div>
            ${b.discount ? `<div class="disc"><dt>${t("item.discount")}</dt><dd>−${money(b.discount)}</dd></div>` : ""}
            ${b.fee && role === "renter" ? `<div><dt>${t("item.fee_plain")}</dt><dd>${money(b.fee)}</dd></div>` : ""}
            <div class="tot"><dt>${role === "owner" ? t("bk.you_get") : t("item.total")}</dt><dd>${money(b.total + (role === "renter" ? b.fee : 0))}</dd></div>
            ${b.deposit ? `<div><dt>${t("item.deposit")}</dt><dd>${money(b.deposit)}</dd></div>` : ""}
          </dl>
          ${payDue(b) && role === "renter" ? `<div class="pay-box"><p class="pay-head"><b>${t("pay.due.t")}</b><strong>${money(b.total + b.fee)}</strong></p>
            <p class="small">${t("pay.due.d", { d: new Intl.DateTimeFormat(locale(), { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(b.payment_due_at)) })}</p>
            ${walOk ? `<button class="btn btn-sun wide" id="paywal">${icon("piggy")}${t("wal.pay", { a: money(w.available) })}</button><p class="pay-or small muted"><span>${t("wal.or")}</span></p>` : ""}
            <button class="btn ${walOk ? "btn-line" : "btn-ink"} wide" id="paynow">${icon("lock")}${t("pay.btn")}</button>
            ${w && w.ready && !walOk && w.available > 0 ? `<p class="small muted wal-short">${icon("piggy")}${t("wal.pay.short", { a: money(b.total + b.fee - w.available) })}</p>` : ""}
            <p class="small muted center">${t("pay.secure")}</p></div>` : ""}
          ${role === "renter" && b.paid_with === "wallet" ? `<p class="small pay-note">${icon("piggy")}${t(b.payment_status === "refunded" ? "wal.refunded" : "wal.paid_with")}</p>` : ""}
          ${handPay(b, role)}
          ${depBlock(b, role, o, ret)}
          ${payDue(b) && role === "owner" ? `<p class="small pay-note">${icon("clock")}${t("pay.wait_owner")}</p>` : ""}
          ${role === "owner" && b.payment_status === "paid" ? `<p class="small pay-note">${icon("check")}${t("pay.owner_paid")}</p>` : ""}
          ${role === "owner" && b.payment_status === "transferred" ? `<p class="small pay-note">${icon("check")}${t("pay.owner_transferred")}</p>` : ""}
          ${b.payment_status === "refunded" && !(role === "renter" && b.paid_with === "wallet") ? `<p class="small pay-note">${icon("left")}${t(role === "renter" ? "pay.refunded_renter" : "pay.refunded_owner")}</p>` : ""}
          <div class="row-btns col">
            ${can.accept ? `<button class="btn btn-ink" data-act="accept">${t("bk.accept")}</button><button class="btn btn-ghost" data-act="decline">${t("bk.decline")}</button>` : ""}
            ${can.complete ? `<button class="btn btn-ink" data-act="complete">${t("bk.complete")}</button>` : ""}
            ${role === "renter" && b.status === "accepted" && !pickup && d.can_check.pickup ? `<p class="small pay-note">${icon("camera")}${t("chk.before_return")}</p>` : ""}
            ${can.cancel ? `<button class="btn btn-danger" data-act="cancel">${t("bk.cancel")}</button>` : ""}
          </div></section>
        <section class="panel"><h2>${t("bk.contact")}</h2>
          <div class="contact">${avatar(o.name, o.avatar, "av-l")}<div><b>${esc(o.name)}</b>${vbadge(o.verified)}<small class="rv-role">${o.stats && o.stats.reviews ? `${rating(o.stats.rating, o.stats.reviews)} ${t(role === "owner" ? "rv.as_renter" : "rv.as_owner")}` : t(role === "owner" ? "rv.new_renter" : "rv.new_owner")}</small>${o.verified_name ? `<small class="muted">${t("id.verified_name", { n: esc(o.verified_name) })}</small>` : ""}${o.phone ? `<a href="tel:${esc(o.phone)}">${esc(o.phone)}</a>` : `<small class="muted">${t(["accepted", "completed"].includes(b.status) && b.payment_status !== "due" && b.deposit_status !== "card_needed" ? "bk.contact.no_phone" : b.payment_status === "due" ? "bk.contact.after_pay" : b.deposit_status === "card_needed" ? "bk.contact.after_card" : "bk.contact.hidden")}</small>`}</div></div>
          <button type="button" class="btn btn-ghost btn-sm wide" id="tomsg">${icon("chat")}${t("bk.contact.write", { n: esc(o.name.split(" ")[0]) })}</button>
          <p class="small muted tip">${icon("shield")}${t("footer.safety")}</p></section>
      </aside>
    </div></div>`;
  const thread = $("#thread"); thread.scrollTop = thread.scrollHeight;
  wireChecks(id, d);
  const pn = $("#paynow"); if (pn) pn.onclick = () => goPay(id, pn);
  const tm = $("#tomsg"); if (tm) tm.onclick = () => { const ta = $("#mf textarea"); ta.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => ta.focus({ preventScroll: true }), 300); };
  const pw = $("#paywal");
  if (pw) pw.onclick = async () => {
    if (!confirm(t("wal.pay.confirm", { a: money(b.total + b.fee) }))) return;
    pw.disabled = true;
    try { await api(`/api/bookings/${id}/pay-wallet`, { method: "POST" }); toast(t("wal.pay.done")); await refreshMe(); pageBooking(id); }
    catch (e) { toast(errText(e), "err"); pw.disabled = false; }
  };
  const cn = $("#cardnow"); if (cn) cn.onclick = () => goCard(id, cn);
  const rel = $("#dep-release"), clf = $("#dep-claim");
  if (rel) rel.onclick = async () => {
    if (!confirm(t("dep.release.confirm"))) return;
    rel.disabled = true;
    try { await api(`/api/bookings/${id}/deposit`, { method: "POST", json: { action: "release" } }); toast(t("dep.released.done")); pageBooking(id); }
    catch (e) { toast(errText(e), "err"); rel.disabled = false; }
  };
  if (clf) clf.onsubmit = async (e) => {
    e.preventDefault();
    const v = formData(clf);
    if (!confirm(t("dep.claim.confirm", { a: money(Math.round(Number(v.amount) * 100)) }))) return;
    try { await api(`/api/bookings/${id}/deposit`, { method: "POST", json: { action: "claim", amount: v.amount, reason: v.reason } }); toast(t("dep.claimed.done")); pageBooking(id); }
    catch (err) { toast(errText(err), "err"); }
  };
  if (q && q.get("caution")) {
    setUrl("#/reservation/" + id);
    toast(t("dep.back"));
    if (b.deposit_status === "card_needed" || b.deposit_status === "failed") setTimeout(() => { if (here() === "/reservation/" + id) pageBooking(id, null); }, 3000);
  }
  if (q && q.get("paye")) {
    setUrl("#/reservation/" + id);
    toast(t("pay.back"));
    if (payDue(b)) setTimeout(() => { if (here() === "/reservation/" + id) pageBooking(id, null); }, 3000);
  }
  const ta = $("#mf textarea");
  ta.addEventListener("input", () => { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 160) + "px"; });
  ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#mf").requestSubmit(); } });
  $$("[data-act]").forEach((btn) => btn.onclick = async () => {
    if (btn.dataset.act === "cancel" && !confirm(t("bk.cancel.confirm"))) return;
    btn.disabled = true;
    try { await api(`/api/bookings/${id}/action`, { method: "POST", json: { action: btn.dataset.act } }); toast(t("bk.done." + btn.dataset.act)); await refreshMe(); header(); pageBooking(id); }
    catch (e) { toast(errText(e), "err"); btn.disabled = false; }
  });
  $("#mf").onsubmit = async (e) => {
    e.preventDefault();
    if (!ta.value.trim()) return;
    try { await api(`/api/bookings/${id}/messages`, { method: "POST", json: { body: ta.value } }); pageBooking(id); }
    catch (err) { toast(errText(err), "err"); }
  };
  const rf = $("#rf");
  if (rf) rf.onsubmit = async (e) => {
    e.preventDefault();
    const v = formData(rf); v.rating = Number(v.rating);
    if (!v.rating) { toast(t("rv.pick"), "err"); return; }
    try { await api(`/api/bookings/${id}/review`, { method: "POST", json: v }); toast(t("bk.review.done")); pageBooking(id); } catch (err) { toast(errText(err), "err"); }
  };
  if (q && q.get("avis") && $("#rvp")) setTimeout(() => $("#rvp").scrollIntoView({ behavior: "smooth", block: "start" }), 50);
}

// ---------- Aide ----------
function pageHelp() {
  setMeta(t("help.title"), t("help.lead"));
  app.innerHTML = `<div class="wrap page narrow-page help">
    <h1>${t("help.title")}</h1><p class="lead">${t("help.lead")}</p>
    <section class="block"><h2>${t("home.how")}</h2><ol class="how how-col">${["search", "calendar", "check"].map((ic, i) => `<li><span class="how-n">${i + 1}</span><div><h3>${icon(ic)}${t(`home.how${i + 1}.t`)}</h3><p>${t(`home.how${i + 1}.d`)}</p></div></li>`).join("")}</ol></section>
    <section class="block" id="confiance"><h2>${t("help.trust")}</h2><ul class="ticks">${["trust1", "trust2", "trust3", "trust4", "trust5"].map((k) => `<li>${icon("shield")}${t("help." + k)}</li>`).join("")}</ul></section>
    <section class="block" id="frais"><h2>${t("help.fees")}</h2><p>${t("help.fees.d")}</p></section>
    <section class="block"><h2>${t("help.faq")}</h2>${faq()}</section>
  </div>`;
  const h = PATHS ? location.hash.slice(1) : location.hash.split("#")[2];
  if (h) setTimeout(() => document.getElementById(h)?.scrollIntoView({ block: "start" }), 50);
}

// ---------- Pages légales (contenu dans legal.js) ----------
const legalT = () => LEGAL[S.lang] || LEGAL.fr;
function reportHref(title, url) {
  if (!COMPANY.email) return "#/legal/contact";
  const subject = `${t("item.report")} : ${title}`;
  return `mailto:${COMPANY.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(url + "\n\n" + t("item.report.body"))}`;
}
function legalFill(html) {
  const L = legalT();
  const v = (x) => { if (x && typeof x === "object") x = x[S.lang] || x.fr; return x ? esc(x) : `<mark class="todo">[${L.todo}]</mark>`; };
  return html.replace(/\{(name|form|address|bce|vat|email)\}/g, (_, k) => k === "email" && COMPANY.email ? `<a href="mailto:${esc(COMPANY.email)}">${esc(COMPANY.email)}</a>` : v(COMPANY[k]))
    .replace(/\{fee\}/g, String(S.fee ?? 7));
}
function pageLegal(slug) {
  const L = legalT();
  if (!LEGAL_PAGES.includes(slug)) slug = "conditions";
  setMeta(L.nav[slug]);
  app.innerHTML = `<div class="wrap page legal">
    <nav class="legal-nav" aria-label="${L.title}"><b>${L.title}</b>${LEGAL_PAGES.map((k) => `<a href="#/legal/${k}" class="${k === slug ? "on" : ""}" ${k === slug ? 'aria-current="page"' : ""}>${L.nav[k]}</a>`).join("")}</nav>
    <article class="legal-doc"><h1>${L.nav[slug]}</h1><p class="small muted">${L.updated.replace("{d}", dayFmt(LEGAL_UPDATED, { day: "numeric", month: "long", year: "numeric" }))}</p>${legalFill(L[slug])}</article>
  </div>`;
  window.scrollTo(0, 0);
  $(".legal-nav a.on")?.scrollIntoView({ block: "nearest", inline: "center" });
}

// ---------- Adresses ----------
// Sur le site : de vraies adresses (/objet/…), lisibles par Google. La démo garde les adresses en #/.
const PATHS = typeof YUNIID_DEMO === "undefined" && /^https?:$/.test(location.protocol);
function here() { return PATHS ? location.pathname + location.search : (location.hash.replace(/^#/, "").split("#")[0] || "/"); }
function goTo(h, replace) {
  const u = String(h).replace(/^#/, "") || "/";
  if (!PATHS) { location.hash = "#" + u; return; }
  history[replace ? "replaceState" : "pushState"](null, "", u);
  route();
}
// Change l'adresse affichée sans recharger la page.
function setUrl(h) { history.replaceState(null, "", PATHS ? String(h).replace(/^#/, "") : h); }
// Catégories : adresses en français, lisibles (/location/jardin).
const CAT_SLUG = { diy: "bricolage", garden: "jardin", cleaning: "nettoyage", moving: "demenagement", party: "fete", sport: "sport", photo: "photo-son", camping: "camping", kids: "enfants", other: "autre" };
const SLUG_CAT = Object.fromEntries(Object.entries(CAT_SLUG).map(([k, v]) => [v, k]));
// Titre, description et adresse canonique de chaque page (Google lit la page affichée).
function setMeta(title, desc) {
  document.title = title ? `${title} · Yuniid` : `Yuniid · ${t("meta.title")}`;
  const m = (sel, attr, v) => { const el = document.head.querySelector(sel); if (el && v) el.setAttribute(attr, v); };
  m('meta[name="description"]', "content", desc || t("meta.desc"));
  m('meta[property="og:title"]', "content", document.title);
  m('meta[property="og:description"]', "content", desc || t("meta.desc"));
  if (PATHS) { const c = location.origin + location.pathname + (location.search.match(/[?&]category=[^&]+/) ? location.search : ""); m('link[rel="canonical"]', "href", c); m('meta[property="og:url"]', "content", c); }
}
if (PATHS) {
  // Liens internes écrits en #/… : réécrits en /… (pour les robots), et suivis sans recharger la page.
  const fix1 = (a) => a.setAttribute("href", a.getAttribute("href").slice(1));
  const fix = (root) => { if (!root.querySelectorAll) return; if (root.matches && root.matches('a[href^="#/"]')) fix1(root); root.querySelectorAll('a[href^="#/"]').forEach(fix1); };
  new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach(fix))).observe(document.body, { childList: true, subtree: true });
  fix(document);
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute("download")) return;
    let href = a.getAttribute("href");
    if (href.startsWith("#/")) href = href.slice(1);
    if (!href.startsWith("/") || href.startsWith("//") || /^\/(api|photos|stripe|fonts)\//.test(href) || /\.[a-z0-9]+$/i.test(href.split(/[?#]/)[0])) return;
    e.preventDefault();
    const [pth, frag] = href.split("#");
    if (pth === location.pathname + location.search && frag) { document.getElementById(frag)?.scrollIntoView({ block: "start" }); return; }
    goTo(href);
  });
  window.addEventListener("popstate", route);
  // Anciennes adresses en #/… (liens partagés, retour de Stripe) : converties.
  if (location.hash.startsWith("#/")) history.replaceState(null, "", location.hash.slice(1));
  // Filet de sécurité : une adresse en #/… arrivée en cours de route est convertie, et la page suit.
  window.addEventListener("hashchange", () => { if (location.hash.startsWith("#/")) goTo(location.hash, true); });
}
{ // ?lang=nl dans l'adresse : la langue de la page (liens hreflang).
  const l = new URLSearchParams(PATHS ? location.search : here().split("?")[1] || "").get("lang");
  if (["fr", "nl", "en"].includes(l)) { S.lang = l; store.set("lk_lang", l); }
}

// ---------- Mesure d'audience (sans cookie) ----------
// La provenance de la visite (site précédent, campagne utm_…) est gardée le temps de la session.
function visitOrigin() {
  try {
    const k = "yu_origin", have = sessionStorage.getItem(k);
    if (have) return JSON.parse(have);
    const q = new URLSearchParams(location.search), ref = document.referrer && !document.referrer.startsWith(location.origin) ? document.referrer : "";
    const o = { ref, landing: location.pathname, utm_source: q.get("utm_source") || "", utm_medium: q.get("utm_medium") || "", utm_campaign: q.get("utm_campaign") || "" };
    sessionStorage.setItem(k, JSON.stringify(o)); return o;
  } catch { return {}; }
}
function trackView(path) {
  if (!PATHS || navigator.webdriver) return;
  const o = visitOrigin();
  fetch("/api/t", { method: "POST", keepalive: true, credentials: "same-origin", headers: { "content-type": "application/json" },
    body: JSON.stringify({ path, ref: o.ref, utm_source: o.utm_source, utm_medium: o.utm_medium, utm_campaign: o.utm_campaign, lang: S.lang }) }).catch(() => {});
}

// ---------- Installer l'appli (écran d'accueil, appli de bureau) ----------
// Proposé une fois par appareil, à la première connexion ; ensuite dans le menu du compte.
const UA = navigator.userAgent;
const IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
const MAC_SAFARI = !IOS && /Macintosh/.test(UA) && /Safari\//.test(UA) && !/Chrome|Chromium|Edg\/|Firefox|OPR\//.test(UA);
const ANDROID = /Android/.test(UA);
// Navigateur intégré à une appli (Messenger, Facebook, Instagram…) : il faut d'abord ouvrir la page dans le vrai navigateur.
const IN_APP = /FBAN|FBAV|FB_IAB|FBIOS|Instagram|Messenger|Snapchat|musical_ly|TikTok|Line\/|; wv\)/i.test(UA);
const SAMSUNG = /SamsungBrowser/.test(UA);
const MOBILE = IOS || ANDROID || /Mobile/.test(UA);
let installEvt = null;
const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
// Possible : bouton du navigateur (Chrome, Edge, Android), ou geste à expliquer (iPhone, iPad, Safari sur Mac).
// Sur téléphone, toujours possible (au pire en expliquant les gestes) ; sur ordinateur, seulement si le navigateur sait le faire.
const canInstall = () => PATHS && !installed() && (!!installEvt || MOBILE || MAC_SAFARI);
if (PATHS) {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; if (S.me) header(); maybeInstall(); });
  window.addEventListener("appinstalled", () => { installEvt = null; store.set("yu_install", "done"); $(".inst")?.remove(); header(); });
}
// Pas pendant un paiement, une vérification ou un état des lieux.
const INSTALL_SKIP = /^\/(verification|panier|reservation|stripe|admin|connexion|inscription)/;
function maybeInstall() {
  if (!S.me || store.get("yu_install", null) || !canInstall() || INSTALL_SKIP.test(here()) || $(".inst")) return;
  setTimeout(() => { if (S.me && !store.get("yu_install", null) && canInstall() && !INSTALL_SKIP.test(here())) openInstall(false); }, 2500);
}
function openInstall(asked) {
  $(".inst")?.remove();
  store.set("yu_install", "seen");
  const how = IN_APP ? "inapp" : installEvt ? "button" : IOS ? "ios" : ANDROID || MOBILE ? "android" : "mac";
  const steps = (keys, vars = {}) => `<ol class="inst-steps">${keys.map((k, i) => `<li><span class="inst-n">${i + 1}</span><span>${t(k, vars)}</span></li>`).join("")}</ol>`;
  const el = document.createElement("div");
  el.className = "inst";
  el.innerHTML = `<div class="inst-scrim"></div>
    <section class="inst-card" role="dialog" aria-modal="true" aria-labelledby="inst-t">
      <button type="button" class="icon-btn inst-x" aria-label="${t("common.close")}">${icon("close")}</button>
      <div class="inst-head"><img src="/icon-192.png" alt="" width="64" height="64"><div><h2 id="inst-t">${t("inst.title")}</h2><p class="muted">${t(MOBILE ? "inst.lead.m" : "inst.lead.d")}</p></div></div>
      <ul class="inst-pros"><li>${icon("check")}${t("inst.p1")}</li><li>${icon("check")}${t("inst.p2")}</li><li>${icon("check")}${t("inst.p3")}</li></ul>
      ${how === "button" ? `<button type="button" class="btn btn-ink wide" id="inst-go">${icon("down")}${t("inst.go")}</button>`
        : how === "inapp" ? steps(["inst.app1", IOS ? "inst.app2.ios" : "inst.app2.and", "inst.app3"], { d: `<b class="inst-ic inst-dots">⋯</b>` })
        : how === "ios" ? steps(["inst.ios1", "inst.ios2", "inst.ios3"], { i: `<b class="inst-ic">${icon("share")}</b>` })
        : how === "android" ? steps([SAMSUNG ? "inst.sam1" : "inst.and1", SAMSUNG ? "inst.sam2" : "inst.and2", "inst.and3"], { d: `<b class="inst-ic inst-dots">${SAMSUNG ? "≡" : "⋮"}</b>` })
        : steps(["inst.mac1", "inst.mac2"])}
      <button type="button" class="btn btn-ghost wide" id="inst-later">${t(how === "button" ? "inst.later" : "inst.ok")}</button>
    </section>`;
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add("in"));
  const close = () => { el.classList.remove("in"); setTimeout(() => el.remove(), 250); document.removeEventListener("keydown", esc_); };
  const esc_ = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", esc_);
  $(".inst-scrim", el).onclick = close; $(".inst-x", el).onclick = close; $("#inst-later", el).onclick = close;
  const go = $("#inst-go", el);
  if (go) go.onclick = async () => {
    const ev = installEvt; if (!ev) return close();
    ev.prompt();
    const r = await ev.userChoice.catch(() => null);
    if (r && r.outcome === "accepted") { installEvt = null; store.set("yu_install", "done"); }
    close(); header();
  };
  (go || $("#inst-later", el)).focus();
}

// ---------- Admin ----------
async function pageAdmin(q) {
  if (!S.me) { goTo("#/connexion?next=/admin"); return; }
  if (!S.me.is_admin) throw Object.assign(new Error("not_found"), { status: 404 });
  setMeta(t("adm.title"));
  const TABS = [["overview", "home"], ["members", "user"], ["traffic", "search"], ["activity", "calendar"]];
  const tab = TABS.some(([k]) => k === q.get("tab")) ? q.get("tab") : "overview";
  const days = [7, 30, 90, 365].includes(Number(q.get("days"))) ? Number(q.get("days")) : 30;
  const link = (o) => "#/admin?" + new URLSearchParams({ tab, days, ...o });
  app.innerHTML = `<div class="wrap page space adm">
    <aside class="space-nav"><div class="space-me"><span class="adm-badge">${icon("shield")}</span><div><b>${t("adm.title")}</b><small>Yuniid</small></div></div>
      <nav aria-label="${t("adm.title")}">${TABS.map(([k, ic]) => `<a href="#/admin?tab=${k}&days=${days}" class="${k === tab ? "on" : ""}" ${k === tab ? 'aria-current="page"' : ""}>${icon(ic)}<span>${t("adm.tab." + k)}</span></a>`).join("")}</nav></aside>
    <div class="space-main" id="tab">${loading()}</div></div>`;
  const el = $("#tab");
  const nf = (n) => new Intl.NumberFormat(locale()).format(n || 0);
  const dt = (iso, o = { day: "numeric", month: "short", year: "numeric" }) => iso ? new Intl.DateTimeFormat(locale(), o).format(new Date(iso)) : "—";
  const period = `<div class="seg adm-period" role="group" aria-label="${t("adm.period")}">${[7, 30, 90, 365].map((d) => `<a href="${link({ days: d })}" class="${d === days ? "on" : ""}">${t("adm.days", { n: d })}</a>`).join("")}</div>`;
  const H = (title, extra = "") => `<div class="space-title"><h1>${title}</h1>${extra}</div>`;
  const tile = (label, value, sub = "") => `<div class="adm-tile"><small>${label}</small><b>${value}</b>${sub ? `<span>${sub}</span>` : ""}</div>`;
  // Barres verticales par jour (une seule série) ; survol : jour et valeur.
  const columns = (series, key, label) => {
    const max = Math.max(1, ...series.map((x) => x[key]));
    const step = Math.ceil(series.length / 6);
    return `<figure class="adm-chart"><figcaption>${label}</figcaption>
      <div class="adm-cols" style="--n:${series.length}">${series.map((x) => `<span class="adm-col" tabindex="0" style="--h:${(x[key] / max) * 100}%" data-tip="${dt(x.day, { weekday: "short", day: "numeric", month: "short" })} · ${nf(x[key])}"><i></i></span>`).join("")}</div>
      <div class="adm-axis">${series.map((x, i) => `<span>${i % step === 0 ? dt(x.day, { day: "numeric", month: "short" }) : ""}</span>`).join("")}</div>
      <p class="small muted">${t("adm.max", { n: nf(max) })}</p></figure>`;
  };
  // Liste en barres horizontales, valeur écrite à côté.
  const bars = (title, rows, k = "k", v = "n", fmt = (x) => esc(x)) => {
    const max = Math.max(1, ...rows.map((r) => r[v]));
    return `<section class="panel adm-bars"><h2>${title}</h2>${rows.length ? `<ul>${rows.map((r) => `<li><span class="adm-bl">${fmt(r[k])}</span><span class="adm-bb"><i style="width:${(r[v] / max) * 100}%"></i></span><b>${nf(r[v])}</b></li>`).join("")}</ul>` : `<p class="muted small">${t("adm.none")}</p>`}</section>`;
  };
  const DEV = { mobile: t("adm.dev.mobile"), desktop: t("adm.dev.desktop"), tablet: t("adm.dev.tablet") };
  try {
    if (tab === "overview" || tab === "traffic") {
      const d = await api(`/api/admin/overview?days=${days}`);
      const bk = d.bookings, nb = Object.values(bk).reduce((a, x) => a + x, 0);
      if (tab === "overview") {
        el.innerHTML = H(t("adm.tab.overview"), period) + `
          <div class="adm-tiles">
            ${tile(t("adm.k.members"), nf(d.users.total), t("adm.k.new", { n: nf(d.users.recent), d: days }))}
            ${tile(t("adm.k.visitors"), nf(d.visitors), t("adm.k.today", { n: nf(d.today_visits.visitors) }))}
            ${tile(t("adm.k.conv"), d.conversion === null ? "—" : String(d.conversion).replace(".", S.lang === "en" ? "." : ",") + " %", t("adm.k.conv.d"))}
            ${tile(t("adm.k.items"), nf(d.items.active), t("adm.k.new", { n: nf(d.items.recent), d: days }))}
            ${tile(t("adm.k.bookings"), nf(nb), t("adm.k.done", { n: nf(bk.completed || 0) }))}
            ${tile(t("adm.k.fees"), money(d.money.fees), t("adm.k.volume", { a: money(d.money.volume) }))}
            ${tile(t("adm.k.verified"), nf(d.users.verified), t("adm.k.payouts", { n: nf(d.users.payouts) }))}
            ${tile(t("adm.k.active"), nf(d.users.active), t("adm.k.active.d", { d: days }))}
          </div>
          <section class="panel">${columns(d.series, "visitors", t("adm.chart.visitors"))}</section>
          <section class="panel">${columns(d.series, "signups", t("adm.chart.signups"))}</section>
          <div class="adm-2">${bars(t("adm.sources"), d.sources, "source", "visitors")}${bars(t("adm.signup_sources"), d.signup_sources)}</div>
          <section class="panel"><div class="adm-head"><h2>${t("adm.latest")}</h2><a class="btn btn-ghost btn-sm" href="${link({ tab: "members" })}">${t("adm.see_all")}</a></div>
            <ul class="adm-latest">${d.new_users.map((u) => `<li><b>${esc(u.name)}</b><a href="mailto:${esc(u.email)}">${esc(u.email)}</a><small>${esc(u.city || "")} · ${dt(u.created_at)} · ${esc(u.signup_source || "—")}</small></li>`).join("")}</ul></section>`;
      } else {
        el.innerHTML = H(t("adm.tab.traffic"), period) + `
          <div class="adm-tiles">${tile(t("adm.k.visitors"), nf(d.visitors))}${tile(t("adm.k.views"), nf(d.views))}${tile(t("adm.k.ppv"), d.visitors ? String(Math.round((d.views / d.visitors) * 10) / 10).replace(".", S.lang === "en" ? "." : ",") : "—")}${tile(t("adm.k.conv"), d.conversion === null ? "—" : String(d.conversion).replace(".", S.lang === "en" ? "." : ",") + " %")}</div>
          <section class="panel">${columns(d.series, "visitors", t("adm.chart.visitors"))}</section>
          <section class="panel">${columns(d.series, "views", t("adm.chart.views"))}</section>
          <div class="adm-2">${bars(t("adm.sources"), d.sources, "source", "visitors")}${bars(t("adm.refs"), d.refs)}</div>
          <div class="adm-2">${bars(t("adm.pages"), d.pages, "path", "views")}${bars(t("adm.devices"), d.devices, "k", "n", (x) => esc(DEV[x] || x))}</div>
          <div class="adm-2">${bars(t("adm.countries"), d.countries, "k", "n", (x) => { try { return esc(new Intl.DisplayNames([locale()], { type: "region" }).of(x)); } catch { return esc(x); } })}${bars(t("adm.langs"), d.langs, "k", "n", (x) => esc({ fr: "Français", nl: "Nederlands", en: "English" }[x] || x))}</div>
          <p class="small muted">${icon("lock")} ${t("adm.privacy")}</p>
          <p class="small muted">${t("adm.utm")}</p>`;
      }
    } else if (tab === "members") {
      const sort = ["recent", "name", "seen", "items"].includes(q.get("sort")) ? q.get("sort") : "recent";
      const only = ["birth_missing", "age_unverified"].includes(q.get("only")) ? q.get("only") : "";
      const d = await api(`/api/admin/users?${new URLSearchParams({ q: q.get("q") || "", sort, only, page: q.get("page") || 1 })}`);
      const pages = Math.ceil(d.total / d.per);
      el.innerHTML = H(t("adm.tab.members"), `<a class="btn btn-ink btn-sm" href="/api/admin/users.csv" download>${icon("down")}${t("adm.csv")}</a>`) + `
        <form class="adm-search" id="admq"><input name="q" type="search" value="${esc(q.get("q") || "")}" placeholder="${t("adm.search")}" aria-label="${t("adm.search")}">
          <select name="sort" aria-label="${t("adm.sort")}">${["recent", "name", "seen", "items"].map((k) => `<option value="${k}" ${k === sort ? "selected" : ""}>${t("adm.sort." + k)}</option>`).join("")}</select>
          <select name="only" aria-label="${t("adm.only")}">${["", "birth_missing", "age_unverified"].map((k) => `<option value="${k}" ${k === only ? "selected" : ""}>${t("adm.only." + (k || "all"))}</option>`).join("")}</select>
          <button class="btn btn-ghost btn-sm">${icon("search")}${t("adm.go")}</button></form>
        <p class="muted small">${t("adm.count", { n: nf(d.total) })}</p>
        <div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>${t("adm.c.name")}</th><th>${t("adm.c.email")}</th><th>${t("adm.c.city")}</th><th>${t("adm.c.age")}</th><th>${t("adm.c.joined")}</th><th>${t("adm.c.source")}</th><th>${t("adm.c.seen")}</th><th>${t("adm.c.items")}</th><th>${t("adm.c.rentals")}</th><th>${t("adm.c.status")}</th></tr></thead>
        <tbody>${d.users.map((u) => `<tr>
          <td><a href="#/membre/${u.id}"><b>${esc(u.name)}</b></a>${u.is_admin ? ` <span class="st st-accepted">admin</span>` : ""}</td>
          <td><a href="mailto:${esc(u.email)}">${esc(u.email)}</a>${u.phone ? `<small>${esc(u.phone)}</small>` : ""}</td>
          <td>${esc(u.city || "—")}${u.postal_code ? ` <small>${esc(u.postal_code)}</small>` : ""}</td>
          <td>${u.age != null ? `${u.age} ${t("adm.years")}` : "—"}<small class="${u.birth_verified ? "age-ok" : u.age != null ? "" : "age-miss"}">${u.birth_verified ? t("adm.age.ok") : u.age != null ? t("adm.age.declared") : t("adm.age.missing")}</small></td>
          <td>${dt(u.created_at)}</td>
          <td>${esc(u.signup_source || "—")}${u.signup_ref ? `<small>${esc(u.signup_ref)}</small>` : ""}${u.signup_campaign ? `<small>${esc(u.signup_campaign)}</small>` : ""}${u.signup_landing ? `<small>${t("adm.landing")} ${esc(u.signup_landing)}</small>` : ""}</td>
          <td>${dt(u.last_seen_at, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
          <td class="num">${u.items}</td><td class="num">${u.rentals}${u.lendings ? `<small>${t("adm.lent", { n: u.lendings })}</small>` : ""}</td>
          <td>${u.id_status === "verified" ? `<span class="st st-accepted">${icon("shield")}${t("adm.verified")}</span>` : ""}${u.payouts_ready ? `<span class="st st-pay-paid">${icon("euro")}${t("adm.payouts")}</span>` : ""}</td></tr>`).join("")}</tbody></table></div>
        ${pages > 1 ? `<nav class="adm-pages">${Array.from({ length: pages }, (_, i) => `<a href="${link({ q: q.get("q") || "", sort, only, page: i + 1 })}" class="${i + 1 === d.page ? "on" : ""}">${i + 1}</a>`).join("")}</nav>` : ""}`;
      $("#admq").onsubmit = (e) => { e.preventDefault(); const f = formData(e.target); goTo(link({ q: f.q, sort: f.sort, only: f.only })); };
    } else {
      const d = await api("/api/admin/activity");
      el.innerHTML = H(t("adm.tab.activity")) + `
        <section class="panel"><h2>${t("adm.bookings")}</h2>${d.bookings.length ? `<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>${t("adm.c.item")}</th><th>${t("adm.c.renter")}</th><th>${t("adm.c.owner")}</th><th>${t("adm.c.dates")}</th><th>${t("adm.c.amount")}</th><th>${t("adm.c.status")}</th></tr></thead><tbody>
          ${d.bookings.map((b) => `<tr><td><b>${esc(b.title)}</b><small>${dt(b.created_at)}</small></td><td>${esc(b.renter)}</td><td>${esc(b.owner)}</td><td>${dayFmt(b.start_day, { day: "numeric", month: "short" })} → ${dayFmt(b.end_day, { day: "numeric", month: "short" })}</td><td class="num">${money(b.total + b.fee)}${b.fee ? `<small>${t("adm.fee", { a: money(b.fee) })}</small>` : ""}</td><td>${statusPill(b.status)}${payPill(b)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="muted">${t("adm.none")}</p>`}</section>
        <section class="panel"><h2>${t("adm.items")}</h2>${d.items.length ? `<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>${t("adm.c.item")}</th><th>${t("adm.c.owner")}</th><th>${t("adm.c.city")}</th><th>${t("adm.c.price")}</th><th>${t("adm.c.views")}</th><th>${t("adm.c.joined")}</th></tr></thead><tbody>
          ${d.items.map((i) => `<tr><td><a href="#/objet/${i.id}"><b>${esc(i.title)}</b></a>${i.status !== "active" ? ` <small>${t("item.paused")}</small>` : ""}</td><td>${esc(i.owner)}</td><td>${esc(i.city)}</td><td class="num">${i.price_day ? money(i.price_day) : t("card.free")}</td><td class="num">${nf(i.views)}</td><td>${dt(i.created_at)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="muted">${t("adm.none")}</p>`}</section>`;
    }
  } catch (e) { if (e.status === 403) throw Object.assign(new Error("not_found"), { status: 404 }); throw e; }
}

// ---------- Routeur ----------
async function route() {
  const [path, qs] = here().replace(/^\//, "").split("?");
  const q = new URLSearchParams(qs || "");
  const p = path.split("/").filter(Boolean);
  document.documentElement.lang = S.lang;
  setMeta();
  trackView("/" + p.join("/"));
  header();
  window.scrollTo(0, 0);
  document.body.dataset.page = p[0] || "home";
  try {
    if (!p.length) await pageHome();
    else if (p[0] === "explorer") await pageSearch(q);
    else if (p[0] === "location" && SLUG_CAT[p[1]]) { q.set("category", SLUG_CAT[p[1]]); await pageSearch(q); }
    else if (p[0] === "bons-plans") await pageDeals();
    else if (p[0] === "objet" && p[1]) await pageItem(p[1], q);
    else if (p[0] === "membre" && p[1]) await pageMember(p[1]);
    else if (p[0] === "panier") await pageCart(q);
    else if (p[0] === "connexion") pageAuth("login", q);
    else if (p[0] === "inscription") pageAuth("signup", q);
    else if (p[0] === "mot-de-passe-oublie") pageForgot();
    else if (p[0] === "nouveau-mot-de-passe") pageReset(q);
    else if (p[0] === "aide") pageHelp();
    else if (p[0] === "verification") await pageVerify(q);
    else if (p[0] === "legal") pageLegal(p[1]);
    else if (p[0] === "espace" && p[1] === "objet" && p[2]) await pageEdit(p[2], q);
    else if (p[0] === "espace") await pageSpace(q);
    else if (p[0] === "reservation" && p[1]) await pageBooking(p[1], q);
    else if (p[0] === "admin") await pageAdmin(q);
    else throw Object.assign(new Error("not_found"), { status: 404 });
  } catch (e) {
    if (e.status === 401) return;
    console.error(e);
    // Données injoignables au premier affichage : on garde la page préparée par le serveur plutôt qu'une erreur.
    if (PRE && !e.status && !routed) { app.innerHTML = PRE; return; }
    app.innerHTML = `<div class="wrap page">${empty(e.status === 404 ? t("common.notfound.t") : t("err.generic"), e.status === 404 ? t("common.notfound") : "", `<a class="btn btn-ink" href="#/">${t("common.home")}</a>`, "camping")}</div>`;
  }
  routed = true;
  $("#app").focus({ preventScroll: true });
  maybeInstall();
}
// Contenu préparé par le serveur (pour les moteurs de recherche), gardé en secours.
const PRE = $("#app") && $("#app").querySelector(".seo-pre") ? $("#app").innerHTML : "";
let routed = false;

document.body.insertAdjacentHTML("beforeend", `<datalist id="lk-cities">${CITIES.map(([n, cp]) => `<option value="${esc(n)}">${cp}</option>`).join("")}</datalist>`);
if (!PATHS) window.addEventListener("hashchange", route);
refreshMe().then(route);
setInterval(async () => { if (!S.me || document.hidden) return; await refreshMe(); paintCounts(); }, 60000);
})();
